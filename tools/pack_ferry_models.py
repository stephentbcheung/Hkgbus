"""Pack a few official Open3Dhk glTF models for the Star Ferry sample."""
import base64
import io
import json
import math
import struct
import sys
import zlib
from pathlib import Path

import numpy as np
from PIL import Image

MODELS = (
    'B354191720501063A0', 'B354571717001063A0',
    'B355151718701063A0', 'B356061722201063A0',
)
ORIGIN_E, ORIGIN_N = 835497.9211011683, 820032.9344085092
ANGLE = math.radians(10.9)
C, S = math.cos(ANGLE), math.sin(ANGLE)
ROTATE = np.array([[C, 0, -S], [0, 1, 0], [S, 0, C]])


def read_members(path):
    """Read complete selected members, even if later ZIP data is unavailable."""
    with path.open('rb') as stream:
        while True:
            header = stream.read(30)
            if len(header) < 30 or header[:4] != b'PK\x03\x04':
                break
            _, version, flags, method, _, _, crc, compressed, size, n, extra = struct.unpack(
                '<4s5H3I2H', header)
            filename = stream.read(n).decode()
            stream.seek(extra, 1)
            if flags & 8:
                raise ValueError('ZIP member sizes must be present in local headers')
            if filename.split('/')[1:2] and filename.split('/')[1] in MODELS and size:
                raw = stream.read(compressed)
                if len(raw) < compressed:
                    break
                data = zlib.decompress(raw, -15) if method == 8 else raw
                if len(data) != size or zlib.crc32(data) != crc:
                    raise ValueError(filename)
                yield filename, data
            else:
                stream.seek(compressed, 1)


def enc(data):
    return base64.b64encode(data).decode('ascii')


def pack_model(model, members):
    prefix = f'BUILDING/{model}/'
    gltf = json.loads(members[prefix + model + '.gltf'])
    buffers = [members[prefix + b['uri']] for b in gltf['buffers']]
    types = {5123: '<u2', 5125: '<u4', 5126: '<f4', 5121: 'u1'}
    dims = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
    matrix = np.array(gltf['nodes'][0]['matrix']).reshape(4,4).T
    base = matrix[:3,3] - np.array([ORIGIN_E, 4.0, -ORIGIN_N])
    centre = base @ ROTATE.T
    rotation = ROTATE @ matrix[:3,:3]

    def unpack(index):
        a = gltf['accessors'][index]
        v = gltf['bufferViews'][a['bufferView']]
        dtype = np.dtype(types[a['componentType']])
        size = dims[a['type']]
        return np.ndarray((a['count'],size), dtype=dtype, buffer=buffers[v['buffer']],
                          offset=v.get('byteOffset',0)+a.get('byteOffset',0),
                          strides=(v.get('byteStride',size*dtype.itemsize),dtype.itemsize))

    images = []
    for entry in gltf.get('images', []):
        img = Image.open(io.BytesIO(members[prefix + entry['uri']]))
        img.thumbnail((512,512), Image.Resampling.LANCZOS)
        out = io.BytesIO()
        img.save(out,'WEBP',quality=78)
        images.append(enc(out.getvalue()))
    chunks,points = [],[]
    for mesh in gltf['meshes']:
        for primitive in mesh['primitives']:
            assert primitive.get('mode',4)==4
            attrs = primitive['attributes']
            pos = unpack(attrs['POSITION']) @ rotation.T
            points.append(pos[:,[0,2]])
            assert np.max(np.abs(pos))<327
            uv = unpack(attrs['TEXCOORD_0']).astype('<f4') if 'TEXCOORD_0' in attrs else None

            index = unpack(primitive['indices']).flatten()
            typecode = '<u2' if index.max()<65536 else '<u4'
            material = gltf['materials'][primitive['material']]
            tex = material.get('pbrMetallicRoughness', {}).get('baseColorTexture')
            chunks.append(dict(p=enc(np.round(pos*100).astype('<i2').tobytes()),
                               uv=enc(uv.tobytes()) if uv is not None else None,
                               i=enc(index.astype(typecode).tobytes()),wide=typecode=='<u4',
                               blend=material.get('alphaMode')=='BLEND',
                               t=gltf['textures'][tex['index']]['source'] if tex else None))
    plane=np.concatenate(points)+centre[[0,2]]
    lo,hi=plane.min(axis=0),plane.max(axis=0)
    return dict(id=model,center=centre.round(3).tolist(), bounds=[*lo.round(2),*hi.round(2)],
                textures=images,chunks=chunks)


def main():
    members = dict(read_members(Path(sys.argv[1])))
    items = [pack_model(model,members) for model in MODELS]
    output = Path(sys.argv[2])
    output.write_text('// © HKSAR Government. Adapted from Open3Dhk sheet 11-SW-4D.\n'
                      'const ferryModels='+json.dumps(items,separators=(',',':'))+'\n',encoding='utf8')
    print([(m['id'],m['bounds']) for m in items])
    print(output.stat().st_size)


if __name__ == '__main__':
    main()
