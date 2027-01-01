"""Build the viewer's ODbL geometry snapshot from local OpenStreetMap XML extracts."""
import json
import math
import re
import sys
from pathlib import Path
from statistics import mean
from xml.etree import ElementTree as ET

# WGS84 projected onto the viewer's east/south axes, centered on the Dome of the Rock.
def project(lat, lon):
    return round(-56 + (lon - 35.23530) * 94670, 1), round(-33 - (lat - 31.778017) * 110900, 1)


def tags(element):
    return {tag.attrib['k']: tag.attrib['v'] for tag in element.findall('tag')}


def numeric(value):
    match = re.fullmatch(r'\s*(\d+(?:[.,]\d+)?)\s*(?:m)?\s*', value or '')
    return float(match.group(1).replace(',', '.')) if match else 0


def area(points):
    return abs(sum(x * nz - nx * z for (x, z), (nx, nz) in zip(points, points[1:] + points[:1]))) * 0.5


def distance_to_segment(p, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]
    norm = dx * dx + dz * dz
    fraction = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / norm)) if norm else 0
    return math.hypot(p[0] - a[0] - fraction * dx, p[1] - a[1] - fraction * dz)


def simplify(points, threshold):
    if len(points) <= 2:
        return points
    distances = [distance_to_segment(p, points[0], points[-1]) for p in points[1:-1]]
    farthest = max(distances)
    if farthest <= threshold:
        return [points[0], points[-1]]
    middle = distances.index(farthest) + 1
    return simplify(points[:middle + 1], threshold)[:-1] + simplify(points[middle:], threshold)


def flatten(points):
    return [value for point in points for value in point]


def ring(points, threshold):
    distinct = list(dict.fromkeys(points))
    if len(distinct) < 3:
        return []
    split = max(range(1, len(distinct)), key=lambda i: math.dist(distinct[0], distinct[i]))
    simple = simplify(distinct[:split + 1], threshold)[:-1] + simplify(distinct[split:] + [distinct[0]], threshold)[:-1]
    return simple if len(simple) >= 3 else distinct


def load(path):
    root = ET.parse(path).getroot()
    nodes = {
        int(n.attrib['id']): project(float(n.attrib['lat']), float(n.attrib['lon']))
        for n in root.findall('node')
    }
    ways = {}
    for way in root.findall('way'):
        refs = [int(n.attrib['ref']) for n in way.findall('nd')]
        if len(refs) > 1 and all(ref in nodes for ref in refs):
            ways[int(way.attrib['id'])] = (refs, [nodes[ref] for ref in refs], tags(way))
    trees = [
        nodes[int(n.attrib['id'])]
        for n in root.findall('node')
        if any(t.attrib == {'k': 'natural', 'v': 'tree'} for t in n.findall('tag'))
    ]
    return ways, trees


def merge_rings(ids, ways):
    segments = [ways[key][0][:] for key in ids]
    result = segments.pop(0)
    while segments:
        for i, segment in enumerate(segments):
            if result[-1] == segment[-1]:
                segment = segment[::-1]
            if result[-1] == segment[0]:
                result.extend(segment[1:])
                segments.pop(i)
                break
            if result[0] in (segment[0], segment[-1]):
                if result[0] == segment[0]:
                    segment = segment[::-1]
                result = segment[:-1] + result
                segments.pop(i)
                break
        else:
            raise ValueError('Disconnected enclosure')
    if result[0] != result[-1]:
        raise ValueError('Open enclosure')
    points = {ref: point for key in ids for ref, point in zip(*ways[key][:2])}
    return [points[ref] for ref in result]


PLAZA = 26492734
COMPOUND = [137726908, 1080613976, 391433907, 26554724]
OLD_CITY = [391433915, 1415365621, 511655207, 391433911, 1080613976, 391433907, 137726904, 391433919]
CUSTOM = {4709536, 45099263, 280309331, 817206833, 499210296, 291836692,
          45081545, 1022672085, 29268902, 616186088, 126864879, 288395731, 147608624}
CIVIC = {'church', 'chapel', 'mosque', 'synagogue', 'school', 'university', 'public', 'civic',
         'government', 'hospital', 'commercial', 'office', 'hotel', 'monastery', 'cathedral',
         'basilica', 'religious', 'college', 'kindergarten', 'library', 'retail', 'community_centre'}
STREETS = {'primary': 7.6, 'secondary': 6.5, 'tertiary': 5.8, 'residential': 4.2,
           'living_street': 3.5, 'service': 3.1, 'pedestrian': 2.9, 'footway': 1.45, 'steps': 1.55, 'path': 1.15}


