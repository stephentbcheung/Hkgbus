import json,math,re,struct,sys,zlib
from pathlib import Path
from urllib.parse import urlencode,urlsplit
from urllib.request import Request,urlopen

INDEX='https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1671676915450_88604/FeatureServer/0/query'
def sheet(lon,lat):
    args=dict(f='json',outFields='SHEETNO,Format_glTF',returnGeometry='false',geometry=f'{lon},{lat}',geometryType='esriGeometryPoint',inSR=4326,spatialRel='esriSpatialRelIntersects',where='1=1')
    with urlopen(INDEX+'?'+urlencode(args),timeout=20) as reply:
        attr=json.load(reply)['features'][0]['attributes']
    url=attr['Format_glTF']
    if urlsplit(url).hostname!='download.map.gov.hk' or urlsplit(url).scheme!='https':
        raise ValueError('Unexpected download URL')
    return attr['SHEETNO'],url

def get_range(url,start,end):
    with urlopen(Request(url,headers={'Range':f'bytes={start}-{end}'}),timeout=25) as body:
        if body.status!=206:raise ValueError('Server did not honour byte range')
        data=body.read()
        if len(data)!=end-start+1:raise ValueError('Truncated archive range')
        return data

def catalogue(url):
    with urlopen(Request(url,method='HEAD'),timeout=20) as resp:
        length=int(resp.headers['Content-Length'])
    tail=max(0,length-65557)
    footer=get_range(url,tail,length-1)
    i=footer.rfind(b'PK\x05\x06')
    if i<0:raise ValueError('No archive directory')
    _,_,_,_,count,size,offset,_=struct.unpack_from('<4s4H2IH',footer,i)
    directory=get_range(url,offset,offset+size-1)
    groups={}
    i=0
    for _ in range(count):
        if directory[i:i+4]!=b'PK\x01\x02':raise ValueError('Bad ZIP directory')
        packed=struct.unpack_from('<I',directory,i+20)[0]
        n,e,c=struct.unpack_from('<HHH',directory,i+28)
        loc=struct.unpack_from('<I',directory,i+42)[0]
        name=directory[i+46:i+46+n].decode()
        if re.fullmatch(r'BUILDING/B\d{10}.*?/[^/]+',name) and packed:
            model=name.split('/')[1]
            groups.setdefault(model,[]).append((loc,packed,name))
        i+=46+n+e+c
    # Local file names and extra fields need not match the directory length.
    # Find each member's end using the next local record offset.
    offsets={}
    i=0
    for _ in range(count):
        n,e,c=struct.unpack_from('<HHH',directory,i+28)
        loc=struct.unpack_from('<I',directory,i+42)[0];offsets[loc]=offset
        i+=46+n+e+c
    order=sorted(offsets)
    for a,b in zip(order,order[1:]):offsets[a]=b
    return {k:[(a,offsets[a],name) for a,_,name in v] for k,v in groups.items()}

def around(lon,lat,east,north,limit,skip):
    sheet_id,url=sheet(lon,lat)
    groups=catalogue(url)
    choices=[]
    for model,files in groups.items():
        x,y=800000+int(model[1:6]),800000+int(model[6:11])
        distance=math.hypot(x-east,y-north)
        size=sum(b-a for a,b,_ in files)
        if distance<=160 and size<=35000000 and model not in skip:
            choices.append((distance,size,model))
    picked=sorted(choices)[:limit]
    print(sheet_id,[(round(d),s,m) for d,s,m in picked],flush=True)
    if not picked:
        raise ValueError('No nearby buildings found')
    return sheet_id,url,groups,[m for _,_,m in picked]

def read_model(url,files):
    start=min(a for a,_,_ in files)
    end=max(b for _,b,_ in files)
    blob=get_range(url,start,end-1)
    members={}
    for a,_,name in files:
        off=a-start
        header=struct.unpack_from('<4s5H3I2H',blob,off)
        sig,_,flags,method,_,_,crc,packed,size,name_len,extra=header
        if sig!=b'PK\x03\x04' or flags&8 or method not in (0,8):
            raise ValueError(f'Unsupported local record: {name}')
        begin=off+30+name_len+extra
        raw=blob[begin:begin+packed]
        decoded=zlib.decompress(raw,-15) if method==8 else raw
        if len(decoded)!=size or zlib.crc32(decoded)!=crc:
            raise ValueError(f'Corrupt source data: {name}')
        members[name]=decoded
    return members


if __name__=='__main__':
    from concurrent.futures import ThreadPoolExecutor
    from pyproj import Transformer
    from pack_ferry_models import pack_model

    lon,lat=map(float,sys.argv[1:3])
    output=Path(sys.argv[3])
    east,north=Transformer.from_crs(4326,2326,always_xy=True).transform(lon,lat)
    sheet_id,url,groups,picked=around(lon,lat,east,north,6,set(sys.argv[4:]))
    with ThreadPoolExecutor(max_workers=3) as pool:
        models=list(pool.map(lambda name:pack_model(name,read_model(url,groups[name])),picked))
    packed=json.dumps(models,separators=(',',':'))
    key = json.dumps(output.stem)
    output.write_text(f'// © HKSAR Government. Adapted from Open3Dhk sheet {sheet_id}.\n'
                      'window.routeBuildingPacks??={}\n'
                      f'window.routeBuildingPacks[{key}]={packed}\n', encoding='utf8')
    print(output.stat().st_size,'bytes')
