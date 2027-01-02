// Approximate routes in the viewer's east/south metre frame. See
// research/jerusalem-walls.md for plans, anchors and date conventions.
// Order matters only for the menu. Each route has an independent lifetime.
export const wallPeriods = [
  [-1800, 'Gihon passage', 'Middle Bronze II · Paired walls protected access to the spring. The tower’s date is disputed.'],
  [-1000, 'Ophel fortification', 'A proposed 10th-century BCE date for the Ophel wall remains disputed.'],
  [-750, 'Eastern slope', 'Mid-8th century BCE · Excavations trace about 200 m of wall above the Gihon Spring; the older fortified passage had ceased operating.'],
  [-725, 'Broad Wall', 'Late 8th century BCE · The Broad Wall and Israelite Tower protected the Western Hill.'],
  [-586, 'Babylonian conquest', '586 BCE · Jerusalem fell and its defenses were breached. Eastern masonry survived; the other modeled alignments are shown as illustrative ruins.'],
  [-445, 'Nehemiah’s repairs', '5th century BCE · Nehemiah describes repairs; their alignment is uncertain. Earlier masonry and illustrative broken remains are retained.'],
  [-332, 'Early Hellenistic city', 'The settlement centered on the Eastern Hill. Earlier remains persist in this study, but their use and the extent of defenses are uncertain.'],
  [-150, 'First Wall', 'Mid-2nd century BCE · Hasmonean defenses enclosed the Southwestern Hill and City of David.'],
  [-37, 'Second Wall', 'Late 1st century BCE · A northern extension ran from Gennath Gate to Antonia. An earlier date is possible.'],
  [41, 'Third Wall foundations', '41–44 CE · Agrippa I began a northern wall. Work stopped at the foundations.'],
  [66, 'Third Wall completed', '66–70 CE · Revolt forces finished the Third Wall. The First and Second Walls remained inside it.'],
  [70, 'Roman siege', '70 CE · The northern walls fell. Titus spared three towers and part of the western wall.'],
  [135, 'Aelia Capitolina', '2nd century CE · The Roman gate beneath Damascus Gate originally stood free of a city wall.'],
  [300, 'Late Roman circuit', 'Late 3rd–4th century CE · The north gate became part of a circuit. Its date and outer limits are debated.'],
  [450, 'Eudocia’s wall', 'Mid-5th century CE · The southern circuit enclosed Mount Zion, the City of David and Siloam.'],
  [1033, 'Fatimid rebuilding', 'Early 11th century · The southern route moved north. Mount Zion and Siloam lay outside by 1099.'],
  [1099, 'Crusader defenses', '1099–1187 · The Crusaders inherited the smaller perimeter and repaired its defenses.'],
  [1187, 'Saladin’s defenses', 'After 1187 · An outer southern wall brought Mount Zion back inside the defenses.'],
  [1202, 'Ayyubid towers', '1202–1217 · New towers reinforced the shorter southern line. The outer wall is retained provisionally until the 1219 dismantling.'],
  [1219, 'Dismantled defenses', '1219–1220 · Al-Muʿazzam ʿIsa ordered the walls dismantled. Broken illustrative remnants persist; the citadel initially survived.'],
  [1239, 'Frankish repairs', '1239 saw renewed destruction; after Frankish reoccupation in 1241, limited repairs are shown near the north gate. Their exact extent is uncertain.'],
  [1244, 'Breached perimeter', 'The city remained breached through the Mamluk period. Illustrative low ruins remain until Ottoman rebuilding; the citadel is separate.'],
  [1537, 'Ottoman rebuilding', '1537–1541 · Suleiman’s builders repaired and rebuilt the circuit in stages, replacing the illustrative medieval ruin layer.'],
  [1541, 'Ottoman circuit', '1541 · The completed circuit enclosed the Old City. Mount Zion and the City of David lay outside.'],
  [1889, 'New Gate', '1889 · A new entrance opened in the northwest wall.'],
  [1898, 'Jaffa Gate breach', '1898 · A carriage road opened between Jaffa Gate and the citadel.'],
  [1952, 'Dung Gate widened', '1952 · The narrow southern passage was widened for traffic.'],
  [2011, 'Old City today', 'The Ottoman circuit survives with later openings and repairs.'],
];

export const wallPeriodAt = year => wallPeriods.findLast(([start]) => start <= year);

// The Hasmonean and Byzantine circuits share a broad southern corridor.
// The excavated tower and wall at Mount Zion occupy distinct alignments.
const south = [
  [-770, 531], [-788, 770], [-675, 860], [-583, 943], [-461, 943],
  [-367, 927], [-276, 944], [-153, 997], [-113, 995], [-65, 867],
  [-42, 792], [-39, 657], [-19, 565], [24, 493], [85, 400], [145, 184],
];
const north = [
  [-780, 146], [-916, -45], [-951, -174], [-798, -249], [-602, -378],
  [-466, -472], [-395, -538], [-221, -582], [-36, -637], [72, -668], [110, -286],
];
const shortSouth = [
  [-780, 146], [-770, 531], [-585, 542], [-490, 530], [-330, 477],
  [-320, 413], [-250, 381], [-221, 330], [-12, 296], [-9, 208], [157, 182],
];
// The reconstructed citadel occupies the west side of this junction.
// Keep the conjectural medieval circuit outside its courtyard and connect
// at the perimeter, rather than traversing the fort with a straight chord.
const citadelSouth = [[-780, 146], [-762, 160], [-769, 204], [-783, 232], ...shortSouth.slice(1)];
const first = [
  [-780, 146], [-739, 102], [-667, 80], [-495, 83], [-370, 94],
  [-244, 28], [-161, 9],
];
const second = [
  [-637, 81], [-642, -60], [-533, -85], [-538, -408],
  [-461, -480], [-350, -497], [-258, -404], [-169, -270],
];
const third = [
  [-780, 146], [-940, -91], [-1150, -553], [-1214, -696], [-1110, -830],
  [-1098, -930], [-610, -1160], [-223, -1340], [-40, -1265], [29, -1172],
  [78, -920], [72, -668], [110, -286],
];
const zion = [[-770, 531], [-788, 770], [-675, 860], [-583, 943],
  [-461, 943], [-367, 927], [-276, 944], [-220, 826], [-220, 330]];

