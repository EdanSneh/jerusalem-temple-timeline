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
