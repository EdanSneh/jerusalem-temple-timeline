"""Make disjoint modern paving polygons from the viewer's projected OSM extracts."""
from collections import defaultdict
import json
import math
from pathlib import Path

from shapely import (
    LineString, MultiLineString, Polygon, box, line_merge, make_valid, union_all,
)
from shapely.ops import substring

GRID = 0.01  # metres, shared by all polygon operations and the exported vertices
WIDTHS = {
    'primary': 7.6, 'secondary': 6.7, 'tertiary': 6.2, 'residential': 4.2,
    'living_street': 3.5, 'service': 3.1, 'pedestrian': 2.9,
    'footway': 1.45, 'steps': 1.55, 'path': 1.2, 'track': 2.8, 'cycleway': 1.8,
}
VEHICLE = {'primary', 'secondary', 'tertiary', 'residential', 'service', 'living_street'}
STONE = {'sett', 'cobblestone', 'unhewn_cobblestone', 'paving_stones', 'stone'}
EARTH = {'compacted', 'dirt', 'earth', 'fine_gravel', 'gravel', 'ground', 'sand', 'unpaved'}
COURTS = [158437683, 1544960780, 217547413, 1549494830, 1549204485,
          288016711, 290730185, 1545911834, 612045223]
ELIA = [106154657, 1566595250, 1583756127, 1583756128]
JERICHO = [237338382, 1566595233, 1566595234, 1566595235]
WIDTH_OVERRIDES = dict.fromkeys(ELIA, 5.4) | dict.fromkeys(JERICHO, 5.8) | {
    265414845: 5.2, 615432489: 2.5, 615432492: 2.4, 1424857759: 2.7,
    1482457502: 2.2, 1545238188: 1.95, 1545441123: 1.9,
}
# Only crossed carriageways with explicitly mapped stripes or the 2011 panorama.
ZEBRAS = {615432483, 615432485, 1424857760, 1545238186}
CURBED_SIDEWALKS = box(-690, -520, -553, -412).union(box(-250, 295, -95, 370))


def union(parts):
    return union_all(parts, grid_size=GRID)


def polygon(points):
    return make_valid(Polygon(points))


def polygons(shape):
    if shape.is_empty:
        return
    if shape.geom_type == 'Polygon':
        yield shape
    elif hasattr(shape, 'geoms'):
        for part in shape.geoms:
            yield from polygons(part)


def ribbon(line, width):
    return line.buffer(width / 2, quad_segs=4, cap_style='round', join_style='round')


def roundabout(ways, ids):
    ring = line_merge(MultiLineString([ways[key][1] for key in ids]))
    if not ring.is_ring:
        raise ValueError(f'Disconnected roundabout {ids}')
    return ring


def smooth_ring(ring):
    points = list(ring.coords)[:-1]
    for _ in range(2):
        next_points = []
        for a, b in zip(points, points[1:] + points[:1]):
            for t in (0.25, 0.75):
                next_points.append(tuple(u + (v - u) * t for u, v in zip(a, b)))
        points = next_points
    return Polygon(points)


def zebra(line):
    # Stripe lengths follow traffic; the mapped crossing itself runs across it.
    for index in range(math.floor(line.length / 0.82)):
        p = line.interpolate((index + 0.5) * 0.82)
        q = line.interpolate((index + 0.6) * 0.82)
        dx, dz = q.x - p.x, q.y - p.y
        scale = 1.34 / math.hypot(dx, dz)
        ox, oz = -dz * scale, dx * scale
        stripe = LineString(((p.x - ox, p.y - oz), (p.x + ox, p.y + oz)))
        yield stripe.buffer(0.205, cap_style='flat')


def gate_floor(x, z, angle, depth, width, back_offset):
    def at(u, v):
        return (x + u * math.cos(angle) + v * math.sin(angle),
                z - u * math.sin(angle) + v * math.cos(angle))
    r = width / 2
    back = -depth + back_offset
    return polygon([at(-r, 0.3), at(r, 0.3), at(r, back), at(-r, back)])


