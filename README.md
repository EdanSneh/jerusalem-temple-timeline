# Jerusalem Through Time

Explore the Temple Mount, the Mount of Olives, Mount Scopus, and the eastern edge of Jerusalem's Old City in an interactive Three.js viewer.

| Featured period | What the viewer shows |
| --- | --- |
| First Temple period | Rock-cut burial caves on the western slopes of the Mount of Olives |
| c. 18 BCE | The Herodian sanctuary and its surrounding courts |
| 70 CE | Roman troops and the destruction of the Second Temple |
| 691–715 CE | The construction phases of the Dome of the Rock and Al-Aqsa Mosque |
| 14th century | The growing Jewish cemetery on the Mount of Olives |
| 1886 | The Russian Orthodox Church of the Ascension and its Russian Candle tower |
| 1888 | The Church of St. Mary Magdalene |
| 1910 | The Lutheran Church of the Ascension at Augusta Victoria |
| July 1918 | The Hebrew University cornerstone ceremony on the Gray Hill estate |
| 1924 | The Church of All Nations at Gethsemane |
| April 1925 | The opening of the Hebrew University on Mount Scopus |
| After June 1967 | The Western Wall Plaza and the adjacent edges of the Jewish and Muslim quarters |
| 2011–2025 | [Old City walking guide](OLD-CITY.md) with seven gates, holy sites, pedestrian courts, trilingual street plaques and two roundabouts |
| 2026 | A present-day baseline with mapped Old City blocks, perimeter landmarks, the Western Wall Plaza, Mount of Olives, and Mount Scopus |

![The Temple Mount and the surrounding hills](preview.png)

## Explore

Drag the slider to preview any year from 1800 BCE to 2026 CE. Release it to update the map once. Newly visible buildings rise and shake together, even across a long jump. Use the minus and plus buttons or the focused slider’s arrow keys for single years. The calendar goes directly from 1 BCE to 1 CE.

Choose a dated animation below the slider to focus on an event. Use **Find a landmark** to locate a site or jump to its first modeled year if absent. The [model gallery](models.html) shows individual structures and their variations. Left and right arrows move through the gallery.

The [map schedule](src/data/landmark-years.js) gives illustrative locations, dimensions and display years for 296 groups. These are estimates. Some structures overlap, and distant sites including Kathisma, the Sanhedrin tombs, Solomon’s Pools and the Arrub aqueduct appear at the landscape edge. For a loss dated to an interval the map uses its final year unless an explicit scene change overrides it. The surrounding city uses period presets between the featured dates.

Use the named views to look at a landmark or **Recenter** to restore the selected view. Newly visible landmarks and street blocks shudder briefly as they rise into place. Choose **Ascension towers** to frame both bell towers on the Mount of Olives. The **Replay animation** and **Skip animation** controls appear where applicable. The operating system's reduced-motion setting skips playback.

Use **Under the platform** to see a schematic cutaway of the limestone ridge, retained fill, and southern vaulting. At the early twentieth-century stops, **Western Wall** shows the narrow prayer lane beside the Mughrabi Quarter. **Old City streets** shows its relation to the Jewish and Muslim quarter edges. The 1967 stop shows the later plaza in its place. Choose **2026** and **Western Wall** for the present plaza levels, stonework, prayer areas, and covered Mughrabi Bridge. **Dome of the Rock** gives a close view of its geometric tilework, marble facing, and ribbed dome.

<details>
<summary>Western Wall Plaza in 2026, from above and on foot</summary>

![The two courts, north arcade, prayer sections, and covered Mughrabi Bridge](previews/western-plaza.jpg)

![Limestone courses, prayer stands, and divider looking toward the Western Wall](previews/western-wall.jpg)

