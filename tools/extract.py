import zipfile,json,math,collections
z=zipfile.ZipFile('buildings.zip')
data=[]
angles=collections.Counter()
for f in z.read(max(z.infolist(),key=lambda i:i.file_size)).split(b'\t\t{\r\n\t\t\t"type" : "Feature",')[1:]:
 if b'114.16' not in f and b'114.17' not in f:continue
 if b'22.31' not in f and b'22.32' not in f:continue
 o=json.loads(b'{'+f.split(b'\r\n\t\t}')[0]+b'}')
 p=o['properties']
 if o['geometry']['type']!='Polygon':continue
 ring=[((x-114.1694)*103000,(y-22.3193)*110740) for x,y in o['geometry']['coordinates'][0]]
 x,y=ring[0]
 if abs(x)>600 or abs(y)>950:continue
 for (a,b),(c,d) in zip(ring,ring[1:]):angles[round(math.degrees(math.atan2(d-b,c-a))%90,1)]+=round(math.hypot(d-b,c-a))
 data.append([p['BuildingNameEN'],p['TopHeight'],p['BaseHeight'],ring])
print(len(data),angles.most_common(8))
json.dump(data,open('area.tmp','w'))
