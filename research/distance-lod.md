# Camera-distance model detail and spatial visibility

## Implementation
- The expensive model studies use independent phase-matched proxy GLBs in `src/models/lod`, derived from the actual full geometry with bundled meshoptimizer. Original bounds, historical scene names and registration metadata remain intact. The full catalogue is unchanged, and the gallery / geometry audit continue to use full assets. `npm run models -- --only=<ids>` also regenerates the relevant proxies.
- The live map requests the small proxy first, then only requests the original asset as the camera approaches the actual model bounds or the user selects it. Two asynchronous full-map requests at a time, closest / selected first. Enter and exit distances have hysteresis; a padded camera frustum suppresses off-view medium-range requests. A nearby 70m flight / 90m walking bubble ignores view direction. Moving away replaces the full asset with its proxy and disposes its rendered geometry rather than leaving the high-detail mesh resident.
- Native Hurva historical/modern models now load separate coarse asset first. Near/focused Hurva restores the original exact model, including its textures, doors and railings; far Hurva removes full children.
- For mid-distance requests, a conservative coarse occlusion probe checks nine target bound points against spatial-indexed mapped solid building polygons. Every ray must pass through >2.5m of interior upper masonry, clear of ground-level openings and roof edges, to defer details. Selected and close collision-critical geometry is never occluded this way. One probe per update, cached by 6m camera bins. This is an approximate *detail preference*, not pixel-perfect occlusion or removal of a building; uncertain rays retain detail. Historical occlusion is not inferred from modern footprints.
- Generic building detail radius is 190m rather than 309m. Jaffa market storefronts use 32m cells, 115m detail radius, padded frustum and conservative occlusion instead of loading all distant props in 128m cells. A close bubble preserves walking and exact doors. Ordinary procedural close meshes are generated lazily, hidden on departure, and retained for revisits to avoid allocation stutter.
- The three most expensive road materials (asphalt, stone paving, setts) are partitioned into 256m spatial chunks, preserving each vertex, UV and grade exactly. A camera no longer submits the entire city's road triangles at street level; collision extraction also avoids scanning distant road triangles. This trades extra draw calls for considerably fewer submitted triangles in close and sparse views.

## Paired initial profile (base 25c3db1)
`node scripts/profile-distance-lod.mjs --root=<baseline checkout> --full` and `node scripts/profile-distance-lod.mjs` compare identical view cameras in the real 2026 mapped city and named catalogue using frustum-intersecting mesh/instance triangle counts. CPU-side geometry model; no texture decode, GPU shader/lighting, separately built native layers or shadow passes. These are submitted triangles, not pixel-visible triangles.

| View | Before triangles | After triangles | Reduction | Draw calls before → after |
|---|---:|---:|---:|---:|
| Temple Mount dense | 955,285 | 788,672 | 17.4% | 1,428 → 1,526 |
| Old City aerial | 1,001,424 | 885,201 | 11.6% | 1,633 → 1,764 |
| Jaffa market street | 1,132,799 | 861,947 | 23.9% | 1,304 → 1,474 |
| Jericho Road circle | 456,368 | 91,123 | 80.0% | 46 → 47 |
| Hurva Plaza | 856,016 | 451,128 | 47.3% | 538 → 527 |

Largest named aerial contributors (before): Muristan 86,054 triangles, Cotton Market 15,156, Austrian Hospice 14,100, Khan al-Sultan 9,672, Tower of David 4,604. Named aerial total 353,695 → 241,174 (32% fewer). Mapped city asphalt 165,389, stone paving 158,974, setts 46,952 triangles were global meshes. Road chunking reduces the submitted road mesh count by ~114k triangles at Jaffa and ~345k at Jericho without removing any geometry.

Initial map catalogue read bytes (not compressed HTTP transfer) 26.89 → 12.90 MB; isolated map parse/fit 529→468ms; city construction 1.35→1.47s due to chunks/index. Walking placement 130→76ms, local collider rebuild 33–41→12–17ms (CPU-side benchmark, not full browser frame time). Live browser sample showed full-detail Hurva again on close approach, coarse recognizable silhouette at distant city view, and detailed Jaffa street doors when close. Actual FPS varies by hardware, scene, browser, animation, selected-outline rendering and other activity; not a controlled GPU benchmark. The outline's separate full-scene render is outside this request.

The dedicated test verifies phase_names and exact bounds, actual deferred loading and removal, selection and close-camera overrides, and conservative occlusion through known solid masonry rather than ground-floor openings. Other existing tests exercise real walkable doors, routes and grades.

