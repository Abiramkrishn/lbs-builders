import cv2, numpy as np, sys
from film import rd,avg,flat,ground,X0,Y0,X1,Y1
a=np.load('alpha.npy'); W=float(np.load('W.npy')[0])
L=flat(avg('wall'))[0]; L2=flat(avg('wall2'))[0]
aw=np.mean([ (r-ground(r)).mean(2)/np.maximum(W-ground(r).mean(2),1) for r in (L,)],0)
sure=cv2.dilate(((cv2.GaussianBlur(aw,(0,0),1)>.10)&(a>.12)).astype(np.uint8),np.ones((5,5)))
a=np.where(sure>0,a,0)[...,None]
soft=cv2.GaussianBlur(a[...,0],(0,0),.5)[...,None]; ax=cv2.Laplacian(a[...,0].astype(np.float32),cv2.CV_32F,ksize=3)
def tune(r):
    # the strength at which the outline of the mark disappears from this scene
    best=(1e9,1,W)
    for k in np.arange(.70,1.16,.03):
        for w in (185,200,215,230,245):
            o=(r-a*k*w)/(1-a*k); l=cv2.Laplacian(cv2.GaussianBlur(o.mean(2).astype(np.float32),(0,0),.7),cv2.CV_32F,ksize=3)
            e=abs(float((l*ax).sum()/np.sqrt((ax**2).sum())))+.25*float(np.abs(l[np.abs(ax)>.1]).mean())
            if e<best[0]: best=(e,k,w)
    return best
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
def clean(k):
    fr=[]; e,kk,ww=tune(avg(k)[Y0:Y1,X0:X1])
    for i in range(7):
        im=rd(k,i); r=im[Y0:Y1,X0:X1]; im[Y0:Y1,X0:X1]=np.clip((r-a*kk*ww)/(1-a*kk),0,255); fr.append(im)
    # what is left along the edges of the mark is mended from around it
    edge=np.zeros((1080,1920),np.uint8); g=cv2.morphologyEx((a[...,0]>.15).astype(np.uint8),cv2.MORPH_GRADIENT,np.ones((3,3))); g=cv2.dilate(g,np.ones((2,2))); edge[Y0:Y1,X0:X1]=g
    fr=[cv2.inpaint(np.clip(f,0,255).astype(np.uint8),edge,3,cv2.INPAINT_TELEA) for f in fr]
    m=3; g=cv2.cvtColor(fr[m],cv2.COLOR_BGR2GRAY); s=fr[m].astype(np.float32); w=np.ones((1080,1920,1),np.float32); y,x=np.mgrid[0:1080,0:1920].astype(np.float32); mid=s.copy()
    for i in range(7):
        if i==m: continue
        fl=dis.calc(g,cv2.cvtColor(fr[i],cv2.COLOR_BGR2GRAY),None)
        t=cv2.remap(fr[i],x+fl[...,0],y+fl[...,1],cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
        d=cv2.GaussianBlur(np.abs(t-mid).max(2),(0,0),1.5); q=np.exp(-(d/8)**2)[...,None]; s+=t*q; w+=q
    o=np.clip(s/w,0,255).astype(np.uint8); rows=np.where(o.mean((1,2))>6)[0]; o=o[rows[0]+3:rows[-1]-2,2:-2]; cv2.imwrite(f'in/film-{k}.png',o); print(k,'strength',round(kk,2),ww,o.shape,round(float(w.mean()),1),flush=True)
for k in sys.argv[1:]: clean(k)