// A supported stretch has a published position. The connecting routes
// are interpretive, including the extrapolated ends of excavated stretches.
export const wallRoutes = [
  { name: 'Gihon passage', from: -1800, until: -750, width: 3, height: 5,
    sections: [[[26, 534], [51, 534]], [[26, 539], [50, 539]]] },
  { name: 'Ophel', from: -1000, until: -586, proposed: true,
    sections: [[[-42, 304], [26, 291]]] },
  { name: 'Eastern slope', from: -750, until: -586, width: 4, height: 6,
    sections: [[[29, 437], [17, 463], [12, 512], [5, 575], [6, 628]]] },
  { name: 'Broad Wall', from: -725, until: -586, width: 7, height: 8,
    sections: [[[-481, 208], [-458, 185], [-426, 185]]] },
  { name: 'Israelite Tower', from: -725, until: -586, width: 4,
    sections: [[[-346, 170], [-334, 170], [-334, 182]]] },
  { name: 'Western Hill', from: -725, until: -586, proposed: true,
    sections: [[[-481, 208], [-646, 257], [-721, 415], [-770, 531], ...south.slice(1, -4)],
      [[-426, 185], [-346, 170]], [[-334, 182], [-162, 180], [-62, 235], [29, 437]],
      [[6, 628], [-39, 657]]] },
  { name: 'First Wall', from: -150, until: 70, proposed: true,
    sections: [first, [[-780, 146], ...south]] },
  { name: 'First Wall · Citadel', from: -150, until: 70, width: 4,
    sections: [[[-780, 146], [-774, 199]]] },
  { name: 'First Wall · Mount Zion', from: -150, until: 70, width: 4,
    sections: [[[-462, 947], [-370, 933]]] },
  { name: 'Second Wall', from: -37, until: 70, proposed: true, sections: [second] },
  { name: 'Third Wall', from: 41, until: 70, proposed: true, sections: [third] },
  { name: 'Third Wall · Russian Compound', from: 41, until: 70, width: 4,
    sections: [[[-1150, -553], [-1163, -581]]] },
  { name: 'Western remnant', from: 70, until: 300, proposed: true,
    sections: [[[-780, 146], [-770, 531]]] },
  { name: 'Late Roman circuit', from: 300, until: 450, proposed: true, sections: [north, shortSouth] },
  { name: 'Northern defenses', from: 450, until: 1219, proposed: true, sections: [north] },
  { name: 'Eudocia’s wall', from: 450, until: 1033, proposed: true, sections: [[[-780, 146], ...south]] },
  { name: 'Eudocia’s wall · Mount Zion', from: 450, until: 1033, width: 2.5,
    sections: [[[-462, 943], [-367, 927]]] },
  { name: 'Southern defenses', from: 1033, until: 1219, proposed: true, sections: [citadelSouth] },
  { name: 'Saladin’s outer wall', from: 1187, until: 1219, proposed: true, sections: [zion] },
  { name: 'Damascus Gate', from: 1099, until: 1219, width: 4,
    sections: [[[-487, -455], [-466, -472], [-441, -495]]] },
  { name: 'Southern tower', from: 1202, until: 1219, width: 4,
    sections: [[[-571, 540], [-548, 536]]] },
];

// The 2020–2025 IAA excavations establish that eastern masonry survived
// the conquest and was partly cut/reused in the Hellenistic period. Model a
// representative c. 30 m surviving link (approximate position in this frame).
// Other old alignments are illustrative low ruins, not a known functioning circuit.
const easternRemnant = [[12,512],[8.7,542]];
const ironAgeRuins = wallRoutes.filter(route => route.until === -586).map(route => ({
  ...route, name: route.name + ' · ruins', built: route.from,
  from: -586, until: -150, ruined: true, height: route.name === 'Broad Wall' ? 3.3 : 2.5,
  sections: route.name === 'Eastern slope'
    ? [[[29,437],[17,463],[12,512]],[[8.7,542],[5,575],[6,628]]]
    : route.sections,
}));
// Medieval city walls were dismantled in 1219 and breached again in 1239
// and 1244. Retain broken sections until the Ottoman rebuilding. Published
// scholarship describes limited Frankish repairs to the northern gate's
// barbican and the citadel in 1229–1244; model a clearly schematic partial
// north-gate repair from the reoccupation in 1241, not a renewed entire circuit.
const medievalRuins = wallRoutes.filter(route => route.until === 1219).map(route => ({
  ...route,name:route.name+' · ruins',built:route.from,from:1219,until:1537,ruined:true,height:2.5,
}));
const gateRuins = medievalRuins.find(route => route.name.startsWith('Damascus Gate'));
gateRuins.until=1241;
wallRoutes.push(...medievalRuins,
  {...gateRuins,from:1244,until:1537},
  {...gateRuins,name:'Damascus Gate · partial repair',from:1241,until:1244,repaired:true,height:4.5},
);
wallRoutes.push(...ironAgeRuins, {
  name:'Eastern slope · surviving masonry', built:-750, from:-586, until:2027,
  remnant:true, width:4.5, height:2.5, sections:[easternRemnant],
});

export function wallsAt(year) {
  return wallRoutes.filter(({ from, until }) => year >= from && year < until);
}
