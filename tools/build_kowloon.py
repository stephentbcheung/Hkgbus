"""Compile TD CENTERLINE.gml and LandsD Building GeoJSON ZIP for the game."""
import argparse
from collections import defaultdict
import io
import json
import math
import re
from pathlib import Path
import zipfile

from pyproj import Transformer

TILE = 256
ANGLE = math.radians(10.9)
COS, SIN = math.cos(ANGLE), math.sin(ANGLE)
TO_WGS84 = Transformer.from_crs(2326, 4326, always_xy=True)
TO_GRID = Transformer.from_crs(4326, 2326, always_xy=True)
MEMBER = b'<core:cityObjectMember>'
POSITIONS = re.compile(rb'<gml:posList[^>]*>([^<]+)</gml:posList>')
LEVEL = re.compile(rb'name="ELEVATION">\s*<gen:value>([^<]+)')
STREET = re.compile(rb'name="STREET_ENAME">\s*<gen:value>([^<]+)')


def local(lon, lat):
    east, north = (lon - 114.1694) * 103000, (lat - 22.3193) * 110740
    return round(east * COS + north * SIN, 1), round(north * COS - east * SIN, 1)


def tile(x, y):
    return f'{math.floor(x / TILE)},{math.floor(y / TILE)}'


def intersects(points, bounds):
    x, y = zip(*points)
    left, bottom, right, top = bounds
    return max(x) >= left and min(x) <= right and max(y) >= bottom and min(y) <= top


def road_records(source, bounds):
    left, bottom, right, top = bounds
    corners = []
    for x in (left, right):
        for y in (bottom, top):
            corners.append(TO_GRID.transform(
                114.1694 + (x * COS - y * SIN) / 103000,
                22.3193 + (x * SIN + y * COS) / 110740))
    gx, gy = zip(*corners)
    grid_bounds = (min(gx) - 20, min(gy) - 20, max(gx) + 20, max(gy) + 20)
    with source.open('rb') as stream:
        record = None
        for line in stream:
            if MEMBER in line:
                record = []
            if record is None:
                continue
            record.append(line)
            if b'</core:cityObjectMember>' not in line:
                continue
            member, record = b''.join(record), None
            level = LEVEL.search(member)
            if level is None or level[1] != b'0':
                continue
            match = STREET.search(member)
            name = match[1].decode().strip() if match else ''
            width = 13 if name in ('NATHAN ROAD', 'SALISBURY ROAD') else 7
            for match in POSITIONS.finditer(member):
                coordinates = list(map(float, match[1].split()))
                points = list(zip(coordinates[::2], coordinates[1::2]))
                if len(points) < 2 or not intersects(points, grid_bounds):
                    continue
                points = [local(*TO_WGS84.transform(*point)) for point in points]
                for a, b in zip(points, points[1:]):
                    if a == b or not intersects((a, b), bounds):
                        continue
                    sections = max(1, math.ceil(math.dist(a, b) / 80))
                    for i in range(sections):
                        def sample(t):
                            return [round(x + (y - x) * t, 1) for x, y in zip(a, b)]
                        start, end = sample(i / sections), sample((i + 1) / sections)
                        yield tile((start[0]+end[0])/2, (start[1]+end[1])/2), [*start, *end, width]


def building_records(source, bounds):
    with zipfile.ZipFile(source) as archive:
        matches = [n for n in archive.namelist() if Path(n).name.lower() == 'building.geojson']
        name = matches[0] if matches else max(archive.infolist(), key=lambda e: e.file_size)
        with io.TextIOWrapper(archive.open(name), encoding='utf-8-sig') as stream:
            features = json.load(stream)['features']
    for feature in features:
        geometry = feature['geometry']
        if not geometry:
            continue
        polygons = geometry['coordinates']
        if geometry['type'] == 'Polygon':
            polygons = [polygons]
        elif geometry['type'] != 'MultiPolygon':
            continue
        props = feature['properties']
        top = props.get('TopHeight')
        bottom = props.get('BaseHeight') or 0
        height = round(max(4, top - bottom)) if top is not None else 12
        for polygon in polygons:
            if not polygon:
                continue
            ring = [local(*point[:2]) for point in polygon[0][:-1]]
            if len(set(ring)) < 3 or not intersects(ring, bounds):
                continue
            x, y = zip(*ring)
            yield tile((min(x)+max(x))/2, (min(y)+max(y))/2), [height, ring]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('roads', type=Path)
    parser.add_argument('buildings', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--bounds', type=float, nargs=4, default=(-790, -2750, 340, 560),
                        metavar=('WEST', 'SOUTH', 'EAST', 'NORTH'))
    args = parser.parse_args()
    west, south, east, north = args.bounds
    if west >= east or south >= north:
        parser.error('bounds must be west south east north in local metres')
    tiles = defaultdict(lambda: [[], []])
    for key, row in road_records(args.roads, args.bounds):
        tiles[key][0].append(row)
    for key, row in building_records(args.buildings, args.bounds):
        tiles[key][1].append(row)
    roads = sum(len(t[0]) for t in tiles.values())
    buildings = sum(len(t[1]) for t in tiles.values())
    if not roads or not buildings:
        parser.error('no surface roads or buildings found in these bounds')
    payload = dict(size=TILE, bounds=args.bounds, tiles=dict(sorted(tiles.items())))
    body = json.dumps(payload, separators=(',', ':'))
    args.output.write_text(
        '// Generated from Transport Department and Lands Department open data.\n'
        '// © HKSAR Government. See README.md for sources.\n'
        f'const surveyData={body}\n', encoding='utf-8')
    print(f'{len(tiles)} tiles, {roads} road segments, {buildings} building outlines')


if __name__ == '__main__':
    main()
