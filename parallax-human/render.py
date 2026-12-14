#!/usr/bin/env python3
"""Parallax setup Gemini dipertahankan, karakter human lukis berengsel (bukan stickman).
Walk 8 dtk + idle 4 dtk, 720x1280 30fps. Arg: start end outdir"""
import math, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageEnhance

W,H,FPS,DUR=720,1280,30,12.0
BASE=os.path.dirname(os.path.abspath(__file__))
DESIGN=os.path.join(BASE,"..","parallax-gemini","design")
PARTS=os.path.join(BASE,"parts")

def load_part(n,h,dark=1.0):
    im=Image.open(os.path.join(PARTS,n)).convert("RGBA")
    im=im.resize((int(im.width*h/im.height),h),Image.LANCZOS)
    if dark!=1.0:
        rgb=ImageEnhance.Brightness(im.convert("RGB")).enhance(dark)
        rgb.putalpha(im.split()[3]); im=rgb
    return im

head=load_part("comp0.png",185)
torso=load_part("comp1.png",235)
arm=load_part("comp3.png",215); arm_far=load_part("comp3.png",205,0.72)
thigh=load_part("comp4.png",200); thigh_far=load_part("comp4.png",192,0.72)
shin=load_part("comp5.png",215); shin_far=load_part("comp5.png",206,0.72)

def scaled(name,width,crop=None):
    im=Image.open(os.path.join(DESIGN,name)).convert("RGBA")
    if crop: im=im.crop(crop)
    return im.resize((width,int(im.height*width/im.width)),Image.LANCZOS)

far=scaled("far.jpg",2160,crop=(0,0,1920,830))
mid=scaled("mid.jpg",1850,crop=(0,200,1920,950))
_alpha=mid.split()[3]
for _y in range(70):
    _row=_alpha.crop((0,_y,mid.width,_y+1)).point(lambda a,k=_y:int(a*k/70))
    _alpha.paste(_row,(0,_y))
mid.putalpha(_alpha)
ground=scaled("ground.jpg",960)
fg_raw=Image.open(os.path.join(DESIGN,"foreground.png")).convert("RGBA")
px=fg_raw.load()
for y in range(fg_raw.height):
    for x in range(fg_raw.width):
        r,g,b,a=px[x,y]; m=min(r,b)-g
        if m>90: px[x,y]=(r,g,b,0)
        elif m>15:
            a=255 if m<=35 else int(255*(90-m)/55)
            px[x,y]=(min(r,g+18),g,min(b,g+18),a)
fg=fg_raw.resize((2880,int(fg_raw.height*2880/fg_raw.width)),Image.LANCZOS)
fg=fg.filter(ImageFilter.GaussianBlur(1.4))

def paste_mirror(base,layer,y,off):
    lw=layer.width; total=int(off)%(2*lw); xx=-total; idx=0
    flip=ImageOps.mirror(layer); seq=[layer,flip]
    while xx<W:
        base.alpha_composite(seq[idx%2],(xx,y)); xx+=lw; idx+=1

def rot_paste(base,im,cx,cy,ang,pivot_x=0.5,pivot_y=0.05):
    pad=im.height
    canvas=Image.new("RGBA",(im.width+2*pad,im.height+2*pad),(0,0,0,0))
    canvas.alpha_composite(im,(pad,pad))
    px_,py_=pad+im.width*pivot_x,pad+im.height*pivot_y
    r=canvas.rotate(ang,expand=False,resample=Image.BICUBIC,center=(px_,py_))
    base.alpha_composite(r,(int(cx-px_),int(cy-py_)))

def limb(base,upper,lower,hx,hy,ang_u,ang_l,ulen):
    # ang in degrees, positive = swing forward (counterclockwise in PIL for right-facing)
    rot_paste(base,upper,hx,hy,ang_u,pivot_y=0.03)
    kx=hx+math.sin(math.radians(ang_u))*ulen
    ky=hy+math.cos(math.radians(ang_u))*ulen
    rot_paste(base,lower,kx,ky,ang_l,pivot_x=0.38,pivot_y=0.03)
    return kx,ky

def render_frame(f):
    t=f/FPS; walk=t<8.0
    if t<7.2: dist=175*t
    elif t<8.0:
        u=(t-7.2)/0.8; dist=175*7.2+175*0.8*(u-u*u/2)
    else: dist=175*7.2+175*0.4
    im=Image.new("RGBA",(W,H),(190,215,235,255))
    paste_mirror(im,far,-130,dist*0.15)
    paste_mirror(im,mid,305,dist*0.45)
    gy0=1010
    paste_mirror(im,ground.resize((960,300),Image.LANCZOS),gy0,dist*1.0)
    d=ImageDraw.Draw(im,"RGBA")
    d.rectangle([0,gy0,W,gy0+10],fill=(90,75,60,90))
    cx,gy=350,1145
    ph=t*2*math.pi*1.55
    amp=1.0 if t<7.2 else max(0.0,1-(t-7.2)/0.8) if t<8.0 else 0.0
    bob=abs(math.sin(ph))*10*amp+(math.sin(t*2)*2.5 if not walk else 0)
    hip_y=gy-330-bob; sho_y=hip_y-205
    swing=math.sin(ph)*26*amp
    # knee bend: shin lags, bends back during swing-through
    knee_n=max(0.0,math.sin(ph-0.9))*38*amp
    knee_f=max(0.0,math.sin(ph+math.pi-0.9))*38*amp
    d.ellipse([cx-100,gy-15,cx+110,gy+13],fill=(60,50,40,70))
    # far limbs (darker)
    limb(im,thigh_far,shin_far,cx-6,hip_y,-swing,-swing-knee_f,168)
    rot_paste(im,arm_far,cx-28,sho_y+18,swing*0.75,pivot_x=0.35,pivot_y=0.04)
    # torso + head
    rot_paste(im,torso,cx,hip_y-105,math.sin(ph)*1.6*amp,pivot_y=0.5)
    rot_paste(im,head,cx+6,sho_y-42,math.sin(ph)*2*amp+(math.sin(t*1.5)*1.6 if not walk else 0),pivot_x=0.45,pivot_y=0.85)
    # near limbs
    limb(im,thigh,shin,cx+8,hip_y,swing,swing-knee_n,175)
    arm_ang=-swing*0.75+(math.sin(t*1.8)*3 if not walk else 0)
    rot_paste(im,arm,cx+30,sho_y+20,arm_ang,pivot_x=0.35,pivot_y=0.04)
    paste_mirror(im,fg,-300,dist*1.6+1150)
    return im.convert("RGB")

if __name__=="__main__":
    start,end,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
    os.makedirs(out,exist_ok=True)
    for f in range(start,end):
        render_frame(f).save(os.path.join(out,f"f{f:04d}.jpg"),quality=90)
    print("frames",start,end)
