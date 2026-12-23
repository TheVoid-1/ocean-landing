import cv2, numpy as np
im=cv2.imread('ph/7970786.jpg'); x0,y0,w,h=1750,1050,900,1000
c=im[y0:y0+h,x0:x0+w].copy(); g=cv2.GaussianBlur(cv2.cvtColor(c,cv2.COLOR_BGR2GRAY),(0,0),.9).astype(np.float32)
xs=np.arange(w); T=np.interp(xs,[80,170,300,400,480,600,800],[185,165,138,112,72,58,50])[None,:]
T=np.repeat(T,h,0); yy=np.arange(h)[:,None]
T=np.where((yy>540)&(xs[None]<290),185,T)
T=np.where((yy<290)&(xs[None]>560),40,T)
# lower body sits against much brighter water
T=np.where((yy>560)&(xs[None]<430),np.maximum(T,125),T)
W=np.interp(xs,[80,300,450,800],[18,18,14,12])[None,:]
soft=np.clip((T+W-g)/(2*W),0,1)
poly=np.array([[165,205],[270,120],[400,125],[450,200],[500,205],[560,130],[660,70],[672,150],[600,250],[620,290],[670,275],[740,320],[795,400],[785,480],[740,502],[690,470],[660,410],[655,520],[610,620],[500,705],[425,745],[425,860],[395,862],[372,755],[330,755],[250,745],[210,670],[185,650],[80,695],[85,680],[170,590],[145,480],[165,380],[230,290],[320,232]])
P=np.zeros((h,w),np.uint8); cv2.fillPoly(P,[poly],1); soft*=P
k=(soft>.5).astype(np.uint8); n,l,s,_=cv2.connectedComponentsWithStats(k); k=(l==1+np.argmax(s[1:,4])).astype(np.uint8)
inv=1-k; n,l,s,_=cv2.connectedComponentsWithStats(inv); hole=np.zeros_like(k)
for i in range(1,n):
    if s[i,4]<4000: hole[l==i]=1
k|=hole; near=cv2.dilate(k,np.ones((5,5)))
core=cv2.erode(k,np.ones((7,7))); a=np.where(core==1,1,soft*near).astype(np.float32); a=np.where(hole==1,1,a)
a=cv2.GaussianBlur(a,(0,0),.7)
er=cv2.erode(k,np.ones((9,9)));ring=(cv2.dilate(k,np.ones((9,9)))-er).astype(np.uint8);fill=cv2.inpaint(c,ring,4,cv2.INPAINT_TELEA)
mix=np.where((a>.98)[...,None],c,fill)
a*=np.clip((yy-330)/120,0,1)
out=np.dstack([mix,(a*255).astype(np.uint8)]); cv2.imwrite('turtle.png',out)
bg=np.full_like(c,(235,245,255)); af=a[...,None]
cv2.imwrite('mt.png',np.hstack([c,(mix*af+bg*(1-af)).astype(np.uint8)]))
