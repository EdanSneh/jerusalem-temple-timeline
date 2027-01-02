# Distant architectural model shading

## Root cause and scope

The separate distant GLBs originally welded all same-colour vertices by position, then simplified the disconnected details and averaged normals across the resulting geometry. This produced false curved shadows on flat masonry and distorted roof profiles (not a texture filtering problem). In the #38 starting revision (`8d273fb`), **21 of 24 distant assets** contained exactly-horizontal, upward-facing faces with vertex normals deviating from vertical (normal.y < .99): **6,190 bad faces** in total. All six user-reported examples reproduced in the actual WebGL gallery by temporarily loading the distant assets directly.

## Fix

- Stage-aware, **source-authored** coarse assets for Muristan Bazaar, Cotton Merchants’ Market, Khan al-Sultan, Hurva, Kidane Mehret and Dominican Basilica. Use the original model generators’ mapped parcel, exact historical phase definitions, roof envelopes, masonry profiles and door/window positions. Use simple continuous arched roof shells, clear recessed fronts, reduced curves and native Hurva instances rather than generic decimation of small disconnected detail.
- All other existing distant assets are regenerated using a crease-aware normal reconstruction after their existing simplification and exact registration. Adjacent faces only share smoothing within 25.7 degrees; exactly horizontal normals are preserved vertically, while dome/cylinder curves remain smoothly shaded. Neither their simplified triangle topology nor the actual nearby GLBs, texture materials, walking/collision meshes, location, dates or scale changed.
- All 24 distant files have the same phase names and world bounds as the original full files. The map still only loads full detailed assets on approach/inspection, drops the full mesh at distance, and does not load detailed textures for these low-detail assets.

| Asset (all phases) | Old distant triangles | New distant triangles | Old bad horizontal faces | New bad horizontal faces |
|---|---:|---:|---:|---:|
| Muristan Bazaar | 11,871 | 6,153 | 86 | 0 |
| Cotton Merchants’ Market | 5,616 | 7,176 | 43 | 0 |
| Khan al-Sultan | 7,181 | 4,464 | 295 | 0 |
| Hurva | 12,237 | 16,045 | 409 | 0 |
| Kidane Mehret | 3,470 | 4,304 | 190 | 0 |
| Dominican Basilica | 2,134 | 2,692 | 119 | 0 |
| All 24 | 152,031 | 150,356 | 6,190 | 0 |

The total distant triangle budget is **1,675 triangles lower** (-1.1%), even with more accurate silhouettes on the six reported sites. Maintaining sharp edges requires some extra normal-split vertices: all distant GLBs together increase from 4,247,256 to 6,277,316 bytes (+2.03 MB); Hurva’s own proxy is smaller (347,296 → 189,872 bytes) due to retained instancing. The full native model files are unchanged. Architectural material/geometry do not switch to arbitrary textures or full-detail copies at distance.

## Verification

`node scripts/build-landmark-lods.mjs` regenerates the assets; `node tests/check-distance-lod.mjs` checks all phases and exact bounds, triangle reduction against detailed originals, absence of far texture maps, all 7,803 horizontal faces having correct upward normals, and real loader near/far selection/eviction behavior. All 36 stacked tests passed, including actual walker and market routes. Visual comparisons of the six named before/after distant assets in the real rotating gallery: previously melted walls, dark blotches and fragmented roofs become crisp masonry planes, stable dome and roof profiles and recognizable openings. The 2026 Old City aerial entry point was checked separately. The authored proxy's approximate hidden interiors are not designed for walking (nearby detailed meshes continue to supply those).
