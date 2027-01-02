# Jaffa Gate to Western Wall and Galicia rooftop route
Modern public walking geometry, not a real-world navigation or screening simulation. OpenStreetMap geometry © OpenStreetMap contributors, ODbL 1.0.

## References
- [Google Maps pedestrian directions](https://www.google.com/maps/dir/?api=1&origin=Jaffa+Gate+Jerusalem&destination=Western+Wall+Jerusalem&travelmode=walking) inspected directly: approximately 650 m, 11 minutes, largely downhill, via David Street, Jewish Quarter Street, Chain Street, HaKotel and Rav Getz steps. The September 2011 panorama at the Chain Street turn shows a vaulted market lane, limestone blocks, goods displayed in shallow shopfronts and worn narrow setts. Street View did not expose photos at several final step turns; these use OSM geometry and contemporary representative stone steps instead of inventing an exact tread count.
- [Western Wall Heritage Foundation visitor service](https://thekotel.org/en/visitor-service/) confirms public foot access from Jaffa Gate and the need for walking shoes. [Ma'alot HaRav Getz](https://commons.wikimedia.org/wiki/Category:Ma%27alot_HaRav_Meir_Yehuda_Getz) identifies the public upper north entry; [public photograph in the Ghana Ministry of Finance 2020 ministry report](https://mofep.gov.gh/sites/default/files/pbb-estimates/2020/2020-PBB-MoCRA.pdf#page=17) shows its limestone archway. The reconstruction uses a simplified stone exterior portal at the mapped public approach where a generic solid previously blocked the stairs. It does not reconstruct the screening apparatus, operational layout, or any access-control function.
- [Jerusalem Hotel Association Jewish Quarter tours](https://en.jerusalem-hotels.org.il/category/the-jewish-quarter) describes access to the rooftop viewpoint by iron stairs from Chabad Street. [Old City Roof Top Walk](https://israelinsideout.com/old-city-roof-top-walk/) explicitly describes the narrow metal staircase near the Chabad/St Mark intersection. OSM [stairs 1104187000](https://www.openstreetmap.org/way/1104187000), [Gagot Galizia polygon 655718796](https://www.openstreetmap.org/way/655718796) and [Chabad Street 26506011](https://www.openstreetmap.org/way/26506011) locate the public area and access. The roof height and tread dimensions are approximate; private roofs are not connected.
- [Israel Antiquities Authority excavations, Jerusalem Western Wall Plaza Excavations I](https://www.jstor.org/content/oa_book_edited/j.ctvpb3vzw) identifies the visitor-centre excavation immediately south of the public staircase and north of Aish HaTorah. Existing Beit Haliba proxy was overlapping the stairs. The adjacent unnamed OSM building [1528632636](https://www.openstreetmap.org/way/1528632636) is a reasonable but unverified approximation of the site parcel; its exact building identity/outline was not asserted. Google Maps search did not resolve a distinct Core House pin.
- The existing Chain Street and Khan models predate this change. The mapped [Silsileh way 277508275](https://www.openstreetmap.org/way/277508275) establishes the public street frontage; the Khan's southern facade is trimmed so that its existing courtyard route and the public street coexist.

## Route lengths and scope

| Modelled route segment | OSM ID(s) | Centreline metres |
|---|---|---:|
| Jaffa Gate approach | 472110707, 1550441533, 265414845 | 108.4 |
| Existing David Street | 279685572 | 249.0 |
| Jewish Quarter Street connector | 4710079 | 8.7 |
| Chain Street to HaKotel turn | 277508275 | 175.6 |
| HaKotel upper steps | 26493217 | 13.3 |
| HaKotel lane | 508242247 | 17.6 |
| HaKotel lower steps | 659765488 | 10.3 |
| Rav Getz steps | 26493216 | 19.8 |
| Western Wall Plaza approach | 288016683, 394161635 | 29.3 |
| **Total** | | **631.9** |

The last path reaches the public plaza, not the wall structure. Existing Western Wall terraces are used rather than duplicated. A distinct texture-batched, physically tiled procedural sett material is applied to the new ribbons, and the existing mapped-building storefront planner is generalized and reused for the Chain Street frontages only. The short vault at the market turn represents the observed architectural feature; the exact historical extent of the vaulted street is not known. Real step meshes follow the existing illustrative terrain; exact historical stair dimensions are not asserted. No photographic pixels are copied.

Galicia public rooftop has a measured OSM outline of approximately 504.4 m². The mapped staircase centreline is 12.53 m, with an approximate 4.25 m vertical ascent, a real landing, narrow steps and handrails. The same physical stairs allow return to the street, no teleport required. The deck preserves the actual OSM polygon above a schematic supporting masonry fabric between documented public lanes; unseen private rooms and ownership are not reconstructed, and no private-access connections are created.

## Spatial corrections required for public walkability
- Khan Sultan: anchor and rotation unchanged; first covered hall bay was 3.15 m long centred at local z=27, now 1.05 m at local z=25.95. South face moves from global z=109.575 to z=107.475. The connected hall→courtyard ramp is unchanged.
- Generic OSM building 394161631 was modeled as a solid wall over mapped HaKotel steps. Historic generic shell is unchanged; modern exterior becomes an open stone portal and overhead mass preserving the mapped host.
- Beit Haliba proxy: x −226, z 111, span 24, yaw 0 → x −236.7, z 144.2, span 46, yaw 0.18; approximate oriented plan 26×45 m. This puts the visitor centre south of the stairs according to IAA evidence, with the unnamed OSM parcel used as approximate registration rather than a claimed surveyed identification.
- The modern generic 38m Chain Street catalogue proxy is suppressed in modern city periods only, replaced by the actual mapped pedestrian street and nearby architectural frontage. Earlier catalogue representation is retained.

Tests exercise the real walking controller along each public waypoint and the round trip from Chabad Street to the Galicia viewpoint and back. The contemporary structures are hidden in older city phases.

### Galicia rooftop Dome of the Rock viewpoint
The [Western Wall Heritage Foundation tour](https://thekotel.org/en/tours/stones-with-a-human-heart/) identifies the Galicia Kollel rooftop as a public overlook with views of the Temple Mount and Dome of the Rock. [Israel Inside Out](https://israelinsideout.com/old-city-roof-top-walk/) describes visitors looking east from the market roof. The earlier animation stopped at the western part of the mapped deck, where modeled neighboring buildings obstruct the gold dome. The revised walk follows the existing continuous rooftop polygon to the exposed area near viewer coordinates (-451, 85.9), at the same actual 33.75m modeled deck elevation. It finishes at normal human eye height and smoothly turns and frames the dome with a 48° lens. The cityscape and native dome mesh are tested together with four independent sightline rays; no building is hidden, no camera height is artificially increased, and the real capsule walker reaches the new overlook and returns via the mapped stairs. The precise standing point is an illustrative location on the documented public roof, not a surveyed camera station.

## Alternate Armenian Quarter route (2026 guided walk)
The Jaffa–Kotel animation follows the requested southern street route without
removing the David/Chain market paving or its walkability. It passes the
street entrance to St James Cathedral; the cathedral itself is enclosed behind
its own courtyard and the guide does not enter private monastery rooms. It
continues south-east at Zion Gate rather than doubling back to St James Street.

- [Israel Ministry of Tourism walking guide](https://www.enjoyingisrael.com/trails/52863/a-tour-of-the-old-city-of-jerusalem) documents Hurva Square, Tiferet Israel Street, Misgav Ladach and the public descent to the Western Wall, and the return option via Zion Gate and Armenian Patriarchate Road.
- [Dan Hotels Jerusalem walking tour](https://www.danhotels.com/JerusalemHotels/Location?attraction_type=776) describes the stone-paved Habad Street corridor from Zion Gate and the Hurva/Cardo connection.
- [Google Maps, St James Cathedral](https://www.google.com/maps/search/?api=1&query=Saint+James+Cathedral+Armenian+Quarter+Jerusalem), Armenian Patriarchate Road panorama (November 2021, already inspected for the St James approach; see [saint-james.md](saint-james.md)). Street-side monastery gateway, pale limestone façades and paving are separate from the internal courtyard. No new Street View image was captured for this alternate route.
- Route geometry: the same local projected OSM extract used by the viewer, listed in `armenianKotelRoutes` in `src/models/kotel-route.js`. The short traversable connection across Hurva Square is an approximate path inside the mapped pedestrian square, not a measured centreline.
- OSM [way 44376249](https://www.openstreetmap.org/way/44376249) explicitly marks the covered portion of Armenian Patriarchate Road as a public road tunnel, width 2.2m / maximum clearance 2.9m. A generic block previously filled the entire passage. Its mapped upper volume is retained, with the passage open underneath.
- Mapped roadside trees are preserved, with canopy geometry raised for pedestrian headroom; synthetic trees are no longer planted inside this route's road corridor.
- Road, lane and stair widths are bounded schematic visual approximations except the documented covered road. Stair treads follow the viewer's terrain approximation; they are not a survey of actual step counts. The public entrance area is depicted as ordinary pedestrian paving and masonry; screening equipment and security layout are not reconstructed.

- The 1,424.2m route regression runs an actual character controller from Jaffa Gate through the full southern route. Its final approach uses the existing native plaza terrace steps instead of the schematic map edge, so the camera/visitor follows continuous stairs rather than abruptly dropping 2.74m. The original 631.9m David/Chain route and the Galicia roof ascent/return remain separately tested.
- Etz Chaim's old institutional study occupied the public HaYehudim lane. [Bircas HaTorah's own history](https://www.bircas.org/history-of-bircas-hatorah/) confirms that the predecessor premises in the Hurva complex consisted of two classrooms and that the school later moved. Retain the earlier historical study; from the modern mapped phase (2011), use the actual surrounding city fabric and landmark marker, rather than insert an unsupported standalone 20m box.
- [Jerusalem Foundation restoration project](https://jerusalemfoundation.org/old-project/st-marys-of-the-german-knights/) and [UNESCO report](https://whc.unesco.org/document/181413#page=83) document the surviving St Mary of the Germans archaeological remains. [OSM way 290733222](https://www.openstreetmap.org/way/290733222) confirms the actual church outline, approximately 44m east of the prior generic anchor. The earlier study anchor moves (-323,245)→(-279,237), span 23→25m, heading unchanged; from 1968 the study is replaced by representative low masonry at its actual mapped outline, not the erroneous five-floor OSM building or an intact medieval church. Surviving wall heights and missing segments are interpretive.
- The former representative Misgav Ladakh plaque anchor on the now-low German church ruin (OSM 290733222, edge 4) moves to the nearby standing lane-facing wall (OSM 1393310555, edge 1, 9.0m along, yaw 1.542 rad). The 5m relocation avoids a floating plaque; actual plaque positions remain representative.
