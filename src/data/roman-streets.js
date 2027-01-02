// Interpretive Roman street centerlines in the map's east/south metre frame.
// Anchors follow the existing mapped Khan ez-Zeit/Habad, Ha-Gai/Al-Wad,
// David/Chain Street and Via Dolorosa axes. See research/roman-streets.md.
const plaza = [-520, -435];
const fork = [-482, -375];
const crossing = [-475, 103];
const romanWest = [plaza, fork, [-485, -322], [-479, -227], [-473, -171], [-470, -93], [-469, -50], crossing];
const justinianWest = [...romanWest, [-474, 165], [-477, 222], [-482, 290], [-486, 355], [-487, 423], [-492, 445], [-495, 505]];
const eastern = [fork, [-448, -342], [-418, -304], [-389, -283], [-365, -253], [-327, -203], [-303, -183],
  [-279, -147], [-267, -96], [-264, -54], [-254, -2], [-240, 57], [-236, 84], [-225, 160],
  [-214, 220], [-200, 277], [-194, 322], [-190, 369]];
const decumanus = [[-790, 125], [-694, 118], [-654, 112], [-597, 108], [-546, 107], crossing,
  [-448, 112], [-397, 109], [-336, 99], [-304, 94], [-270, 89], [-246, 84], [-224, 77], [-190, 66], [-151, 50]];
const northern = [[-365, -253], [-318, -266], [-268, -275], [-221, -285], [-150, -300],
  [-112, -308], [1, -339], [125, -360]];

export const romanStreets = {
  'western-cardo': {
    anchor: [-482, 30], span: 940,
    scenes: { representative: romanWest, byzantine: justinianWest },
    carriageway: 12.5, sidewalk: 0, portico: 5, columnSpacing: 5.6, columnHeight: 4.5,
    junctions: [fork, crossing],
  },
  'eastern-cardo': {
    anchor: [-330, -35], span: 775,
    scenes: { representative: eastern },
    carriageway: 8, sidewalk: 1.5, portico: 6.5, columnSpacing: 5.6, columnHeight: 4.3,
    diagonal: true, junctions: [fork, [-365, -253], [-236, 84]],
  },
  decumanus: {
    anchor: [-335, -120], span: 920,
    scenes: { representative: decumanus },
    // Width away from the documented causeway is illustrative, not a measurement.
    carriageway: 8, sidewalk: 1.5, portico: 0,
    northern: { points: northern, carriageway: 6, sidewalk: 0.7, portico: 0 },
    causeway: { start: [-246, 84], crossing: [-236, 84], width: 10.9, rise: 8.5 },
    junctions: [crossing, [-236, 84]],
  },
};

export const routeLength = points => points.slice(1).reduce((sum, p, i) =>
  sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);
