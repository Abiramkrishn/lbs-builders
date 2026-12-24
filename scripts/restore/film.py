# stills from LBS's own film: LBS's watermark is taken off by calculation, then neighbouring frames are laid over one another
import cv2, numpy as np, sys
B='../vid/b/'
def rd(k,i): return cv2.imread(f'{B}{k}-{i}.png').astype(np.float32)
avg=lambda k:np.mean([rd(k,i) for i in range(7)],0)
X0,Y0,X1,Y1=1440,600,1904,920
def flat(im):
    r=im[Y0:Y1,X0:X1]; m=np.zeros(r.shape[:2],np.uint8)
    return r,m
# two plain walls: what the mark adds on a light and on a dark ground
def ground(r):
    # smooth ground from the median of a wide window (the mark's lines are thin)
    out=np.stack([cv2.medianBlur(np.clip(r[...,c],0,255).astype(np.uint8),91) for c in range(3)],-1).astype(np.float32); return cv2.GaussianBlur(out,(0,0),12)
if __name__=='__main__':
    L=flat(avg('wall'))[0]; D=flat(avg('taj'))[0]; gl,gd=ground(L),ground(D)
    dl,dd=(L-gl).mean(2),(D-gd).mean(2); Il,Id=gl.mean(2),gd.mean(2)
    a=(dd-dl)/np.maximum(Il-Id,1); strong=a>.2
    W=np.median((gd.mean(2)+dd/np.maximum(a,.01))[strong]); print('ground',Il.mean(),Id.mean(),'strong',strong.sum(),'W',W,'alpha',np.median(a[strong]))
    # from several scenes: alpha per pixel as the value which leaves the least of the mark's edges behind
    a2=np.clip(cv2.GaussianBlur(a,(0,0),.6),0,1); a2[a2<.03]=0
    np.save('alpha.npy',a2); np.save('W.npy',np.array([W]))
    cv2.imwrite('../shots/alpha.png',np.clip(a2*500,0,255).astype(np.uint8))
