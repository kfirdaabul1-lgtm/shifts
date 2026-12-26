import sys,re,json,struct,math,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import ac
import numpy as np
from PIL import Image
M=sys.argv[1].rstrip('/')+'/'  # folder holding the cloned FlightGear repos
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','models')+'/'; os.makedirs(OUT,exist_ok=True)
def conv(key,acf,drop,texmap,size=2048,extra=()):
    mats,root=ac.parse(M+acf); base=os.path.dirname(M+acf)
    col=[]
    for m in mats:
        r=re.search(r'rgb ([\d.]+) ([\d.]+) ([\d.]+).*trans ([\d.]+)',m); col.append(tuple(map(float,r.groups())) if r else (.6,.6,.6,0))
    parts={}
    objs=ac.flat(root)
    for ef,off,etex in extra:
        em,er=ac.parse(M+ef)
        for o in ac.flat(er,off):
            o['path']='extra/'+o['path'];o['extramats']=em;o['tex']=etex;objs.append(o)
    for o in objs:
        if re.search(drop,o['path'],re.I): continue
        tex=o['tex']; glass=bool(re.search(r'glass|canopy_0|windshield_0|outer',o['name'],re.I) and not re.search('frame',o['name'],re.I))
        if glass and re.search('inside',o['name'],re.I): continue
        v=np.array(o['v'],float)
        if not len(v) or np.abs(v).max()>40: continue
        v=np.stack([v[:,2],v[:,1],-v[:,0]],1)          # game: z forward, y up
        faces=[]
        for fl,mat,refs in o['s']:
            if fl&0xf or len(refs)<3: continue
            n=np.zeros(3);P=v[[r[0] for r in refs]]
            for i in range(len(P)):
                a,b=P[i],P[(i+1)%len(P)]; n+=np.cross(a,b)
            L=np.linalg.norm(n)
            if L<1e-9: continue
            faces.append((fl,mat,refs,n/L))
        adj={}
        for f in faces:
            for r in f[2]: adj.setdefault(r[0],[]).append(f[3])
        cc=math.cos(math.radians(o['crease']))
        for fl,mat,refs,n in faces:
            tk=texmap.get(tex,tex) if not glass else None
            c=(col[mat][:3] if 'extramats' not in o else (.22,.22,.23)) if not tk else (1,1,1)
            if glass: k=('glass',None,(0,0,0))
            else: k=('tex' if tk else 'col',tk,tuple(round(x,2) for x in c))
            p=parts.setdefault(k,({},[],[]))     # map, verts, idx
            ids=[]
            for vi,u,w in refs:
                if fl&0x10:
                    s=sum((m for m in adj[vi] if m.dot(n)>cc),np.zeros(3)); L=np.linalg.norm(s); vn=s/L if L>1e-9 else n
                else: vn=n
                uu=u*o['rep'][0]+o['off'][0]; vv=w*o['rep'][1]+o['off'][1]
                key_=(tuple(np.round(v[vi],3)),tuple(np.round(vn*127).astype(int)),(round(uu,4),round(vv,4)) if tk else (0,0))
                if key_ not in p[0]: p[0][key_]=len(p[1]); p[1].append(key_)
                ids.append(p[0][key_])
            for i in range(1,len(ids)-1): p[2].extend([ids[0],ids[i],ids[i+1]])
    meta={'parts':[]};blob=bytearray();texs={}
    allv=np.array([x[0] for p in parts.values() for x in p[1]])
    ctr=(allv.max(0)+allv.min(0))/2; scale=np.abs(allv-ctr).max()/32000
    meta['scale']=float(scale);meta['ext']=[float(x) for x in (allv.max(0)-allv.min(0))/2]
    def add(a):
        while len(blob)%4: blob.append(0)
        o=len(blob);blob.extend(a.tobytes());return o
    tris=0
    for (kind,tk,c),(_,verts,idx) in parts.items():
        if not idx: continue
        tn=None
        if tk:
            f=None
            for cand in [os.path.join(base,tk),os.path.join(base,'..',tk)]:
                if os.path.exists(cand): f=cand
            if f:
                if tk not in texs:
                    im=Image.open(f); alpha=im.mode in('RGBA','LA','P') and im.convert('RGBA').getextrema()[3][0]<250
                    name=f"{key}_{len(texs)}"+('.png' if alpha else '.jpg')
                    im=im.convert('RGBA' if alpha else 'RGB'); s=size if len(texs)<1 or size<1024 else size
                    w,h=(min(s,im.width),min(s,im.height)); w=2**round(math.log2(w));h=2**round(math.log2(h))
                    im=im.resize((w,h),Image.LANCZOS)
                    if alpha: im.quantize(256,method=Image.FASTOCTREE).save(OUT+name)
                    else: im.save(OUT+name,quality=84)
                    texs[tk]=name
                tn=texs[tk]
            else: print(' missing tex',tk)
        P=np.round((np.array([x[0] for x in verts])-ctr)/scale).astype('<i2')
        N=np.array([x[1] for x in verts],'i1'); U=np.array([x[2] for x in verts],'<f4')
        I=np.array(idx,'<u4' if len(verts)>65535 else '<u2'); tris+=len(idx)//3
        meta['parts'].append({'kind':kind,'tex':tn,'col':list(c),'n':len(verts),'i':len(idx),'big':len(verts)>65535,'P':add(P),'N':add(N),'U':add(U) if tn else -1,'I':add(I)})
    h=json.dumps(meta).encode(); h+=b' '*(-len(h)%4)
    open(OUT+key+'.bin','wb').write(struct.pack('<I',len(h))+h+bytes(blob))
    print(key,'tris',tris,'bytes',len(blob),texs,'ext',meta['ext'])
