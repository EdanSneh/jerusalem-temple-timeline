# Terra Sancta Museum: hosted institution, not a freestanding building

The old catalogue placed a generic 38 m freestanding museum at (-672,-174), in the wrong location and overlapping four independent mapped building footprints. The organization’s [own history](https://www.terrasanctamuseum.org/en/the-museums-of-the-franciscans-in-jerusalem-120-years-at-the-service-of-christian-history-in-the-holy-land/) states that the original 1902 museum was a room of St Saviour’s Convent whose exact location is unknown, closed in 1927, and reopened in 1931 on the ground floor of the existing Convent of the Flagellation. Its archaeology and multimedia exhibitions are in the latter complex today ([museum overview](https://www.terrasanctamuseum.org/en/our-museums/), [visit](https://www.terrasanctamuseum.org/en/visit-us/)). The distinct Art and History section at St Saviour is not treated as a second standalone building.

Google Maps verified the modern archaeological museum at 1 Via Dolorosa (plus code Q6JM+6H) and St Saviour at St Francis Street 1 (Q6HG+FX). Those approximate public pins project to (-185,-315) and (-800,-107). The marker at St Saviour indicates only the convent, not a surveyed room.

The existing OSM snapshot has actual named [Terra Sancta Museum footprint 744674896](https://www.openstreetmap.org/way/744674896), tagged three storeys: bounding envelope 83.6 × 27.0 m, snapshot nominal height 9.8 m. This is the whole existing host building, **not** a measured museum floor area. Nearby church clearings were inadvertently suppressing it. Retain this exact mapped host polygon and do not add a freestanding museum.

## Exact changes

| Landmark | Old → new x,z (m) | Old → new nominal span | Heading | Plan / display |
|---|---|---|---|---|
| Terra Sancta | (-672,-174) → (-800,-107) (1902–1926), absent 1927–1930, (-185,-315) (1931 onward) | 38 m study retained in catalogue, no building displayed | unchanged | Nonphysical 1.8 m institution location marker; preserve actual mapped host. |
| Flagellation | (-165,-314) → (-160.36,-305.04) | 22 m retained | 0° → 13.751° (0.24 rad) | Fit independently to 21.78 × 10.06 m oriented footprint identified by [OSM 744674450](https://www.openstreetmap.org/way/744674450). |
| Condemnation | (-191,-309) → (-204.99,-295.50) | 18 → 16 m nominal | 0° → 10.886° (0.19 rad) | Fit independently to 14.93 × 11.22 m oriented footprint identified by [OSM 744674226](https://www.openstreetmap.org/way/744674226). |

Both adjacent church plans must be independently fitted because their previous square-ish generic geometry overlapped the authentic host restored by this change. Model vertical scale remains schematic and is constrained by the narrower plan axis rather than a fabricated measured height. No change to Malikiyya or any unrelated building. The gallery asset remains a schematic study; the in-map museum panel describes the host without presenting the old oversized gallery building as a real separate museum.

No new collision candidates in the same raster audit versus PR25 at 78762de; all four former Terra Sancta ↔ OSM overlaps removed (116, 72, 20, 16 m²). Existing 84 candidates reduced to 80. Both chapels remain distinct, and the host is rendered from its real mapped polygon. Results refer to this isolated revision before concurrent unrelated PR25 changes.
