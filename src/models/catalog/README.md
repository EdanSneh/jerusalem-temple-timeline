# Landmark studies

Run `npm start` from the repository root, then open [the catalogue](http://127.0.0.1:8000/models.html), [the memorial arch](http://127.0.0.1:8000/models.html#hurva/memorial-arch) or [the early prayer hall](http://127.0.0.1:8000/models.html#al-aqsa/timber). The gallery uses the same locally hosted Three.js bundle as the map. The map uses the same catalogue alongside its detailed reconstructions.

Each key in [index.json](index.json) names a self-contained GLB file. The default glTF scene is a representative form. Additional named scenes store selected physical changes in the same file. A viewer that only loads the default scene will omit those variations. In Three.js use `gltf.scenes.find(scene => scene.name === name)`.

These are schematic, freestanding studies. The builder uses shared architectural forms and selected site-specific details. The form controls how to interpret the count, for example arches, bays, tiers or sides. Materials, proportions and spacing are illustrative, including deterministic variation between similar buildings. The [map schedule](../../data/landmark-years.js) supplies approximate scale, placement and dates. The main timeline retains its more detailed custom geometry.

The [Russian Candle](../../../scripts/russian-candle.mjs) uses the same GLB in the gallery and on the map. Its `representative` scene contains the detailed church and bell tower. The map switches to the `distant` scene as the camera moves away. Both use the original solid colors and include the foundation.

The generator embeds procedural PNG textures for masonry, wood, glazed tiles, metal, terracotta, water and greenery. These patterns illustrate materials and do not reproduce measured historical finishes.

## Research references

Each scene lists references such as `20-ce:104`, the 104th record in [20-ce.json](../../../research/historical-facts/20-ce.json), counting from one. Records about people, uses, excavations, damage or unbuilt proposals link to a related structure or setting. A reference identifies the subject of the study. It does not guarantee that every detail or event is visible or establish the scene's date range.

For each fact marked `is_destruction: true`, the gallery offers **Before** and **After** links. The matching loss in the index selects a `before` scene and either an `after` scene or `null` for removal. Partial losses can replace the view with surviving geometry. A replacement can show a later rebuild. Views illustrate individual events independently and do not represent continuous year-by-year reconstructions. Disputed events show the scenario described in the cited account.

Losses cite the associated record and identify what was lost. A destructionYearRange preserves an inclusive interval where a single year is uncertain. Negative years indicate BCE. Read scope and qualification together with the date. Some events concern only part of a structure, a demolition order, removal or a disputed account. A rebuilt structure can have several losses. Absence of a loss means none was indexed from the records reviewed here.

## Maintenance

Use Node 22 or later. Run `npm ci`, then `npm run models` to regenerate the GLBs and `npm test` to validate glTF, load every scene in Three.js, check the one-to-one research references and validate the historical records.

After changing research, review affected row numbers and assignments before updating researchSHA256. The digest covers the UTF-8 JSON.stringify serialization of the flattened rows in lexical filename order. This guards against silently associating models with different facts after inserting or moving a row.
