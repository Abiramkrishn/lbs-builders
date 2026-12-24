# the township from above: LBS's sharp aerial, and at the edges the same view from the portfolio (labels taken off)
import cv2, numpy as np
H=np.load('../H.npy'); S=2; X0,Y0,X1,Y1=322,24,1870,1056
A=cv2.imread('D:/LBS Builders/Images and Videos/From image.rar/585 (1).jpg')
M=np.diag([S,S,1])@np.array([[1,0,-X0],[0,1,-Y0],[0,0,1.]])@np.linalg.inv(H)@np.diag([.4,.4,1]); w,h=(X1-X0)*S,(Y1-Y0)*S
# drawn at twice the size first, so that nothing is lost to the turn
D=np.diag([2,2,1.])@M; warp=cv2.resize(cv2.warpPerspective(A,D,(w*2,h*2),flags=cv2.INTER_CUBIC),(w,h),interpolation=cv2.INTER_AREA)
mask=cv2.warpPerspective(np.full(A.shape[:2],255,np.uint8),M,(w,h)); mask[mask<255]=0
t=cv2.imread('out/town.png'); base=t[(Y0-10)*S:(Y1-10)*S,(X0-290)*S:(X1-290)*S]; print(base.shape,(h,w))
d=cv2.distanceTransform((mask>0).astype(np.uint8),cv2.DIST_L2,5); a=np.clip((d-6)/60,0,1)[...,None]; a=a*a*(3-2*a)
# the edges take the tone of the sharp photograph where the two overlap
band=(d>10)&(d<400); m1,s1=warp[band].mean(0),warp[band].std(0); m2,s2=base[band].mean(0),base[band].std(0); print('tone',m1.round(),m2.round())
b=np.clip((base.astype(np.float32)-m2)*(s1/s2)+m1,0,255)
# small differences of place between the two are taken out along the seam
f=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(cv2.cvtColor(warp,6),cv2.cvtColor(b.astype(np.uint8),6),None); g=(d>0).astype(np.float32); k=cv2.GaussianBlur(g,(0,0),40); f=np.stack([cv2.GaussianBlur(f[...,i]*g,(0,0),40)/np.maximum(k,1e-3) for i in (0,1)],-1); f=np.clip(f,-8,8); print('shift',np.abs(f[band]).mean())
y,x=np.mgrid[0:h,0:w].astype(np.float32); b=cv2.remap(b.astype(np.uint8),x+f[...,0],y+f[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
o=np.clip(warp*a+b*(1-a),0,255).astype(np.uint8); cv2.imwrite('out/town2.png',o); print('saved',o.shape)
