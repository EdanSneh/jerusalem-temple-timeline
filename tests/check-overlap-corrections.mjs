import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {placements} from '../src/data/landmark-years.js';
import {footprints} from '../src/data/jerusalem-2026.js';
import {duplicateFootprints,modernOnlyFootprints,retainedHostFootprints} from '../src/data/overlap-replacements.js';
const report=JSON.parse(await readFile(new URL('../research/collision-audit.json',import.meta.url)));
const transforms=JSON.parse(await readFile(new URL('../research/collision-transformations.json',import.meta.url)));
for(const t of transforms)for(const [key,value] of Object.entries(t.new))
  assert.deepEqual(placements.find(s=>s.id===t.id)[key]??null,value,t.id+' '+key);
for(const id of [...duplicateFootprints.keys(),...modernOnlyFootprints.keys(),...retainedHostFootprints])
  assert.ok(footprints.some(f=>f[0]===id),'Unknown mapped footprint '+id);
// Re-run the actual runtime geometry audit: documented fixed pairs cannot recur.
const temp=await mkdtemp(join(tmpdir(),'jerusalem-collision-test-'));
try {
  const path=join(temp,'audit.json');
  execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/audit-building-overlaps.mjs',import.meta.url)),path],{stdio:'pipe',timeout:120000});
  const result=JSON.parse(await readFile(path));
  const live=new Set(['cataloguePairs','catalogueMappedPairs','mappedPairs'].flatMap(k=>result[k].map(p=>p.ids.join('|'))));
  for(const p of report.pairs.filter(p=>!p.after))assert.ok(!live.has(p.ids.join('|')),'Resolved overlap reappeared: '+p.ids.join(' vs '));
  for(const p of report.pairs.filter(p=>p.ids.includes('terra-sancta')))assert.ok(!live.has(p.ids.join('|')),'Oversized museum shell returned: '+p.ids.join(' vs '));
  assert.ok(!live.has('flagellation|osm:744674896')&&!live.has('condemnation|osm:744674896'),'Chapel protrudes into actual museum host');
  assert.ok(!live.has('tiferet|osm:195100862'),'Historical Tiferet duplicates modern footprint');
  assert.equal(report.pairs.length,report.counts.baseline);
  console.log(report.counts.resolved+' documented collision candidates stay resolved.');
} finally {await rm(temp,{recursive:true,force:true});}