The plaza uses the mapped site outline. The stone relief, furnishings, and architectural details are illustrative. The adjoining arcade and the prayer areas draw on a Google Maps panorama and a [wide view across the plaza](https://commons.wikimedia.org/wiki/File:Dome_of_the_rock-Wailing_wall.jpg).

</details>

Double-tap **Space** within 320 ms or click the **Fly / Human** button to toggle modes. Switching preserves your view unless your body intersects a solid. In midair, gravity starts with your first movement. In Human mode, the first press jumps immediately and the second switches to flight from your current height. In Fly mode, ascent waits for the double-tap window to close. Drag to look, use WASD to walk (9 m/s), tap Space to jump and hold either Shift to sprint (36 m/s). Recenter and camera presets return to flight. Rapier loads on first use. Run `sh scripts/vendor-rapier.sh` after updating its pinned dependency. Collision uses nearby visible meshes and tracks rising landmark groups. Decorative details and custom cinematic effects can differ from the physical surfaces.

Click or tap a named landmark or its label to inspect it. Press **E** to inspect a landmark under the cursor or, if none is there, at the center of the view. Unnamed buildings have no card. Moving or dragging to look resets the aim to the center until you move the cursor again. Selecting a dated event or using **Find a landmark** also opens the site card. When several sites change in the same year, choose one in the card to read its records, even if the building has disappeared. A blue glow marks the selection. The panel gives the site’s name and a brief explanation. Expand **Historical facts** for dated records or follow **View in model gallery** to examine the model separately. Historical notes are ordered by proximity to the displayed year and can cover other periods. If a card opened from a click or navigation, pressing **E** over that site expands its historical facts. Press **Esc** or repeat **E** over the same building to close.

In both modes, drag or use the arrow keys on the map to turn in place. In flight, hold **W** or **S** to move forward or backward across the map. **A** and **D** move sideways. Hold **Space** to rise or either **Shift** key to descend. Combine them with WASD to move diagonally. Movement follows the direction you face and slows down as you zoom in. Use **Recenter** to return to the selected view.

Press **Tab** or click **Stats** to see frame rate, meshes in view, peak count, active meshes, draw calls, and triangles. Terrain tiles keep shared edges while reducing their triangle counts at a distance. Trees batch by grove and switch to fewer canopy clusters and polygons. Masonry, buildings, and cemetery terraces use simplified distant models. Counts reflect the active level of detail and include components such as paving stones and figures.

## Run and deploy

Use Node 22 or later. Run `npm ci` to install dependencies, then `npm start` and open [127.0.0.1:8000](http://127.0.0.1:8000/) in a WebGL 2 browser. Use `npm start -- 8080` to choose another port. Reload after edits. The preview server versions modules, styles, models and historical records together based on their contents. The map and gallery share a local Three.js bundle. Run `sh scripts/vendor-three.sh` to regenerate it when the pinned dependency changes.

Run `npm test` in a Git checkout to run all checks in parallel. Node discovers every `scripts/check-*.mjs` file. To run a single check, use `node --test scripts/check-preview.mjs` or substitute another filename. The research check compares reference numbers with `HEAD` by default.

The [live viewer](https://edansneh.github.io/jerusalem-temple-timeline/) has one URL. Opening, reopening, or updating a pull request targeting `main` from a branch in this repository requests a deployment of that commit. Pushing to `main` publishes the main-branch version to the same URL.

## Project layout

- [Landmark research](research/) collects dated building phases, historical sources and reference images by century.

- `src/timeline.js` defines the ordered events, their camera presets, and the landmarks visible in each period.
- `src/scenes/` connects each site’s 3D models to the viewer, with camera presets and labels.
- `src/models/` defines the geometry and materials for the shared Temple Mount, individual landmarks, and the mapped city blocks.
- `src/textures/` generates stone, paving, asphalt, and shrine finishes.
- `src/transitions/` implements the animated Temple Mount transitions and the shorter landmark entrances.
- `src/core/` provides the landscape, distance-based detail, model batching, figures, effects, and interface.
- `src/viewer.js` applies the timeline state and connects the scenes to the camera and renderer.

## Historical scope

The Temple Mount platform, retaining walls, and Western Wall masonry use one model at a fixed position from the Herodian scene through 2026. The shared model uses the mapped present-day outline as an approximation for earlier periods. Buildings and masonry that survive across dates share the same meshes and distance thresholds. From 1886 onward, the mapped blocks inside the Old City walls provide consistent volumes for buildings that haven’t been dated individually. This is an illustrative historical layout. The later Al-Aqsa complex and the Western Wall reuse their detailed models. The timeline switches period-specific features such as the Dome of the Rock finishes, the historic prayer lane and later plaza, and the modern covered bridge. The Hurva Synagogue appears at the late Ottoman stops and in 2026, after its destruction in 1948 and reopening in 2010. [Jerusalem Foundation](https://60.jerusalemfoundation.org/hurva-synagogue/)

The architecture, positions and terrain are interpretive. The reconstructed cutaway combines evidence about the uneven bedrock, retaining structures, fill and vaults across periods. It illustrates the supporting structures at the scale of the platform. The **Historical notes** panel includes the event sources and identifies which forms are illustrative.

[Western Wall foundations](https://hadashot.iaa.org.il/Report_Detail_Eng.aspx?id=15729) · [Mughrabi Quarter and the plaza](https://whc.unesco.org/document/8721) · [Mount of Olives burials](https://emekshaveh.org/en/death-and-redemption/) · [Hebrew University history](https://en.huji.ac.il/history)


## Terrain and animation checks

The map fits each catalogue scene to the terrain triangles beneath its footprint. Level buildings use masonry foundations. Detached buildings and hillside rows can sit at different elevations. The viewer keeps the same terrain detail under these sites at every zoom. The model gallery still shows the standalone geometry.

The [Haram al-Sharif site description](https://www.archnet.org/sites/4348) informs the distinction between the enclosure, elevated shrine terrace and surrounding slopes. The [Israel Nature and Parks Authority](https://en.parks.org.il/reserve-park/jerusalem-walls-city-of-david-national-park) describes the City of David slopes and the relationship between Gihon and Siloam. A [Library of Congress photograph](https://www.loc.gov/item/2014706109/) shows the Jaffa Gate clock tower in its setting. The map uses its own elevation grid and the mapped outlines below. The level areas at Siloam, Sultan’s Pool and Acra, the positions of the two northern pools, and the foundation depths are illustrative. Underground features appear as visible studies.

Run `npm test` for the dated animation sweep, or `node scripts/check-ground.mjs --report` for a diagnostic table. The tests check foundation contact, selected native mesh positions, final animation positions, interruption and the gate and tower moving together. They do not establish historical elevations or rule out overlaps between neighboring buildings.

## 2011–2026 map data

The 2011–2026 streetscape uses a snapshot of OpenStreetMap building footprints, paths, streets, walls, and mapped trees. The derived data in `src/data/jerusalem-2026.js` and `src/data/modern-road-surfaces.js` is licensed under the Open Database License 1.0. Model heights, roof shapes, facade details, and terrain are estimates where reference data is limited. OpenStreetMap way IDs in the footprint records make it possible to attach verified construction dates later. [OpenStreetMap contributors and license](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)

To regenerate the snapshot, use the [Old City extract](https://api.openstreetmap.org/api/0.6/map?bbox=35.2259,31.7724,35.2411,31.7841) and [Mount Scopus extract](https://api.openstreetmap.org/api/0.6/map?bbox=35.2430,31.7900,35.2493,31.7955) with `python3 scripts/import-modern-map.py old-city.osm mount-scopus.osm src/data/jerusalem-2026.js`.

Road and court data are regenerated separately. See the [road references and import command](OLD-CITY.md#roads-and-traffic-circles).
