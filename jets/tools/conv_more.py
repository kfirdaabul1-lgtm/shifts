import sys,re,json,struct,math,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import ac
import numpy as np
from PIL import Image
M=os.environ['FG_DIR'].rstrip('/')+'/'  # folder holding the cloned source repos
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
            if not f:
                import glob
                top=os.path.join(M,acf.split('/')[0])
                hit=glob.glob(top+'/**/'+glob.escape(os.path.basename(tk)),recursive=True)
                if hit: f=hit[0]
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

DROP=r'gear|wheel|tire|tyre|strut|oleo|ladder|taxi|landing|cockpit|\bpit|pilot|seat|ejection|joystick|throttle|pedal|\bhud|flame|flamme|afterburn|reheat|chute|light|halo|feu|tank|missile|bomb|\baim|aim-?[0-9]|agm|gbu|mk-?8|fab-|\br-?[2367][0-9]|r73|r27|r77|shock|vapor|trail|contrail|shadow|ombre|smoke|fire|collision|convex|proxy|glow|disc|hook(?!.*door)|refuel|probe.?ext|pylon|rack|launcher|crew|helmet|canopy.*(inside|int\b)|inside|interior|switch|knob|needle|gauge|lever|button|screen|mfd'
MODELS={
 'f22':'fgm_F-22/Models/F-22.ac','f35':'fgm_F-35B/Models/F-35B.ac','yf23':'fgm_YF-23/Models/YF23-5-1h9.ac','f117':'fgm_F-117/Models/F-117.ac',
 'a10':'fgm_A-10/Models/A10-004-015l3.ac','su27':'su27/Models/Su-27.ac','su33':'su27/Models/Su-33.ac','su47':'fgm_Su-47/Models/Su-47.ac',
 'su57':'fgm_T-50/Models/T-50.ac','su25':'fgm_Su-25/Models/Su-25.ac','mig29':'mig29/Models/Mig-29.ac','mig21':'fgm_MiG-21bis/Models/MiG-21bis.ac',
 'mig15':'fgm_Mig-15/Models/MiG-15bis.ac','ef2000':'fgm_Eurofighter/Models/typhoon.ac','m2000':'m2000/Mirage-2000/Models/m2000-5.ac',
 'su35':'su27/Models/Su-27.ac','tornado':'fgm_Tornado/Models/TornadoGR4.ac','jaguar':'fgm_Jaguar/Models/jaguar.ac'}
EXTRA={'su27':{'tex':{'RussianKnights.png':'Liveries/USSRGv689IAP.png'}},'su35':{'tex':{'RussianKnights.png':'Liveries/RusAF871FR.png'}},'yf23':{'drop':DROP+r'|/UC-'},'f117':{'drop':DROP+r'|Component_1_|Group_9_1|Component_2_|Group_11_1'},'tornado':{'drop':DROP+r'|Cylinder|/Plane(\.01[0-3])?$|targetpod|trous|lampe'},'jaguar':{'drop':DROP+r'|roue|/axe|porte|lampe'},'m2000':{'drop':DROP+r'|(?:roue|axe|porte|lampe)[^/]*$|BIPLACE'},'mig15':{'drop':DROP+r'|/UC_'}}
def run(k):
    try: conv(k,MODELS[k],EXTRA.get(k,{}).get('drop',DROP),EXTRA.get(k,{}).get('tex',{}),size=EXTRA.get(k,{}).get('size',1024))
    except Exception as e:
        import traceback; print(k,'FAIL',repr(e)); traceback.print_exc(limit=2)
for k in (sys.argv[1:] or MODELS): run(k)
