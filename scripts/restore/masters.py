# finished pictures -> masters (with light corrected where the room was photographed too dark)
import os, sys, numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
T='../work/Images and Videos/Restored/'
M={'boardroom':'markaz-boardroom','film-alif':'alif-front','film-lounge':'tigris-lounge','film-herbs2':'tigris-herbs','film-dining':'tigris-dining','film-treat2':'tigris-treatment','film-spa':'tigris-rest','town2':'markaz-above'}
def light(im,gain,gamma,wb=(1,1,1)):
    a=np.asarray(im,np.float32)/255; y0=a.max(2,keepdims=True); f=np.clip((.92-y0)/.35,0,1); a=a*(1+(np.array(wb,np.float32)-1)*f); y=a.max(2,keepdims=True); t=np.clip(y*gain,0,None); t=np.where(t>.8,.8+(1-.8)*(1-np.exp(-(t-.8)/(1-.8))),t); t=np.power(np.clip(t,0,1),gamma); return Image.fromarray((np.clip(a*t/np.maximum(y,1e-4),0,1)*255+.5).astype(np.uint8))
L={'studio-table':(1.1,.80,(.99,1,1.08)),'film-dining':(1.2,.74),'retail-ceiling':(1.08,.9),'retail-games':(1.1,.88),'boardroom':(1.0,1.0)}
def go(k):
    n=M.get(k,k); p=T+n+'.jpg'
    if k.startswith('film-') and k not in M: return
    if os.path.exists(p) and k not in sys.argv: return
    im=Image.open(f'out/{k}.png').convert('RGB')
    if k in L and L[k]!=(1.0,1.0): im=light(im,*L[k])
    im.save(p,quality=94,subsampling=0,optimize=True); print(n,im.size,flush=True)
names=[f[:-4] for f in os.listdir('out') if f.endswith('.png') and f!='town.png']
with ThreadPoolExecutor(4) as e: list(e.map(go,names))
