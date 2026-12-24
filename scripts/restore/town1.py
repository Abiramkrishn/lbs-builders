import sys; sys.path.insert(0,'dml')
import cv2, numpy as np, onnxruntime as ort
s=ort.InferenceSession('lama/lama.onnx',providers=['CPUExecutionProvider']); nm=[i.name for i in s.get_inputs()]
im=cv2.imread('../deck/d07.png'); h,w=im.shape[:2]
m=np.zeros((h,w),np.uint8)
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); green=((np.abs(im.astype(int)-np.array([75,165,22])).sum(2)<70)).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(green,cv2.MORPH_CLOSE,np.ones((9,9))))
for i in range(1,n):
    x,y,a,b,c=st[i]
    if c>900 and (a>50 or b>100): m[y-5:y+b+5,x-5:x+a+5]=1; print('label',x,y,a,b)
# the white words that run over the left edge of the photograph
t=np.zeros_like(m); t[490:900,290:450]=((im[490:900,290:450].min(2)>205)).astype(np.uint8); m|=cv2.dilate(t,np.ones((9,9)))
cv2.imwrite('in/town-mask.png',m*255)
o=im.copy()
def patch(x,y):
    global o
    x=int(np.clip(x,292,1896-512)); y=int(np.clip(y,12,1068-512)); q=m[y:y+512,x:x+512]
    if not q.any(): return
    p=o[y:y+512,x:x+512]; r=s.run(None,{nm[0]:(p[...,::-1].transpose(2,0,1)[None]/255).astype(np.float32),nm[1]:(q[None,None]>0).astype(np.float32)})[0][0].transpose(1,2,0)[...,::-1]
    if r.max()<2: r=r*255
    k=np.maximum(cv2.GaussianBlur(q.astype(np.float32),(0,0),1.2),q)[...,None]; o[y:y+512,x:x+512]=np.clip(p*(1-k)+r*k,0,255).astype(np.uint8); m[y:y+512,x:x+512]=0
for x,y in [(292,12),(1440,12),(292,480),(700,30),(1000,480),(620,470),(620,560),(1200,560),(1384,556),(900,556)]: patch(x,y)
print('left',m.sum()); cv2.imwrite('in/town.png',o[10:1070,290:1900]); cv2.imwrite('../shots/town1.jpg',o)
