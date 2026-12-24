# the thin strokes of LBS's mark are filled from the picture around them (LaMa, on this computer)
import sys; sys.path.insert(0,'dml')
import cv2, numpy as np, onnxruntime as ort
s=ort.InferenceSession('lama/lama.onnx',providers=['CPUExecutionProvider']); names=[i.name for i in s.get_inputs()]
from film import X0,Y0,X1,Y1
a=np.load('alpha.npy'); L=cv2.imread('../vid/b/wall-3.png')
import film2
m=(film2.a[...,0]>.05).astype(np.uint8); m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
M=np.zeros((1080,1920),np.uint8); M[Y0:Y1,X0:X1]=m
for k in sys.argv[1:]:
    o=cv2.imread(f'in/film-{k}.png'); H,Wd=o.shape[:2]
    raw=cv2.imread(f'../vid/b/{k}-3.png'); top=np.where(raw.mean((1,2))>6)[0][0]+3
    mm=M[top:top+H,2:2+Wd]; x0=Wd-512; y0=min(H-512,max(0,int(np.where(mm.any(1))[0].mean())-256))
    p=o[y0:y0+512,x0:x0+512]; q=mm[y0:y0+512,x0:x0+512]
    r=s.run(None,{names[0]:(p[...,::-1].transpose(2,0,1)[None]/255).astype(np.float32),names[1]:(q[None,None]>0).astype(np.float32)})[0][0].transpose(1,2,0)[...,::-1]
    if r.max()<2: r=r*255
    w=cv2.GaussianBlur(q.astype(np.float32),(0,0),1)[...,None]; w=np.maximum(w,q[...,None]); f=o.copy(); f[y0:y0+512,x0:x0+512]=np.clip(p*(1-w)+r*w,0,255).astype(np.uint8)
    cv2.imwrite(f'in/filmc-{k}.png',f); print(k,'ok',flush=True)