def collect(ways, campus=False):
    buildings, streets, parks = [], [], []
    for key, (refs, points, feature) in ways.items():
        x, z = (mean(axis) for axis in zip(*points))
        if campus and not (755 < x < 1240 and -2030 < z < -1430):
            continue
        building = feature.get('building')
        closed = refs[0] == refs[-1]
        if building and building not in {'no', 'wall', 'roof', 'ruins'} and closed and key not in CUSTOM:
            typical = area(points[:-1])
            if typical < 7 or feature.get('location') == 'underground' or numeric(feature.get('min_height')) > 2:
                continue
            civic = building in CIVIC or feature.get('amenity') in {'school', 'place_of_worship', 'clinic', 'college', 'hospital'}
            levels = numeric(feature.get('building:levels'))
            height = numeric(feature.get('height')) or (levels * 3.25 if levels else 0)
            if not height:
                height = 3.8 + (key % 5) * 0.84 + min(typical / (83 if civic else 120), 8 if civic else 5.0)
                if campus:
                    height += 3.25
            shape = ring(points[:-1], 0.24)
            if len(shape) >= 3:
                pitched = feature.get('roof:shape') in {'gabled', 'hipped', 'pyramidal'} or key % 8 == 4
                buildings.append([key, round(min(height, 31), 1), int(civic) + 2 * pitched, flatten(shape)])
        road = feature.get('highway')
        if (road in STREETS and feature.get('tunnel') not in {'yes', 'building_passage'}
                and feature.get('indoor') != 'yes' and feature.get('bridge') != 'yes'
                and feature.get('area') != 'yes' and key not in {PLAZA, 44172764, 277508271}):
            kind = int(road in {'primary', 'secondary', 'tertiary', 'residential', 'service'})
            streets.append([STREETS[road], kind, flatten(simplify(points, 0.39))])
        if closed and (feature.get('landuse') in {'grass', 'cemetery', 'orchard'}
                       or feature.get('leisure') in {'garden', 'park'} or feature.get('natural') == 'wood') and key != 339321716:
            if 144 < area(points[:-1]) < 50000:
                parks.append(flatten(ring(points[:-1], 0.9)))
    return buildings, streets, parks


def write_list(handle, name, values, trailing=True):
    handle.write(f'export const {name} = [\n')
    for entry in values:
        handle.write('  ' + json.dumps(entry, separators=(',', ':')) + ',\n')
    handle.write('];\n\n' if trailing else '];\n')


def write_courts(city, output):
    # Keep the supplemental street survey independent of the campus extract.
    plazas = [158437683, 1544960780, 217547413, 1549494830, 1549204485,
              288016711, 290730185, 1545911834, 612045223]
    with Path(output).open('w') as handle:
        handle.write('// OpenStreetMap geometry © OpenStreetMap contributors, ODbL 1.0.\n'
                     '// Generated by scripts/import-modern-map.py --courts.\n\n')
        write_list(handle, 'courts', [[key, flatten(city[key][1][:-1])] for key in plazas])
        write_list(handle, 'retainingWalls', [flatten(city[key][1]) for key in [1547495755, 288016747]], trailing=False)


def main():
    if sys.argv[1] == '--courts':
        write_courts(load(sys.argv[2])[0], sys.argv[3])
        return
    city, trees = load(sys.argv[1])
    university, campus_trees = load(sys.argv[2])
    buildings, streets, parks = collect(city)
    more, paths, gardens = collect(university, campus=True)
    walls = [flatten(simplify(points, 0.77)) for key, (_, points, feature) in city.items()
             if feature.get('barrier') == 'city_wall' and key not in {*COMPOUND, 1080613975}]
    with Path(sys.argv[3]).open('w') as handle:
        handle.write('// OpenStreetMap geometry © OpenStreetMap contributors, ODbL 1.0.\n'
                     '// See README.md and scripts/import-modern-map.py for source and processing.\n\n')
        for name, values in [
            ('footprints', buildings + more), ('streets', streets + paths), ('parks', parks + gardens),
            ('cityWalls', walls), ('mappedTrees', trees + campus_trees),
        ]:
            write_list(handle, name, values)
        for name, points in [
            ('compoundOutline', merge_rings(COMPOUND, city)),
            ('oldCityOutline', simplify(merge_rings(OLD_CITY, city), 0.69)),
            ('shrineTerrace', city[137725307][1]),
            ('plazaOutline', city[PLAZA][1]),
            ('mughrabiPath', city[44172764][1] + city[277508271][1][1:]),
            ('wilsonFootprint', city[499210296][1]),
            ('cemeteryOutline', city[339321716][1]),
        ]:
            handle.write(f'export const {name} = {json.dumps(flatten(points), separators=(",", ":"))};\n')
    print(f'Saved {len(buildings) + len(more)} building footprints and {len(streets) + len(paths)} routes.')


if __name__ == '__main__':
    main()
