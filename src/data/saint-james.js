// Named OSM way 265410575, Saint James Cathedral (© OpenStreetMap contributors, ODbL).
// The architectural dimensions come from UNESCO WHC-07/31.COM/INF.7A.1,
// Annex 2; the georeferenced polygon provides the present-day envelope.
export const saintJames = {
  anchor: [-644.5,353.5],
  heading: -.043,
  outline: [[-662.4,340.2],[-662.8,350.9],[-663.1,357.6],[-663.5,366.2],[-655.5,366.6],
    [-626.8,367.8],[-626.5,361.8],[-626.3,355.2],[-625.8,345.3],[-625.6,342.5],
    [-644.2,341.7],[-644,339.2],[-650.5,338.9],[-650.5,340.7]],
  westPorch: [7,18],
  southHall: [25,7],
  naveWidths: [3.8,6.6,2.7],
};

// OSM footways 722675052, 722675059 (building_passage), 722675049 and
// main entrance node 6778990472. Coordinates in Jerusalem project metres.
// The adjacent monastery is real; its passage must not be a solid wall.
export const saintJamesApproach = {
  host: 290678899,
  route: [[-683.4,343.8],[-677.9,344.2],[-670.9,344.7],[-670.8,351],[-668.4,351.2],[-665.5,351],[-662.8,350.9]],
  portals: [[-677.9,344.2],[-668.4,351.2]],
  courtyard: [[-668.7,341.0],[-666.0,340.9],[-662.6,340.5],[-663.1,357.5],[-668.3,357.3]],
  width: 2.1, spring: 1.9, rise: 1.05,
};
