# Converts the FlightGear C-130 (github.com/Marsdolphin/C130, GPL v2) with a firefighting livery.
# usage: python3 c130.py <folder of the cloned repo>
import sys,os,re,json,struct,math
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageOps
here=os.path.dirname(os.path.abspath(__file__)); jets=os.path.join(here,'..','..','jets','tools')
sys.path.insert(0,jets); import ac
SRC=sys.argv[1].rstrip('/')+'/'; OUT=os.path.join(here,'..','models')+'/'
# ---- livery: white body, orange-red tail, wing tips and cheat line
base=Image.open(SRC+'Models/texture.png').convert('RGB')
lum=np.array(base.convert('L'),float); shade=np.clip(.55+.45*lum/125,.35,1.04)
col=np.ones((1024,1024,3))*[236,236,232]
def red(box,c=(214,52,30)): x0,y0,x1,y1=box; col[y0:y1,x0:x1]=c
red((375,600,795,762))                      # fins
for y0,y1 in [(362,480),(488,598)]: red((0,y0,118,y1)); red((690,y0,815,y1))  # wing tips
for y0 in [118,283]: red((0,y0,1024,y0+34)); red((0,y0+38,1024,y0+46),(245,150,30))
red((10,665,115,708)); red((325,665,430,708)); red((10,815,115,858)); red((325,815,430,858))  # tailplane tips
out=np.clip(col*shade[...,None],0,255).astype('uint8')
o=np.array(base); out[895:,765:]=o[895:,765:]                                   # wheels
dark=lum<45; out[dark]=o[dark]
im=Image.fromarray(out); d=ImageDraw.Draw(im)
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',44)
for x,y in [(470,45),(520,218)]: d.text((x,y),'FIRE 713',font=F,fill=(196,40,22))
for x in [505,650]: d.text((x-30,660),'713',font=F,fill=(255,255,255))
im.save(OUT+'c130.jpg',quality=88)
src=open(os.path.join(jets,'conv.py')).read()
fn=src[src.index('def conv('):src.index("GEAR=r'gear")]
fn=fn.replace("meta['scale']=float(scale)","meta['ctr']=[float(x) for x in ctr];meta['scale']=float(scale)")
exec(fn)
def load_tex(key,drop):
    conv(key,'Models/c130.ac',drop,{'texture.png':'texture.png'},size=64)
    p=OUT+key+'.bin'; b=open(p,'rb').read(); n=struct.unpack('<I',b[:4])[0]; m=json.loads(b[4:4+n])
    for part in m['parts']:
        if part['tex']:
            if part['tex']!='c130.jpg': os.remove(OUT+part['tex']); part['tex']='c130.jpg'
    h=json.dumps(m).encode(); h+=b' '*(-len(h)%4)
    open(p,'wb').write(struct.pack('<I',len(h))+h+b[4+n:])
M=SRC; base_dir=OUT
GEAR=r'/(roue|temp|porteroue|porteA)'
load_tex('c130',GEAR+r'|/(trous|caches|baie)')
conv_keep=r'^(?!.*/(roue|temp)).*'
load_tex('c130g',conv_keep)
