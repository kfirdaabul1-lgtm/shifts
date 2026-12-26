import sys,re,os
def parse(path):
    L=open(path,errors='replace').read().split('\n');i=1;mats=[]
    def obj():
        nonlocal i
        o={'name':'','tex':None,'v':[],'s':[],'kids':[],'loc':(0,0,0),'rot':None,'crease':45.0,'rep':(1,1),'off':(0,0),'type':L[i].split()[1]};i+=1
        while True:
            p=L[i].split();i+=1
            if not p: continue
            k=p[0]
            if k=='name': o['name']=L[i-1][5:].strip().strip('"')
            elif k=='texture' and len(p)>1:
                if not o['tex']: o['tex']=L[i-1].split(None,1)[1].split('"')[1] if '"' in L[i-1] else p[1]
            elif k=='texrep': o['rep']=(float(p[1]),float(p[2]))
            elif k=='texoff': o['off']=(float(p[1]),float(p[2]))
            elif k=='loc': o['loc']=tuple(map(float,p[1:4]))
            elif k=='rot': o['rot']=list(map(float,p[1:10]))
            elif k=='crease': o['crease']=float(p[1])
            elif k=='data':
                n=int(p[1]);c=0
                while c<n: c+=len(L[i])+1;i+=1
            elif k=='numvert':
                for _ in range(int(p[1])): o['v'].append(tuple(map(float,L[i].split()[:3])));i+=1
            elif k=='numsurf':
                for _ in range(int(p[1])):
                    fl=int(L[i].split()[1],16);i+=1;mat=0
                    if L[i].startswith('mat'): mat=int(L[i].split()[1]);i+=1
                    n=int(L[i].split()[1]);i+=1;r=[]
                    for _ in range(n):
                        q=L[i].split();i+=1;r.append((int(q[0]),float(q[1]),float(q[2])))
                    o['s'].append((fl,mat,r))
            elif k=='kids':
                for _ in range(int(p[1])):
                    while not L[i].startswith('OBJECT'): i+=1
                    o['kids'].append(obj())
                return o
    while i<len(L):
        if L[i].startswith('MATERIAL'): mats.append(L[i]);i+=1
        elif L[i].startswith('OBJECT'): return mats,obj()
        else: i+=1
def flat(o,off=(0,0,0),out=None,path=''):
    if out is None: out=[]
    off=tuple(a+b for a,b in zip(off,o['loc']))
    vs=o['v']
    if o['rot']:
        r=o['rot'];vs=[(x*r[0]+y*r[3]+z*r[6],x*r[1]+y*r[4]+z*r[7],x*r[2]+y*r[5]+z*r[8]) for x,y,z in vs]
    if o['s']: out.append(dict(o,v=[(x+off[0],y+off[1],z+off[2]) for x,y,z in vs],path=path+'/'+o['name']))
    for k in o['kids']: flat(k,off,out,path+'/'+o['name'])
    return out
