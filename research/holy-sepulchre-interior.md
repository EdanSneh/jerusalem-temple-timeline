# Modern Church of the Holy Sepulchre: walkable interior

The exterior model is registered to OSM and the earlier parvis reconstruction.
Previously the building was a solid mass with a 3m entry recess; the real
western (left) doorway now leads into the actual church, not a separate model.

## Evidence
- William Harvey's ground-level plan (1955), reproduced in Raymond Cohen,
  *Saving the Holy Sepulchre* (2008), [frontispiece](https://api.pageplace.de/preview/DT0400.9780199719907_A23608689/preview-9780199719907_A23608689.pdf#page=7):
  the south vestibule/Stone of Unction, westward Rotunda, east-facing
  central Aedicule, Catholicon and eastern apsidal ambulatory. The floor
  plan was referenced against the existing mapped south doorway and domes,
  with its scale bar to approximate relative room positions.
- Grazia Tucci and Valentina Bonora, 2007–2009 [survey plans and sections, figs 42–45](https://altralineaedizioni.it/wordpress/wp-content/uploads/2019/11/anteprima-JERUSALEM.pdf#page=18).
  [Survey methodology](https://www.isprs.org/proceedings/XXXVIII/5-W16/pdf/tucci_bonora.pdf):
  terrestrial surveying and point-cloud-based architectural documentation.
- Custody of the Holy Land, [Basilica of the Holy Sepulchre](https://www.custodia.org/en/sanctuaries/basilica-of-the-holy-sepulchre/):
  Calvary stair to east of the entrance, red Stone of Anointing and mural,
  Anastasis to the left, colonnade and upper gallery, present Aedicule (1810),
  and 1997 restored dome. Describes which cells are reserved for custodians.
- 2017 NTUA survey [geometric documentation](https://isprs-archives.copernicus.org/articles/XLII-5-W1/487/2017/isprs-archives-XLII-5-W1-487-2017.pdf):
  Aedicule approximately 8.3×5.5m including projections, height
  6.7m to roof, outer cupola over western tomb. The follow-up
  [technical volume](https://dokumen.pub/transdisciplinary-multispectral-modeling-and-cooperation-for-the-preservation-of-cultural-heritage-first-international-conference-tmmch-2018-athens-greece-october-10-13-2018-revised-selected-papers-part-i-1st-ed-978-3-030-12956-9-978-3-030-12957-6.html)
  refines body 7.85×5.20m, Chapel of Angel 2.9×3.4m and tomb chamber
  2×1.9m, cupola apex around 12.1m. The actual low tomb doorway remains
  too low for the standing game capsule; its visible interior is modeled.
- [Stone of Anointing description](https://www.madainproject.com/stone_of_anointing),
  approximately 2×1m, hanging votive lamps, modern three-part wall
  mosaic with red cloth and blue balconies. The image content of the
  sacred mosaic is not copied: the framed color panels are illustrative.
- [2026 Doron Altaratz 360 documentation](https://altaratz.com/project/church-of-the-holy-sepulchre-jerusalem/)
  and [interior virtual tour](https://www.p4panorama.com/gallery-item/holy-sepulchre-church-360-virtual-tour/).
  These confirm the visitor circulation and visual organization. Main plan
  and published visual documentation, not copied photographic pixels.

## Modeling
- The actual existing building volumes are carved, preserving the OSM roof
  shapes and courtyard. Main ground floor shares the entrance level. No
  duplicated building, transparent wall, teleport, or gallery-only model.
- Real walkable routes: open left door, vestibule, turn left into the
  Anointing/Three Marys circulation, Rotunda and its Aedicule's east entrance,
  Chapel of the Angel, central nave of Catholicon, and return through the
  same door. Both domes have hollow drums and visible interior soffits.
- Altars, private rooms and unmodeled upper/underground chapels are closed.
  The stair toward Calvary is represented but its full upper chapel not
  reconstructed. The eastern ambulatory is indicative; not every chapel
  and circulation opening is reproduced.
- Interiors use interpretive colors, lamps, marble floor surfaces, connected
  columns and arch bays. Heights, ornament and furniture placement are
  representative except where explicitly measured. Aedicule material,
  roof height and chambers are derived from documented dimensions.
- The modern native model applies from 2011 (the existing detailed-street
  state); earlier historical GLBs and dates remain unchanged. The scene
  represents stable modern fabric, not exact temporary construction barriers.
- Room carving uses scanline decomposition into non-overlapping polygons,
  one buffer per mass, with repeated arches and lamps instanced. The modern
  detailed church currently has approximately 63,670 triangles/165 mesh
  draws including the pre-existing exterior; no additional remote asset
  loading. A separate native far shell retains the mapped outer footprint and dome silhouettes without drawing carved rooms, lamps or galleries; detailed collision geometry switches in within 145m via the shared native detail controller.

## Validation
The original parvis, left-open/right-closed gate and minaret tests remain.
The actual Rapier standing human capsule traverses the entry, Rotunda,
Aedicule entrance, Catholicon and returns to the parvis continuously;
a vertical ray confirms the hollow Rotunda to the dome. Also manually
entered the church in the live 2026 Chrome map using Human-mode WASD.
