import json,math
t=math.radians(10.9)
c,s=math.cos(t),math.sin(t)
a=[]
for n,h,b,r in json.load(open('area.tmp')):
 pts=[[round(x*c+y*s,1),round(y*c-x*s,1)] for x,y in r]
 x,y=zip(*pts)
 a.append((min(x),max(x),min(y),max(y),n,h,b,pts))
for j in [0,2]:
 counts=[sum(l[j]<v<l[j+1] and abs(l[2-j])< (400 if j==0 else 115) for l in a) for v in range(-750,751)]
 start=None
 for i,k in enumerate(counts):
  if k<=3 and start==None:start=i
  if k>3 and start!=None:
   if i-start>5:print(start-750,i-750,end=' / ')
   start=None
 print()
for row in a:
 if any(z in (row[4] or '') for z in ['Nathan Road','Bank Centre','Langham Place','Argyle Centre','Grand Plaza']):print(row[:7])
blocks=[]
for x,X,y,Y,n,h,b,pts in a:
 if not (-310<x<310 and -835<y<760):continue
 if X-x<2 or Y-y<2:continue
 blocks.append([round(max(5,(h or 29)-5)),pts[:-1]])
open('blocks.js','w').write('// Derived from Lands Department Building dataset, © HKSAR Government\nconst blocks='+json.dumps(blocks,separators=(',',':')))
print(len(blocks))