GEAR=r'gear|wheel|tire|strut|oleo|linkage|ladder|taxi|landing'
conv('f16','f16/Models/f16.ac',GEAR+r'|ExternalFlame|InternalFlame|Chute|RNLAF|FanRHighSpeed|FanSpinning|GearDoor|canopy.*inside|CanopyBackOutside|CanopyForwardOutside',{'Effects/glass/canopy2.png':None},extra=[('f16/Models/nozzle-GE.ac',(-7.838, 1.257, 1.476),None)])
F15=r'f15d-canopy|Mirror|Fasteners|CanopyWire|Light|Compass|mk84|tank-|su59|adu552|CFT|Holes|convexhull|HighSpeed|Inside|aircraft-ladder|Nose door'
D='fg-aircraft/aircraft/F-15/Models/'
for key,liv in [('f15','livery.IAF 235-69 SQ HAMMERS.jpg'),('f15e','livery.AF78-538 Aggressor Desert.jpg')]:
    conv(key,D+'f15c.ac',GEAR+'|'+F15,{'Liveries/livery.AF80-0007.jpg':'Liveries/'+liv,'canopy-lights.rgb':None,'grey-blue-flood.rgb':None,'f-15-standby-compass.rgb':None})
conv('f14','fg-aircraft/aircraft/f-14b/Models/f-14b.ac',GEAR+r'|f14-fx|external-lights|CanvasSeal.00|exttank|mk-83|lights|grip|pilot-handle/pilot|Compass|WheelBrake|Brace|Downlock|Tube\.|LandingLight|Shock|Inside|HiCompass|LoCompass|convexhull|CatBar|Ladder',
  {'Liveries/side1.nasa.png':'Liveries/VF-102side1.png','Liveries/side2.nasa.png':'Liveries/VF-102side2.png','Liveries/topbottom1.nasa.png':'Liveries/VF-102topbottom1.png','Liveries/topbottom2.nasa.png':'Liveries/VF-102topbottom2.png','tranbg.png':None,'fx.png':None,'f-14b-all-atlas-trans-0.png':None})
conv('viggen','flightgear-saab-ja-37-viggen/Aircraft/JA37/Models/ja37.ac',r'gear(?!FrontDoorsClosed)|landingLight|spotlight|light(?!ning)|inside|innerWall|dashPanel|blackObstructors|reverser|gunpod|dropTank',{'canopy.png':None})
