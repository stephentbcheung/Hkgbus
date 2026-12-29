"""Build a small opt-in scene from the official Open3Dhk Star Ferry sheet."""
import io
import json
from pathlib import Path
import struct
import sys
import zlib

import numpy as np
from PIL import Image

from pack_ferry_models import ORIGIN_E, ORIGIN_N, ROTATE, enc, pack_model

BUILDINGS = (
    'B354261731201063A0', 'B354381739802063A0', 'B354441736701063A0',
    'B354501735102063A0', 'B354561730702063A0', 'B354641717801063A0',
    'B355001717101063A0', 'B355381731601063A0', 'B355381731702063A0',
    'B355541732701063A0', 'B356011726701063A0',
)
TERRAIN = 'T35250168000106E12'
# x and z in gameplay metres. Only refine the pier and departure bend.
BOUNDS = (-675, 2605, -280, 2810)


def members(path, ids):
    with path.open('rb') as stream:
        while True:
            header=stream.read(30)
            if len(header)!=30 or header[:4]!=b'PK\x03\x04':
                break
            _,_,flags,method,_,_,crc,compressed,size,n,extra=struct.unpack('<4s5H3I2H',header)
            name=stream.read(n).decode()
            stream.seek(extra,1)
            if flags&8:
                raise ValueError('Expected ZIP sizes in local headers')
            if name.split('/')[1:2] and name.split('/')[1] in ids and size:
                raw=stream.read(compressed)
                if len(raw)!=compressed:
                    break
                data=zlib.decompress(raw,-15) if method==8 else raw
                if len(data)!=size or zlib.crc32(data)!=crc:
                    raise ValueError(name)
                yield name,data
            else:
                stream.seek(compressed,1)


def clip(poly, axis, limit, sign):
    out=[]
    prev=poly[-1]
    prev_delta=(prev[axis]-limit)*sign
    for point in poly:
        delta=(point[axis]-limit)*sign
        if (delta>=0)!=(prev_delta>=0):
            out.append(prev+(point-prev)*(prev_delta/(prev_delta-delta)))
        if delta>=0:
            out.append(point)
        prev,prev_delta=point,delta
    return out


def terrain_model(source):
    prefix=f'TERRAIN(TB)/{TERRAIN}/'
    data=dict(members(source,{TERRAIN}))
    gltf=json.loads(data[prefix+TERRAIN+'.gltf'])
    model=np.array(gltf['nodes'][0]['matrix']).reshape(4,4).T
    centre=(model[:3,3]-[ORIGIN_E,4,-ORIGIN_N]) @ ROTATE.T
    raw=data[prefix+gltf['buffers'][0]['uri']]
    primitive=gltf['meshes'][0]['primitives'][0]

    def accessor(index, dtype, size):
        a=gltf['accessors'][index]
        view=gltf['bufferViews'][a['bufferView']]
        offset=view.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(raw,dtype,count=a['count']*size,offset=offset).reshape(-1,size)

    pos=accessor(primitive['attributes']['POSITION'],'<f4',3)
    world=pos@(ROTATE @ model[:3,:3]).T+centre
    uv=accessor(primitive['attributes']['TEXCOORD_0'],'<f4',2)
    triangles=accessor(primitive['indices'],'<u2',1).reshape(-1,3)
    vertices=np.column_stack((world[:,0],world[:,2],uv))
    result=[]
    lx,lz,hx,hz=BOUNDS
    for tri in triangles:
        poly=list(vertices[tri])
        for axis,limit,sign in ((0,lx,1),(0,hx,-1),(1,lz,1),(1,hz,-1)):
            poly=clip(poly,axis,limit,sign)
            if not poly:
                break
        for i in range(1,len(poly)-1):
            result.extend((poly[0],poly[i],poly[i+1]))
    arr=np.array(result)
    texture=Image.open(io.BytesIO(data[prefix+gltf['images'][0]['uri']])).convert('RGB')
    size=np.array(texture.size)
    low=np.maximum(0,np.floor(arr[:,2:].min(axis=0)*size).astype(int)-2)
    high=np.minimum(size,np.ceil(arr[:,2:].max(axis=0)*size).astype(int)+2)
    crop=texture.crop((*low,*high))
    crop.thumbnail((2600,1850),Image.Resampling.LANCZOS)
    packed=io.BytesIO()
    crop.save(packed,'WEBP',quality=86)
    texcoords=((arr[:,2:]*size-low)/(high-low)).astype('<f4')
    origin=np.array([(lx+hx)/2,.074,(lz+hz)/2])
    # Use the original appearance on a level surface. Keep the bus physics and stop heights.
    xyz=np.column_stack((arr[:,0]-origin[0],np.zeros(len(arr)),arr[:,1]-origin[2]))
    assert np.abs(xyz).max()<327
    wide=len(xyz)>65535
    return dict(id=TERRAIN,terrain=True,center=origin.tolist(),bounds=BOUNDS,
                textures=[enc(packed.getvalue())],chunks=[
                    dict(p=enc(np.round(xyz*100).astype('<i2').tobytes()),
                         uv=enc(texcoords.tobytes()),
                         i=enc(np.arange(len(xyz),dtype='<u4' if wide else '<u2').tobytes()),
                         wide=wide,t=0)])


def main():
    source,terrain,output=map(Path,sys.argv[1:4])
    data=dict(members(source,BUILDINGS))
    models=[pack_model(name,data) for name in BUILDINGS]
    models.append(terrain_model(terrain))
    output.write_text('// © HKSAR Government. Adapted from Open3Dhk sheet 11-SW-4D.\n'
                      'const ferryDetailModels='+json.dumps(models,separators=(',',':'))+'\n',encoding='utf8')
    print(len(models), 'additional models', output.stat().st_size, 'bytes')


if __name__=='__main__':
    main()
