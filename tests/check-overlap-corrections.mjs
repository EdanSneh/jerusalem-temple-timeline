import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {placements} from '../src/data/landmark-years.js';
import {formatYear} from '../src/core/calendar.js';
import {footprints} from '../src/data/jerusalem-2026.js';
import {duplicateFootprints,modernOnlyFootprints,retainedHostFootprints} from '../src/data/overlap-replacements.js';
const report=JSON.parse(await readFile(new URL('../research/collision-audit.json',import.meta.url)));
const transforms=JSON.parse(await readFile(new URL('../research/collision-transformations.json',import.meta.url)));
for(const t of transforms)for(const [key,value] of Object.entries(t.new))
  assert.deepEqual(placements.find(s=>s.id===t.id)[key]??null,value,t.id+' '+key);
for(const id of [...duplicateFootprints.keys(),...modernOnlyFootprints.keys(),...retainedHostFootprints])
  assert.ok(footprints.some(f=>f[0]===id),'Unknown mapped footprint '+id);
// Re-run the actual runtime geometry audit. Findings are intentionally warning-only;
// malformed input, report data, or a broken detector still fail the test.
const temp=await mkdtemp(join(tmpdir(),'jerusalem-collision-test-'));
try {
  const path=join(temp,'audit.json');
  execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/audit-building-overlaps.mjs',import.meta.url)),path],{stdio:'pipe',timeout:120000});
  const result=JSON.parse(await readFile(path));
  assert.equal(report.pairs.length,report.counts.baseline);
  const key=(kind,p)=>kind+'|'+p.ids.join('|');
  const known=new Map(report.pairs.map(p=>[key(p.kind,p),p]));
  assert.equal(known.size,report.pairs.length,'Duplicate audit report pair');
  const expectedKinds=['cataloguePairs','catalogueMappedPairs','mappedPairs'];
  const live=new Set();
  let warnings=0;
  for(const kind of expectedKinds) {
    assert.ok(Array.isArray(result[kind]),'Missing audit result: '+kind);
    for(const p of result[kind]) {
      assert.ok(Array.isArray(p.ids)&&p.ids.length===2&&p.ids.every(id=>typeof id==='string'&&id.length),'Invalid collision pair identity');
      assert.ok([p.first,p.last,p.peak,p.sampleYears,p.area,p.depth,p.volume].every(Number.isFinite),'Invalid collision metrics: '+p.ids.join(' vs '));
      assert.ok(p.first<=p.peak&&p.peak<=p.last&&p.sampleYears>0&&p.area>0&&p.depth>0&&p.volume>0,'Inconsistent collision metrics');
      const id=key(kind,p);
      assert.ok(!live.has(id),'Detector returned duplicate collision pair: '+id);
      live.add(id);
      const old=known.get(id);
      const status=!old?'new candidate':!old.after?'previously resolved; reappeared':old.resolution==='intended-or-nested'?'intended or nested':'unresolved candidate';
      const dates=p.first===p.last?formatYear(p.first):formatYear(p.first)+' – '+formatYear(p.last);
      console.warn('[building collision warning] ['+status+'] '+p.ids.join(' vs ')+' | '+dates+' ('+p.sampleYears+' sampled date state(s); peak '+formatYear(p.peak)+') | overlap '+p.area+' m² × '+p.depth+' m vertical; estimated '+p.volume+' m³');
      warnings++;
    }
  }
  const resolved=report.pairs.filter(p=>!live.has(key(p.kind,p))).length;
  console.log(warnings+' building collision warning(s) (non-blocking); '+resolved+' baseline candidate(s) currently absent.');
} finally {await rm(temp,{recursive:true,force:true});}
