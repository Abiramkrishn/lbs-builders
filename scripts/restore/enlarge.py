import sys, os, time, json, numpy as np
from PIL import Image, ImageOps
from gpu import session
R="D:/LBS Builders/Images and Videos/From image.rar/"
A="D:/LBS Builders/assets/images/"
# name: (file, crop, scale of the result)
JOBS={
 'markaz-central-dome':('pdf',(26,22,762,702),2.5),
 'fezinn-waiting':(R+'Fezinn-Visuals-27 (1).png',None,2.4),
 'fezinn-restaurant':(R+'Fezinn-Visuals-12.png',None,2.4),
 'fezinn-breakfast':(R+'Untitled Design - 1.jpg',None,2.4),
 'fezinn-cafe':(R+'Fezinn-Visuals-11.png',None,2.4),
 'villa-living':(R+'WhatsApp Image 2026-08-18 at 10.05.52 PM (3) (1).jpg',None,2),
 'villa-court':(R+'WhatsApp Image 2026-08-18 at 10.05.52 PM (1).jpg',None,1.7),
 'villa-corner':(R+'WhatsApp Image 2026-08-18 at 10.05.53 PM (1).jpg',None,1.7),
 'villa-panel':(R+'WhatsApp Image 2026-08-18 at 10.05.55 PM.jpg',None,1.7),
 'tirur-hall':(R+'WhatsApp Image 2026-07-17 at 4.05.29 PM.jpg',(0,6,912,1280),1.8),
 'tirur-chandelier':(R+'5d5089cb-b9ba-4e11-b085-38151759076a.jpg',(4,8,894,1592),1.8),
 'studio-living':(R+'image.png',None,1.6),
 'studio-wash':(R+'image (1).png',(100,0,1330,1500),1.6),
 'studio-table':(R+'image (2).png',(270,40,1500,1360),1.6),
 'retail-floor':(R+'image (7).png',None,1.5),
 'retail-games':(R+'image (4).png',None,1.5),
 'retail-ceiling':(R+'image (6).png',(0,0,1600,724),1.5),
 'xylem-hall':(R+'0dc6c5ce-008e-4c1b-9158-8f67cf8c1d79.jpg',(48,0,1600,1164),1.6),
 'xylem-green':(R+'image (10).png',(300,250,836,1130),2.4),
 'kuttiyadi-garden':(R+'207.jpg',(0,130,1800,1480),1.4),
 'kuttiyadi-house':(R+'207.jpg',(330,420,1430,1100),2),
 'school-block':(R+'063d790f-e441-44ed-9a3c-6eb7b362b27d.jpg',(0,60,950,700),2.2),
 'boardroom':('in/board.png',None,1.35),
 'film-lounge':('in/filmc-lounge.png',None,1.25),
 'film-herbs2':('in/filmc-herbs2.png',None,1.25),
 'film-dining':('in/filmc-dining.png',None,1.25),
 'film-treat2':('in/filmc-treat2.png',None,1.25),
 'film-spa':('in/filmc-spa.png',None,1.25),
 'film-alif':('in/filmc-alif.png',None,1.25),
 'film-corridor':('in/filmc-corridor.png',None,1.25),
 'film-cafe':('in/filmc-cafe.png',None,1.25),
 'film-hall':('in/filmc-hall.png',None,1.25),
 'town':('in/town.png',None,2),
 'hilite':('in/hl.png',None,1.4),
 'fezinn-night':('in/fz.png',None,1.8),
}
def load(f,crop):
    if f=='pdf':
        import pymupdf, io
        with pymupdf.open("D:/LBS Builders/LBS_Builders_Company_Profile.pdf") as d: im=Image.open(io.BytesIO(d.extract_image(3)['image']))
    else: im=Image.open(f)
    im=ImageOps.exif_transpose(im).convert('RGB'); return im.crop(crop) if crop else im
def enlarge(s,im,T=272,pad=24,S=4):
    a=np.asarray(im,np.float32)/255; h,w=a.shape[:2]; P=T+2*pad
    ny,nx=-(-h//T),-(-w//T); a=np.pad(a,((pad,pad+ny*T-h),(pad,pad+nx*T-w),(0,0)),'symmetric')
    L=P*S; r=np.clip((np.minimum(np.arange(L)+.5,L-np.arange(L)-.5)-pad*S*.35)/(pad*S*1.3),1e-4,1).astype(np.float32); m=(r[:,None]*r[None])[...,None]
    big=np.zeros((a.shape[0]*S,a.shape[1]*S,3),np.float32); wt=np.zeros(big.shape[:2]+(1,),np.float32)
    for j in range(ny):
        for i in range(nx):
            y,x=j*T,i*T; o=s.run(None,{'pixel_values':a[y:y+P,x:x+P].transpose(2,0,1)[None]})[0][0].transpose(1,2,0)[:L,:L]
            big[y*S:y*S+L,x*S:x*S+L]+=o*m; wt[y*S:y*S+L,x*S:x*S+L]+=m
    return np.clip((big/wt)[pad*S:(pad+h)*S,pad*S:(pad+w)*S],0,1)
def faithful(big,im):
    # the enlarged picture, made small again, must be the original: put back what differs (tone, colour, edges)
    H,W=big.shape[:2]; o=np.asarray(im,np.float32)/255; out=big
    for _ in range(2):
        small=np.stack([np.asarray(Image.fromarray(out[...,c]).resize(im.size,Image.BOX)) for c in range(3)],-1); d=o-small
        out=out+0.6*np.stack([np.asarray(Image.fromarray(d[...,c]).resize((W,H),Image.BICUBIC)) for c in range(3)],-1)
    return np.clip(out,0,1),float(np.abs(d).mean()*255)
if __name__=='__main__':
    names=sys.argv[1:] or list(JOBS); s=session(1)
    for n in names:
        if os.path.exists(f'out/{n}.png') and not sys.argv[1:]: continue
        f,c,k=JOBS[n]; im=load(f,c); t=time.time(); b=enlarge(s,im); b,d=faithful(b,im)
        r=Image.fromarray((b*255+.5).astype(np.uint8)).resize((round(im.width*k/2)*2,round(im.height*k/2)*2),Image.LANCZOS); r.save(f'out/{n}.png'); im.save(f'in/{n}.png')
        print(n,im.size,'->',r.size,round(time.time()-t),'s  difference to original',round(d,2),flush=True)
