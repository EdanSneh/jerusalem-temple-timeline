# Roman and Byzantine streets: reconstruction notes

This is an illustrative metre-scale route reconstruction, not a survey of the buried ancient pavement. Modern street centerlines and landmark anchors are useful evidence for the plan; they are not exact ancient coordinates. Route geometry follows the existing map coordinate system (metres east/south) and schematic terrain.

## Western Cardo

- The Roman route begins in the vicinity of the Damascus Gate plaza, forks south into the line of today's Suq Khan ez-Zeit, and ends near the inferred central crossroads. The documented section south of the plaza is approximately 400 m; the complete modeled approach is approximately 550 m.
- Justinian's sixth-century southern expansion carries the route toward the Nea Church (modeled total length roughly 953 m). The 543 scene boundary uses the Nea's completion as a convenient reference, not a measured street construction date.
- The excavated Byzantine southern corridor was 22.5 m wide, with 5 m porticos on either side of a 12.5 m central roadway. That cross section is generalized to the Roman reconstruction where the precise width is uncertain.
- Sources: [Cambridge: Iudaea/Palaestina](https://www.cambridge.org/core/books/rome-an-empire-of-many-nations/iudaeapalaestina/3BE0370F36214A171CD296BD14025700); [Nea Church and Cardo archaeological account](https://jewishvirtuallibrary.org/the-nea-church-and-the-cardo); [TAU excavation publication](https://archaeo.tau.ac.il/sites/humanities_en.tau.ac.il/files/media_server/ArchaeologyInstitute/Publications/IC/IC-02/Ch6-%20Shiff.pdf).

## Eastern Cardo

- The modeled 832 m alignment follows the fork from the gate plaza, the approximate Ha-Gai valley route, then the western side of the Temple Mount toward the presumed southern gate. Its course outside excavated sections remains approximate.
- In the excavated section the full corridor was 24 m: 8 m paved carriageway, two 1.5 m sidewalks and the remaining space in the colonnaded sides. Diagonal flagstone paving is distinct from the Western Cardo. The model generalizes this measured cross section and schematic column spacing along the route.
- Sources: [Israel Antiquities Authority excavation report](https://hadashot.iaa.org.il/Report_Detail_Eng.aspx?id=1219); [IAA Cornerstone publication](https://publications.iaa.org.il/cornerstone/vol10/iss1/5/); [paving excavations](https://hadashot.iaa.org.il/Report_Detail_Eng.aspx?id=18755); [Cambridge chapter](https://www.cambridge.org/core/books/rome-an-empire-of-many-nations/iudaeapalaestina/3BE0370F36214A171CD296BD14025700).

## Decumanus

- The main east–west alignment, approximately 650 m in this scene, follows the Jaffa Gate/David Street/Chain Street corridor toward the Temple Mount. A separate, narrower 502 m northern branch follows the possible Via Dolorosa alignment; this identification is debated and the branch is schematic.
- Outside the measured causeway the 8 m roadway with 1.5 m side strips is an illustrative reconstruction. The eastern end models a real grade-separated crossing above the Eastern Cardo: the excavated Great Causeway is approximately 100 m long and 10.8–11 m wide, and accounts describe approximately 8–9 m vertical separation. The modeled 10.9 m deck and supporting piers are schematic; the independent Wilson's Arch landmark represents its specific structure.
- Sources: [Cambridge chapter](https://www.cambridge.org/core/books/rome-an-empire-of-many-nations/iudaeapalaestina/3BE0370F36214A171CD296BD14025700); [IAA Great Causeway excavation](https://hadashot.iaa.org.il/Report_Detail_Eng.aspx?id=25120); [Kloner and Zissu, Eastern Cardo](https://lisa.biu.ac.il/sites/lisa/files/shared/BIU-Kloner_and_Zissu-Jerusalem_Eastern_Cardo.pdf); [IAA Western Wall Tunnel excavation](https://hadashot.iaa.org.il/report_detail_eng.aspx?id=1738).

## Implementation and limits

Route anchors are inferred from the above and modern street lines (© OpenStreetMap contributors, ODbL, as used by the project's modern-map importer). The centerlines are stored in src/data/roman-streets.js; scripts/roman-streets.mjs generates graded, metrically UV-mapped pavements, sidewalks, exposed column rows and causeway supports. Portico roofs and shop reconstructions are deliberately omitted rather than invented. Placement preserves actual model scale and route shape rather than fitting a single strip to a flat rectangular pedestal; a separate optional heading parameter supports rotation of standard catalog assets. The visible full-width reconstruction ends in 638 as in the existing timeline's display convention, not a claim that the underlying streets ceased to exist.