## Western Wall direction and cemetery follow-up

Profiling the exact Western Wall Plaza camera and the same camera looking east toward the Mount of Olives identified the dominant native batch: **2,464 foliage sprigs × 80 triangles = 197,120 triangles**. The four protruding stone-relief batches added ~63,000 triangles. Their instances were globally grouped, so even distant views processed the whole wall. The new 10m × 6m local batches use three 20-triangle clumps per 28-sprig patch plus a small raised stone proxy; original authored foliage/stone instance matrices and materials are instantiated only within 17m/24m, respectively. The wall's structural backing masonry is unchanged, and distant foliage is non-colliding decoration.

The modern wall geometry test measured 295,680 → 46,984 triangles at distance (84.1% fewer); near the middle of the wall, original local detail restores a larger 185,932-triangle subset without loading distant ends in full. The paired 2026 Western Wall Plaza frustum reduced native modern plaza geometry 344,952 → 96,256 triangles; looking east 340,864 → 92,168. Other native geometry groups were much smaller: Temple Mount platform 51,968, landscape 49,428, later Temple Mount buildings 26,410, native cemetery 1,728 triangles in the plaza view. Including mapped city, catalogue, platform, later Mount, landscape and native cemetery (not every native scene or shadows), the corresponding views dropped 1,225,845 → 729,320 triangles (40.5%) and 1,058,975 → 567,406 (46.4%). The fine wall batching adds 88 draw calls to these views, a conscious geometry/submission tradeoff.

Native cemetery grave geometry was already inexpensive at distance (1,728 triangles vs 12,960 detailed). The modern mapped cemetery's broad strips, however, reached 98,064 triangles when approaching the Burial Caves. The same mapped cemetery grid now uses 65.7×39m tiles, 95m full individual-grave detail, 180m paired rows, separate distant group rows. Distant mapped cemetery triangle count is unchanged (12,264) with 44 instead of 18 batches; cemetery view 45,432 → 12,264; Burial Caves 98,064 → 16,968. Actual close graves still retain their authored two-box stone bodies and caps.

## Final stacked benchmark (9d223e1, with corrected Saint James entrance and Jaffa Road)

The three newly large assets are also covered: Saint James 160,512 → 45,465 triangles and 15.56 → 1.15 MB; Jaffa Road 80,978 → 3,052 and 4.10 MB → 157 KB; Omar 11,716 → 3,014 and 1.13 MB → 78 KB. Phase names and exact registration are checked. Initial named asset bytes in the 2026 map are 46.27 → 13.93 MB (69.9% fewer) in the matched local profile.

| Fixed view (same position/lens, mapped + named + profiled native groups) | Before | After | Triangle reduction | Calls before → after |
|---|---:|---:|---:|---:|
| Western Wall Plaza | 1,227,183 | 730,658 | 40.5% | 1,137 → 1,289 |
| Western Wall looking east | 1,058,975 | 567,406 | 46.4% | 711 → 858 |
| Temple Mount dense | 1,574,604 | 1,034,556 | 34.3% | 2,029 → 2,234 |
| Old City aerial | 1,631,511 | 1,142,729 | 30.0% | 2,277 → 2,522 |
| Jaffa market street | 1,581,319 | 1,061,771 | 32.9% | 1,771 → 2,055 |
| Jericho Road circle | 491,642 | 126,397 | 74.3% | 77 → 78 |
| Hurva Plaza | 1,085,407 | 556,656 | 48.7% | 773 → 762 |
| Jewish cemetery | 526,668 | 142,236 | 73.0% | 141 → 175 |
| Burial Caves | 581,874 | 145,860 | 74.9% | 136 → 168 |

The profile includes the platform, later Temple Mount, landscape, western plaza and cemetery groups but not every other native site or shadow passes. Initial map parse/fit 519→502ms and city build 1,328→1,467ms. Jaffa walker placement 103→82ms; rebuild samples 39,38,35 → 39,14,14ms. Timing is local, uncompressed, CPU-only. **Same live browser 2026 Western Wall camera:** 2,051,004 → 1,167,735 rendered triangles (43.1%), 1,841 → 2,032 draw calls; transient Stats sample 40 → 60 FPS (not sustained controlled FPS). This validates recognizable textured masonry and greenery, bridge and plaza geometry, with fewer submitted triangles. The extra draw calls are the tradeoff introduced by smaller cullable chunks; future profiling can tune their sizes if draw submission becomes dominant.