def write_road_surfaces(city, university, output, *, compound, old_city, numeric, write_list):
    shared = Path(__file__).resolve().parents[1] / 'src/data/paving-boundaries.js'
    boundaries = json.loads(shared.read_text().strip().removeprefix('export default ').removesuffix(';'))
    inside_walls = polygon(old_city)
    masks = union([polygon(compound), polygon(city[26492734][1]),
                   polygon(city[499210296][1]), polygon(boundaries['upperPrayerCourt'])])
    groups = defaultdict(list)
    elia = Polygon(roundabout(city, ELIA).coords)
    jericho = smooth_ring(roundabout(city, JERICHO))
    for key, (_, points, tags) in (city | university).items():
        campus = key not in city
        highway = tags.get('highway', '').removesuffix('_link')
        width = WIDTHS.get(highway)
        if not width or tags.get('indoor') == 'yes':
            continue
        if (tags.get('tunnel', 'no') != 'no' or tags.get('bridge', 'no') != 'no'
                or tags.get('location') == 'underground' or tags.get('layer', '').startswith('-')):
            continue
        if key in {*COURTS, *ELIA, *JERICHO, 26492734, 44172764, 277508271} or tags.get('area') == 'yes':
            continue
        line = LineString(points)
        if line.length < 0.05:
            continue
        center = line.interpolate(0.5, normalized=True)
        if campus and not (755 < center.x < 1240 and -2030 < center.y < -1430):
            continue
        if key in ZEBRAS:
            groups['paint'].extend(zebra(line))
        if tags.get('footway') == 'crossing':
            continue
        lanes = numeric(tags.get('lanes'))
        if highway in VEHICLE and lanes:
            width = lanes * (3.4 if highway in {'primary', 'secondary'} else 3.15) + 0.3
        elif highway in VEHICLE and tags.get('oneway') in {'yes', '-1'}:
            width = min(width, 4.2)
        width = WIDTH_OVERRIDES.get(key, numeric(tags.get('width')) or width)

        surface = tags.get('surface')
        if surface in EARTH:
            kind = 'earth'
        elif tags.get('footway') == 'sidewalk' and CURBED_SIDEWALKS.intersects(line):
            kind = 'sidewalk'
        elif surface in STONE or (highway in VEHICLE and not surface and inside_walls.covers(center)):
            kind = 'setts' if surface in {'sett', 'cobblestone', 'unhewn_cobblestone'} or highway in VEHICLE else 'stone'
        elif highway in VEHICLE or surface == 'asphalt':
            kind = 'asphalt'
        else:
            kind = 'stone'
        groups[kind].append(ribbon(line, width))
        if key == 784158529:
            # Thin lane divider on the mapped two-lane approach, clear of the merge.
            for start in range(4, int(line.length - 13), 7):
                dash = substring(line, start, start + 2.45)
                groups['paint'].append(dash.buffer(0.055, cap_style='flat'))

    for key in COURTS:
        groups['setts' if key in {158437683, 1544960780} else 'court'].append(polygon(city[key][1]))
    for name, (x, z, angle, _, depth, _, width) in boundaries['gates'].items():
        kind = 'asphalt' if name in {'dung-gate', 'new-gate'} else 'setts' if name == 'jaffa-gate' else 'court'
        groups[kind].append(gate_floor(x, z, angle, depth, width, 1 if name == 'jaffa-gate' else 0))

    groups['island'].extend([
        polygon(city[615432475][1]),
        jericho.buffer(-2.45, quad_segs=6),
    ])
    # The narrow apron follows the outside of the mapped curves. Joined roads
    # cut openings through it below, so a curb never crosses an approach lane.
    for ring, width, walk in [(elia, 5.4, 1.85), (jericho, 5.8, 1.55)]:
        groups['asphalt'].append(ring.buffer(width / 2, quad_segs=6))
        apron = ring.buffer(width / 2 + walk, quad_segs=6)
        groups['sidewalk'].append(apron.difference(ring, grid_size=GRID))
    asphalt = union(groups['asphalt'])

    occupied = masks
    surfaces = []
    for name in ['island', 'paint', 'asphalt', 'court', 'setts', 'sidewalk', 'stone', 'earth']:
        shape = union(groups[name])
        if name == 'paint':
            shape = shape.intersection(asphalt, grid_size=GRID)
        visible = shape.difference(occupied, grid_size=GRID)
        occupied = union([occupied, visible])
        for part in polygons(visible):
            if part.area < 0.003:
                continue
            # Full outer and inner rings allow Three to preserve holes through
            # roundabouts, forked junctions, and cut-outs in paving.
            rings = [part.exterior, *part.interiors]
            flat = [[round(value, 2) for point in list(ring.coords)[:-1] for value in point] for ring in rings]
            surfaces.append([name, flat])

    with Path(output).open('w') as handle:
        handle.write('// OpenStreetMap geometry © OpenStreetMap contributors, ODbL 1.0.\n'
                     '// Generated by scripts/import-modern-map.py --roads. See OLD-CITY.md.\n\n')
        write_list(handle, 'roadSurfaces', surfaces, trailing=False)
    print(f'Saved {len(surfaces)} non-overlapping paving polygons.')
