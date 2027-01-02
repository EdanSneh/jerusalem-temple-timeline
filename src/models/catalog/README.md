# Landmark studies

Run `npm start` from the repository root, then open [the catalogue](http://127.0.0.1:8000/models.html), [the memorial arch](http://127.0.0.1:8000/models.html#hurva/memorial-arch) or [the early prayer hall](http://127.0.0.1:8000/models.html#al-aqsa/timber). The gallery uses the same locally hosted Three.js bundle as the map. The map uses the same catalogue alongside its detailed reconstructions.

Each key in [index.json](index.json) identifies a GLB. Single-scene assets use `<id>.glb`. Buildings with several scenes use `<id>/model.glb`. The [path helper](path.js) selects the file for both viewers. The default glTF scene is a representative form. Additional named scenes store selected physical changes in the same file. A viewer that only loads the default scene will omit those variations. In Three.js use `gltf.scenes.find(scene => scene.name === name)`.

These are schematic, freestanding studies. The builder uses shared architectural forms and selected site-specific details. The form controls how to interpret the count, for example arches, bays, tiers or sides. Materials, proportions and spacing are illustrative, including deterministic variation between similar buildings. The [map schedule](../../data/landmark-years.js) supplies approximate scale, placement and dates. The main timeline retains its more detailed custom geometry.

The [reconstruction generators](../../../scripts/native-scenes.mjs) export the detailed map geometry alongside the studies. The gallery includes the named map scenes in its scene selector. The map uses the original placement, supports, visibility dates and camera distance thresholds. For example, the Russian Candle uses `representative` and `distant`, while Hurva uses `original` and `representative` for the 1864 and 2010 buildings.

The [landmark loader](../landmark.js) restores the procedural stone, tile and paving finishes and instance transforms. The [actor assets](../actors/) contain individual workers and a Roman spearman. Their JavaScript assembles instanced crews, updates their poses and keeps the walking routes in the historical scenes.

The detailed Qibli scene embeds original limestone, lead roof and ribbed-dome, and window grille maps. The lead sheeting is informed by the [Aga Khan Trust for Culture restoration record](https://www.archnet.org/sites/354?media_content_id=9809); the surface patterns are illustrative, not photograph-derived. The seven northern entrances are open through the later hall shell, with a continuous walking floor and connected pitched roofs. The interior is a simplified walkable space, not a detailed historic prayer-hall reconstruction. Other Al-Aqsa variants retain their original finishes and geometry.

The schematic studies embed procedural PNG textures for masonry, wood, glazed tiles, metal, terracotta, water and greenery. These patterns illustrate materials and do not reproduce measured historical finishes.

The six tunnel/aqueduct studies use physical metres and independent route/section lengths; see [passage scale research](../../../research/passage-scale.md). Their extra section views are covered close-up cross-sections rather than inflated freestanding arches. Underground locations use markers and selected schematic route guides in the map.

## Research references

Each scene lists references such as `20-ce:104`, the 104th record in [20-ce.json](../../../research/historical-facts/20-ce.json), counting from one. Records about people, uses, excavations, damage or unbuilt proposals link to a related structure or setting. A reference identifies the subject of the study. It does not guarantee that every detail or event is visible or establish the scene's date range.

For each fact marked `is_destruction: true`, the gallery offers **Before** and **After** links. The matching loss in the index selects a `before` scene and either an `after` scene or `null` for removal. Partial losses can replace the view with surviving geometry. A replacement can show a later rebuild. Views illustrate individual events independently and do not represent continuous year-by-year reconstructions. Disputed events show the scenario described in the cited account.

Losses cite the associated record and identify what was lost. A destructionYearRange preserves an inclusive interval where a single year is uncertain. Negative years indicate BCE. Read scope and qualification together with the date. Some events concern only part of a structure, a demolition order, removal or a disputed account. A rebuilt structure can have several losses. Absence of a loss means none was indexed from the records reviewed here.

## Maintenance

Use Node 22 or later. Run `npm ci`, then `npm run models` to regenerate the GLBs and `npm test` to validate glTF, load every scene in Three.js, check the one-to-one research references and validate the historical records.

After changing research, review affected row numbers and assignments before updating researchSHA256. The digest covers the UTF-8 JSON.stringify serialization of the flattened rows in lexical filename order. This guards against silently associating models with different facts after inserting or moving a row.
