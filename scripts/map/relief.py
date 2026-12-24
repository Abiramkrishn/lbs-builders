# Renders the relief map of "From Olavanna outward" as stacked sheets of card: python path/to/relief.py <near, kerala,
# south, south-states, asia or world>, from the folder in which get.py ran. Writes out/<name>.webp and a small copy.
import json, math, sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
RAW='raw'
mx=lambda lon:(lon+180)/360
my=lambda lat:(1-np.log(np.tan(np.radians(lat))+1/np.cos(np.radians(lat)))/math.pi)/2
def heights(x0,y0,x1,y1,w,h,z):
    """elevation in metres on a w x h grid of a mercator box (units of the whole world = 1)"""
    n=2**z; tx0,ty0,tx1,ty1=int(math.floor(x0*n)),int(math.floor(y0*n)),int(math.floor(x1*n)),int(math.floor(y1*n))
    big=np.full(((ty1-ty0+1)*256,(tx1-tx0+1)*256),-4000,np.float32)
    for ty in range(ty0,ty1+1):
        for tx in range(tx0,tx1+1):
            f=f'{RAW}/{z}_{tx%n}_{ty}.png'
            if os.path.exists(f):
                a=np.asarray(Image.open(f).convert('RGB'),np.float32); big[(ty-ty0)*256:(ty-ty0+1)*256,(tx-tx0)*256:(tx-tx0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    px=(np.linspace(x0,x1,w,endpoint=False)+(x1-x0)/w/2)*n*256-tx0*256-.5; py=(np.linspace(y0,y1,h,endpoint=False)+(y1-y0)/h/2)*n*256-ty0*256-.5
    sc=(x1-x0)*n*256/w
    if sc>1.3: big=nd.gaussian_filter(big,sc*.4)
    return nd.map_coordinates(big,np.meshgrid(py,px,indexing='ij'),order=1,mode='nearest')
def polygon(geom,x0,y0,x1,y1,w,h,ss=2):
    im=Image.new('L',(w*ss,h*ss)); d=ImageDraw.Draw(im); ps=geom['coordinates'] if geom['type']=='MultiPolygon' else [geom['coordinates']]
    for p in ps:
        for i,r in enumerate(p):
            r=np.array(r); d.polygon([tuple(q) for q in np.stack([(mx(r[:,0])-x0)/(x1-x0)*w*ss,(my(np.clip(r[:,1],-85,85))-y0)/(y1-y0)*h*ss],1)],fill=0 if i else 255)
    return np.asarray(im.resize((w,h),Image.LANCZOS),np.float32)/255
TINT=np.array([.735,.478,.343]); PALE=np.array([.880,.772,.680])
STATES=json.load(open('states.json')); OTHERS=json.load(open('others.json'))
def shape(names,x,w,h,land,grow):
    m=np.zeros((h,w),bool)
    for n in names: m|=polygon(STATES[n],*x,w,h)>.5
    return m
def render(name,x,w,h,z,steps,blur,thick,min_land=40,sea=None,colour=('Kerala',),pale=(),only=None,ss=1.5,feather=0,speck=16,coast=1.5):
    W0,H0=w,h; w,h=round(w*ss),round(h*ss); blur*=ss; thick*=ss; coast*=ss; x0,y0,x1,y1=x; H=heights(x0,y0,x1,y1,w,h,z)
    land=(H>0.3) if sea is None else polygon({'type':'MultiPolygon','coordinates':sea},x0,y0,x1,y1,w,h)>.5
    land=nd.binary_closing(np.pad(land,12,mode='edge'),iterations=6)[12:-12,12:-12]; lab,n=nd.label(land); size=nd.sum(land,lab,range(n+1)); land=np.isin(lab,np.where(size>=min_land*ss*ss)[0])&(lab>0)
    hole,n=nd.label(~land); size=nd.sum(~land,hole,range(n+1)); land|=np.isin(hole,np.where(size<min_land*14*ss*ss)[0])&(hole>0)
    soft=np.clip((nd.gaussian_filter(land.astype(np.float32),coast)-.5)*coast*1.5+.5,0,1)
    G=nd.gaussian_filter(np.where(land,np.maximum(H,1),0),blur)
    gy,gx=np.gradient(G); slope=np.maximum(np.hypot(gx,gy),1e-3); layers=[soft]
    bit=(speck*ss)**2
    for t in steps:
        m=G>t; lab,n=nd.label(m); m=np.isin(lab,np.where(np.bincount(lab.ravel(),minlength=n+1)>=bit)[0])&(lab>0)
        lab,n=nd.label(~m); m|=np.isin(lab,np.where(np.bincount(lab.ravel(),minlength=n+1)<bit*.7)[0])&(lab>0)
        layers.append(np.clip((nd.gaussian_filter(m.astype(np.float32),1.6*ss)-.5)*2.6*ss+.5,0,1)*soft)
    Z=sum(layers)*thick; level=Z/thick/len(layers); masks=[]
    for names in (colour,pale):
        if not names: masks.append(None); continue
        k0=shape(names,x,w,h,land,0); rest=polygon(OTHERS,*x,w,h)>.5 if names[0]!='United States' else shape(['Kerala'],x,w,h,land,0)
        for n in STATES:
            if n not in names and n not in ('Puducherry','United States'): rest|=polygon(STATES[n],*x,w,h)>.5
        dk=nd.distance_transform_edt(~k0); dr=nd.distance_transform_edt(~rest) if rest.any() else np.full_like(dk,1e9)
        k=k0|(~rest&(dk<=dr)&(dk<.3*w/((x1-x0)*360))) # the strip between the outline and the real coast
        K=np.clip((nd.gaussian_filter(k.astype(np.float32),1.1*ss)-.5)*3+.5,0,1)*soft; masks.append(K); Z=Z+K*thick*(1.5 if names is colour else .9)
    lx,ly=.80,.60; sh=np.zeros_like(Z); N=26; reach=thick*(len(steps)+4)*1.5
    for i in range(1,N+1):
        d=reach*(i/N)**1.35; a=nd.shift(Z,(ly*d,lx*d),order=1,mode='nearest'); sh=np.maximum(sh,np.clip((a-Z-d*.62)/(thick*.55+d*.16),0,1)*(1-.45*i/N))
    ao=np.clip((nd.gaussian_filter(Z,thick*1.5)-Z)/(thick*3.2),0,1); ao2=np.clip((nd.gaussian_filter(Z,thick*7)-Z)/(thick*9),0,1)
    zy,zx=np.gradient(nd.gaussian_filter(Z,.7*ss)); lit=np.clip((zx*lx+zy*ly)/thick*1.1,-.5,.5)
    col=np.broadcast_to(np.array([.972,.962,.940]),(h,w,3))
    for K,c in zip(masks,(TINT,PALE)):
        if K is not None: col=col*(1-K[...,None])+c*(1.05-.12*level[...,None])*K[...,None]
    shade=(1-.46*sh)*(1-.28*ao)*(1-.16*ao2)*(1+.20*lit); rgb=np.clip(col*shade[...,None],0,1)
    dark=1-(1-.42*sh)*(1-.25*ao)*(1-.12*ao2); alpha=soft+(1-soft)*dark
    out=(rgb*soft[...,None]+np.array([.20,.16,.13])*((1-soft)*dark)[...,None])/np.maximum(alpha,1e-4)[...,None]
    if only is not None: alpha=alpha*masks[1]
    if feather:
        f=feather*ss; e=np.minimum.outer(np.minimum(np.arange(h),np.arange(h)[::-1]),np.full(w,1e9)); e=np.minimum(e,np.minimum(np.arange(w),np.arange(w)[::-1])[None]); q=np.clip(e/f,0,1); alpha=alpha*q*q*(3-2*q)
    im=Image.fromarray((np.dstack([np.clip(out,0,1),alpha])*255+.5).astype(np.uint8)); im=im.resize((W0,H0),Image.LANCZOS)
    os.makedirs('out',exist_ok=True)
    for tag,s in (('',1),('-s',.58)):
        p=im if s==1 else im.resize((round(W0*s),round(H0*s)),Image.LANCZOS); f=f'out/{name}{tag}.webp'; p.save(f,quality=76,alpha_quality=80,method=6); print(f,p.size,os.path.getsize(f)//1024,'KB')
Ydeg=lambda lat:180-my(lat)*360
def geo(w,s,e,n,scale):
    """box from west, south, east, north; pixels at `scale` pixels a degree"""
    return (mx(w),float(my(n)),mx(e),float(my(s))),round((e-w)*scale),round((float(Ydeg(n))-float(Ydeg(s)))*scale)
LEVELS={'near':(74.9,10.2,77.88,13.0,800),'kerala':(73.6,7.2,82.0,14.0,250),'south':(67,4.5,93,24.5,96),'asia':(20,-28,125,56,13),'world':(-172,-57,155,76,7.5)}
if __name__=='__main__':
    which=sys.argv[1]; b,w,h=geo(*LEVELS[which.split('-')[0]]); print(which,w,h)
    three=('Karnataka','Tamil Nadu','Telangana')
    if which=='near': render('near',b,w,h,10,[25,60,110,200,350,550,800,1050,1400,1800],5.6,4.8,min_land=300,feather=150,coast=4,speck=26,ss=1.25)
    if which=='kerala': render('kerala',b,w,h,8,[40,120,300,600,900,1300,1800],4.2,4.4,feather=160,coast=2.6,speck=26,ss=1.25)
    if which=='south': render('south',b,w,h,6,[150,400,700,1000,1500,2500,4000],3.4,3.6,feather=150,speck=26,ss=1.25)
    if which=='south-states': render('south-states',b,w,h,6,[150,400,700,1000,1500,2500,4000],3.4,3.6,pale=three,only=three,speck=26,ss=1.25)
    if which in('asia','world'):
        polys=[]
        for f in json.load(open('raw/land50.json'))['features']: q=f['geometry']; polys+= q['coordinates'] if q['type']=='MultiPolygon' else [q['coordinates']]
        if which=='asia': render('asia',b,w,h,4,[300,800,1500,2800,4400],2.4,2.4,sea=polys,min_land=14,feather=120,speck=18)
        else: render('world',b,w,h,4,[500,1200,2200,3800],2.8,2.8,sea=polys,min_land=18,pale=('United States',),speck=20,feather=60)
