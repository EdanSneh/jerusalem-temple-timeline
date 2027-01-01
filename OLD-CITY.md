# Walking the Old City, 2011–2026

Choose **Misgav Ladakh**, **Damascus Gate**, **Hurva Synagogue** or **Holy Sepulchre** in the view bar. Use **Find a landmark** for the other gates and **Al-Kas Fountain**. Double Space switches to walking. Press E while facing a landmark to inspect it.

| Misgav Ladakh Street | Damascus Gate |
| --- | --- |
| ![Trilingual glazed tiles in a stone frame](previews/old-city-walk.jpg) | ![Northern approach, steps, rails and towers](previews/old-city-damascus.jpg) |
| **Church of the Holy Sepulchre** | **Al-Kas Fountain** |
| ![South portals and ladder](previews/old-city-church.jpg) | ![Basin with decorative ironwork and taps](previews/old-city-fountain.jpg) |

## Seven entrances

| Site | What to look for |
| --- | --- |
| [Damascus Gate](https://www.openstreetmap.org/way/616186088) | The northern approach crosses a [mapped plaza](https://www.openstreetmap.org/way/217547413) between banks of steps. Railings run toward the recessed arch between two projecting towers with stepped battlements. There is a second paved area inside. |
| [Jaffa Gate](https://www.openstreetmap.org/node/561157424) | Enter from the northwest, then turn left through the side opening. The exterior forecourt has fixed bollards. The paving continues inside at Omar Ibn El-Khattab Square. |
| [New Gate](https://www.openstreetmap.org/node/561085431) | A broad rounded arch through a shallow stretch of the northwest wall, with a clear road opening. |
| [Herod’s Gate](https://www.openstreetmap.org/way/291746174) | A smaller projecting gatehouse, a floral stone motif above the opening and paving just inside the wall. |
| [Lions’ Gate](https://www.openstreetmap.org/way/288395731) | The eastern opening lines up with Lions’ Gate Street. Look for two stylized pairs of carved animals and the projecting stonework above the arch. |
| [Dung Gate](https://www.openstreetmap.org/node/29944308) | A widened southern road opening with a low arch. A paved strip and a capped retaining wall with railings lie west of the entrance. |
| [Zion Gate](https://www.openstreetmap.org/node/5003920348) | A deep gatehouse on the oblique southern wall. Small chips mark the stone around its pointed entrance. |

## Holy sites and squares

- The [Holy Sepulchre courtyard](https://www.openstreetmap.org/way/612045223) faces the paired south portals. The right portal is blocked. Look up for the ladder on the ledge, the arched windows, the bell tower and the two main domes.
- [Al-Kas](https://www.openstreetmap.org/way/291836683) sits between the Dome of the Rock and Al-Aqsa. The modeled fountain has a circular basin, concentric curbs, taps and an [ornamental iron fence](https://masjidalaqsa.net/water-sources-and-wells/).
- At [Hurva Plaza](https://www.openstreetmap.org/way/290730185), the pavement follows the mapped square beside the synagogue. A second paved area lies to the west.
- The detailed Western Wall and prayer courts are visible throughout this range. The bridge keeps the timeline’s scaffold variant in 2011 and switches to the covered walkway in 2012.

### Hurva Synagogue

| From the plaza | From above |
| --- | --- |
| ![East terrace, stairs and stained glass](previews/hurva-plaza.jpg) | ![Dome, iron balcony and low western wing](previews/hurva-above.jpg) |

The rebuilt exterior appears from 2010 onward. The [mapped footprint](https://www.openstreetmap.org/way/45081545) includes the low western wing. The white dome sits over the square eastern hall. Follow the steps up from the plaza to see the large arch and the three-lobed stained glass. Twelve windows open onto a circular balcony above.

The model uses [architectural descriptions and photographs](https://en.wikipedia.org/wiki/Hurva_Synagogue), a [plaza view](https://commons.wikimedia.org/wiki/File:18067-Jerusalem_(28992334565).jpg) and a [stained glass detail](https://commons.wikimedia.org/wiki/File:Hurvastainedglassexterior.jpg). The stair run fits the viewer’s terrain. Ornament and proportions are approximate.

## Street plaques

The 19 signs use raised limestone frames and three rows of glazed tile. Hebrew and Arabic are rendered right to left above condensed English lettering. Each plaque sits on a mapped building edge. The street names and routes informed placement. Exact mounting locations and most spellings are illustrative.

| Street | Plaques | Where to look |
| --- | ---: | --- |
| [Misgav Ladakh](https://www.openstreetmap.org/way/290730038) | 4 | Along the Jewish Quarter lane west of the Western Wall. The close view uses the spelling in the supplied photograph. |
| [Bab el-Silsila / Chain Street](https://www.openstreetmap.org/way/277508275) | 3 | Between the market and Chain Gate, including the junction with Misgav Ladakh. |
| [David Street](https://www.openstreetmap.org/way/279685572) | 2 | On the route east from Jaffa Gate toward the market. |
| [Christian Quarter Street](https://www.openstreetmap.org/way/26492706) | 3 | From the David Street junction north past the west side of the Holy Sepulchre. |
| [El-Wad](https://www.openstreetmap.org/way/26496070) | 2 | South of Damascus Gate and near the Via Dolorosa turn. |
| [Via Dolorosa](https://www.openstreetmap.org/way/44830379) | 3 | On the eastern approach and along the stepped western section. |
| [Lions’ Gate Street](https://www.openstreetmap.org/way/744664057) | 2 | Along the eastern route toward Via Dolorosa. |

## Evidence and limits

The shared streetscape combines [September 2011 Street View near the Holy Sepulchre](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=31.77748,35.22969&heading=345), the supplied plaque photo, [Jaffa Gate](https://commons.wikimedia.org/wiki/File:Jaffa_Gate_Jerusalem.jpg), [Lions’ Gate](https://commons.wikimedia.org/wiki/File:LionsGate_Jerusalem.JPG) and [church](https://commons.wikimedia.org/wiki/File:Church_of_the_Holy_Sepulchre_by_Gerd_Eichmann_(cropped).jpg) photographs, and a later OpenStreetMap snapshot. Google imagery is reference only. The project does not embed or request it.

One layout serves 2011–2026. The projection, terrain, stair rises, railing patterns, building heights and passage bends are approximate. The models depict exteriors. The sealed Golden Gate and the individual entrances to the Temple Mount retain their prior models.

The [supplemental court geometry](src/data/old-city-courts.js) and wall anchors derive from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). To refresh the courts, save the [Old City XML extract](https://api.openstreetmap.org/api/0.6/map?bbox=35.225,31.771,35.238,31.784) and run `python3 scripts/import-modern-map.py --courts old-city.osm src/data/old-city-courts.js`. Check the way IDs and sign anchors when updating the underlying map.
