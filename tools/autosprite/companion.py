"""Assemble the turnaround and the elevated AutoSprite walks into game sheets."""
from pathlib import Path
import json, math, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
TIERS = ('m30', '00', 'p30', 'p60')
ROOT=Path('sprites/companion')
ROOT.mkdir(exist_ok=True)
SRC=Image.open('raw/companion/source.jpg').convert('RGB')
W,H,GROUND,N=256,224,203,16
# Draw order and seam coordinates refer to the user's full 1344x756 turnaround.
# Each joint has a local anchor and an occluding contour on the original.
assert SRC.size==(1344,756)
VIEWS=[
 ((12,39,344,371),
 [(100,274,[(49,242),(83,242),(151,303),(163,358),(41,360)]),
  (243,274,[(205,304),(274,238),(310,245),(313,358),(196,361)])],
 [(92,172,[(21,145),(80,146),(103,148),(117,168),(113,192),(98,213),(85,216),(73,249),(15,252)]),
  (260,172,[(338,145),(274,147),(250,151),(241,164),(241,185),(254,207),(272,216),(283,247),(333,245)])]),
 ((342,39,674,371),
 [(449,281,[(380,319),(411,270),(424,257),(457,247),(480,262),(489,303),(478,357),(386,365)]),
 (580,277,[(540,287),(577,268),(593,244),(629,254),(633,353),(529,350)])],
 [(473,184,[(435,195),(434,173),(449,155),(470,150),(490,159),(522,191),(519,264),(479,251),(464,234),(436,208)]),
 (596,181,[(596,159),(617,145),(661,152),(662,245),(595,236),(592,201)])]),
 ((676,39,1008,371),
 [(822,280,[(765,348),(787,315),(786,295),(795,266),(817,249),(840,252),(859,266),(865,289),(858,310),(886,352),(875,366),(754,366)]),
 (885,278,[(861,292),(897,254),(929,266),(931,340),(853,339)])],
 [(867,178,[(836,181),(840,162),(859,149),(879,155),(885,164),(948,201),(940,267),(909,249),(884,230),(856,215)]),None]),
 ((1007,39,1339,371),
 [(1216,287,[(1155,301),(1188,286),(1211,257),(1259,235),(1294,323),(1300,361),(1163,361)]),
 (1102,305,[(1073,355),(1080,325),(1134,301),(1156,305),(1155,357),(1070,356)])],
 [(1256,185,[(1236,177),(1244,159),(1261,153),(1287,167),(1317,220),(1316,244),(1284,238),(1258,215),(1240,204)]),None]),
 ((12,409,344,741),
 [(94,663,[(50,609),(75,610),(141,667),(158,724),(42,728)]),
 (262,663,[(214,665),(276,613),(310,614),(309,724),(203,726)])],
 [(69,552,[(12,524),(69,510),(84,537),(73,586),(53,609),(12,611)]),
  (289,552,[(337,525),(285,516),(273,538),(278,580),(302,606),(336,616)])])
]
COLORS=['000000','172031','293653','37507a','4d6a96','6489bb','7aa2ce','a5c6e0',
        '412d25','60412f','815538','a5734e','c99965','ad8e64','d4b888','efd59d','ffe6af',
        '535c65','849096','abb8ba','d6dfd9','fff8df']
RGB=np.array([[int(h[i:i+2],16) for i in (0,2,4)] for h in COLORS],dtype=np.uint8)
# Precompute a sparse RGB lookup to quantize the rendered surfaces.
from scipy.spatial import cKDTree
LUT=cKDTree(RGB[1:]).query(np.indices((32,)*3).reshape(3,-1).T*8+4)[1].reshape((32,)*3)+1
def layers(d):
    box,legs,arms=VIEWS[d]
    im=np.array(SRC.crop(box))
    white=np.min(im,axis=2)>215
    mask=~nd.binary_propagation(np.pad(np.zeros((330,330),bool),1,constant_values=True),mask=white)
    mask=nd.binary_fill_holes(mask)
    rgba=np.dstack([im,mask.astype('uint8')*255])
    body=rgba.copy()
    parts=[]
    for item in legs+arms:
        if item is None:
            parts.append(None)
            continue
        u,v,path=item
        layer=Image.new('L',(332,332))
        ImageDraw.Draw(layer).polygon([(x-box[0],y-box[1]) for x,y in path],fill=255)
        shape=(np.asarray(layer)>0)&mask
        # Keep the amber chest and shell on the torso when their boundary
        # passes through a limb polygon.
        r,g,b=im.astype(float).transpose(2,0,1)
        shape &= (r-b<38) | (g<50)
        # A limb can cross a dark plate seam. Keep the connected joint only.
        smooth=nd.binary_opening(shape,iterations=2)
        ids,num=nd.label(smooth)
        limb=ids==1+np.argmax(np.bincount(ids.ravel())[1:])
        shape &= nd.binary_dilation(limb,iterations=1)
        if len(parts)<2:
            # Remove the light shell lip from the upper edge of the hip.
            shape &= ~((r>135)&(b-r<33)&(np.indices(mask.shape)[0]<v-box[1]+9))
        piece=rgba.copy()
        piece[~shape,3]=0
        body[shape,3]=0
        parts.append((Image.fromarray(piece),u-box[0],v-box[1]))
    # A small overlap inside each socket covers areas revealed on the backswing.
    cut=(body[:,:,3]==0)
    nearest=nd.distance_transform_edt(cut,return_indices=True)
    yy,xx=nearest[1]
    sock=cut & (nearest[0]<4) & mask
    body[sock]=body[yy[sock],xx[sock]]
    body[sock & (np.indices(sock.shape)[0]>257),3]=0
    ids,num=nd.label(body[:,:,3]>0)
    body[ids!=1+np.argmax(np.bincount(ids.ravel())[1:]),3]=0
    # Underpaint the portion of the chest behind the swinging arm.
    patch=Image.fromarray(body)
    brush=ImageDraw.Draw(patch)
    cream=(237,211,159,255)
    if d==2:
        brush.polygon([(179,131),(205,128),(232,144),(236,172),(232,202),(217,232),(205,241),(178,232),(164,226)],fill=cream)
        brush.line([(186,157),(208,165),(235,168)],fill=(111,83,53,255),width=2)
        brush.line([(182,203),(209,212),(229,211)],fill=(109,76,48,255),width=2)
    if d==1:
        brush.polygon([(109,136),(149,137),(172,161),(173,210),(141,226),(126,206)],fill=cream)
        brush.line([(142,164),(164,169),(186,169)],fill=(111,83,53,255),width=2)
    body=np.array(patch)
    if d==2:
        yy,xx=np.indices(mask.shape)
        body[(xx>=230)&(yy>=168)&(yy<218)&(xx>236-(yy-168)*.15),3]=0
    fg=body[:,:,3]>0
    body[~nd.binary_opening(fg,iterations=2),3]=0
    y,x=np.where(mask)
    return Image.fromarray(body),parts,Image.fromarray(rgba),(x.min()+x.max())/2,y.max()+1,y.max()-y.min()+1
def paint(rig,d,f):
    body,parts,source,cx,foot,span=rig
    step=(f-1)/N
    a=step*math.tau
    sn,cs=math.sin(d*math.pi/4),math.cos(d*math.pi/4)
    # At heel strike the weight descends. Two ground contacts per cycle.
    drift=0 if not f else 6*math.sin(a)*cs
    sink=0 if not f else -8*math.sin(a)**2
    picture=Image.new('RGBA',(420,420))
    def draw(im,x,y,theta=0,center=(166,164)):
        if theta:im=im.rotate(theta,resample=Image.Resampling.BICUBIC,center=center)
        picture.alpha_composite(im,(44+round(x),44+round(y)))
    def part(k):
        if not parts[k]:return
        tile,x,y=parts[k]
        u=(step+k*.5)%1
        if d>=3:u=(u+.5)%1
        wave=math.cos(math.tau*u)
        if not f:draw(tile,0,0)
        elif k>=2:
            draw(tile,drift,sink,-(sn*17+4)*math.cos(math.tau*u-.35),(x,y))
        else:
            plant=u<.5
            reach=(1-4*u) if plant else -math.cos((u-.5)*math.tau)
            lift=0 if plant else -25*math.sin(math.tau*(u-.5))**1.4
            # Advance the planted toe at constant speed. Rotate about the ankle.
            contact=11 if d==2 and k==1 else 5 if d==1 and k==1 else 0
            draw(tile,drift*.45+sn*reach*17,cs*reach*6+lift+contact,
                 (-sn*6*wave if not plant else 0),(x,y+31))
    under=ImageDraw.Draw(picture)
    for k,piece in enumerate(parts[:2]):
        if piece:
            _,xx,yy=piece
            xx+=44; yy+=44
            # Round hips remain behind both the leg and the shell.
            if k==1 and d in (1,2):xx-=11;yy+=9
            under.ellipse((xx-26,yy-22,xx+24,yy+27),fill=(69,94,133,255))
            if d in (1,2) and k==1:
                under.ellipse((xx-13,yy-13,xx+25,yy+23),fill=(70,98,140,255))
    if d!=0:part(1)
    if d!=0:part(3)
    if d>=3:part(0);part(2)
    draw(body,drift,sink)
    if d<3:part(0);part(2)
    if d==0:part(1);part(3)
    if not f:
        picture=Image.new('RGBA',(420,420))
        draw(source,0,0)
    scale=180/span
    dest=picture.transform((W,H),Image.Transform.AFFINE,
        (1/scale,0,44+cx-W/2/scale,0,1/scale,44+foot-GROUND/scale),
        resample=Image.Resampling.BICUBIC)
    rgba=np.array(dest)
    y,x=np.where(rgba[:,:,3]>124)
    result=np.zeros((H,W),np.uint8)
    r,g,b=(rgba[y,x,:3]//8).T
    result[y,x]=LUT[r,g,b]
    # Clean the occasional detached sampling speck along the silhouette.
    labels,n=nd.label(result>0,np.ones((3,3)))
    component=np.argmax(np.bincount(labels.ravel())[1:])+1
    result[labels!=component]=0
    stable=nd.binary_opening(result>0,iterations=1)
    result[~stable]=0
    mask=nd.binary_fill_holes(nd.binary_closing(result>0,iterations=3))
    holes=mask&(result==0)
    if holes.any():
        idx=nd.distance_transform_edt(result==0,return_distances=False,return_indices=True)
        result[holes]=result[tuple(idx)][holes]
    return result
def ink(pic):
    fg=pic>0
    rim=fg&~nd.binary_erosion(fg)
    pic[rim]=1
    pic[fg&~nd.binary_erosion(fg,np.ones((3,3)))]=1
    return pic
def low_view(pic):
    # The low camera shows the underside of the jaw and shell. The surface
    # recedes continuously at the tips of the claws and tail. A single,
    # monotone lookup per column prevents duplicates along the outer edge.
    fg=pic>0
    distance=nd.distance_transform_edt(fg)
    depth=nd.gaussian_filter(distance,4)*np.clip((distance-.5)/7,0,1)
    y,x=np.indices(pic.shape)
    projected=(y-GROUND)*.95+GROUND-.5*np.minimum(depth*.77,32)
    projected=np.maximum.accumulate(projected-.24*y,axis=0)+.24*y
    sy=np.stack([np.interp(y[:,j],projected[:,j],y[:,j]) for j in range(W)],axis=1)
    out=pic[np.rint(sy).astype(int),x]
    return ink(out)
def save(pic,dest):
    image=Image.fromarray(pic)
    image.putpalette(RGB.ravel().tolist())
    image.save(dest,transparency=0,optimize=True)
DIRS=('down','southeast','right','northeast','up','northwest','left','southwest')
RAW=Path('raw/autosprite/elevated')
def load_take(root,view):
    sheet=Image.open(root/(view+'.png')).convert('RGBA')
    meta=json.loads((root/(view+'.json')).read_text())
    frames=meta['frames']
    if isinstance(frames,dict):frames=list(frames.values())
    result=[]
    for f in frames:
        x,y=f['x'],f['y']
        rgba=sheet.crop((x,y,x+f['w'],y+f['h']))
        result.append(rgba)
    return result

def bounds(rgba):
    a=np.asarray(rgba)
    y,x=np.where(a[:,:,3]>=128)
    return np.array([x.min(),y.min(),x.max()+1,y.max()+1,len(x),x.mean(),y.mean()])
def geometry(take):
    return np.stack([bounds(image) for image in take])

def sample_rgba(img,scale,offset,canvas):
    posx,posy=offset
    out=img.transform(canvas,Image.Transform.AFFINE,(1/scale,0,-posx/scale,0,1/scale,-posy/scale),
                      resample=Image.Resampling.BICUBIC)
    return np.asarray(out)

# One complete double step, selected from each 56-frame take. Keep the
# contact phases in sync across directions and omit repeated end poses.
CYCLES={
    'p30':[(11,24)]*8,
    'p60':[(10,26),(12,26),(13,25),(13,26),(7,28)]
}
# The video pass shifts flat shell and skin tones toward their shadow
# boundary. Match these input swatches to the same output palette in every
# view so small codec variations don't become flickering isolated pixels.
def take_lut():
    samples=RGB[1:].copy()
    samples[5-1]=[89,129,183]
    samples[6-1]=[113,153,203]
    samples[10-1]=[120,78,46]
    samples[11-1]=[156,105,64]
    grid=np.indices((64,)*3).reshape(3,-1).T*4+2
    return cKDTree(samples).query(grid)[1].reshape((64,)*3)+1
TAKE_LUT=take_lut()
def elevated(sheet,tier):
    for d,(start,period) in enumerate(CYCLES[tier]):
        take=load_take(RAW/('shell_'+tier),DIRS[d])
        frames=[0]+[start+round(i*period/N) for i in range(N)]
        assert len(set(frames))==N+1 and max(frames)<len(take)
        poses=[take[i] for i in frames]
        stats=geometry(poses)
        bottom=np.median(stats[:,3])
        width,height=(stats[:,2:4]-stats[:,:2]).max(0)
        # One isotropic scale and one pivot for the entire cycle. Fitting
        # each foot independently would make the shell bounce on toe lift.
        target=np.sqrt(20300/np.median(stats[:,4]))
        scale=min(target,228/width,195/height,193/(bottom-stats[:,1].min()))
        cx=np.median(stats[:,5])
        dx=W/2-cx*scale
        dy=min(GROUND-bottom*scale,H-4-stats[:,3].max()*scale)
        for f,img in enumerate(poses):
            rgba=sample_rgba(img,scale,(dx,dy),(W,H))
            mask=rgba[:,:,3]>=128
            assert not mask[[0,-1]].any() and not mask[:,[0,-1]].any()
            labels,n=nd.label(mask,np.ones((3,3)))
            mask=labels==(np.argmax(np.bincount(labels.ravel())[1:])+1)
            out=np.zeros((H,W),np.uint8)
            r,g,b=(rgba[mask,:3]//4).T
            out[mask]=TAKE_LUT[r,g,b]
            ink(out)
            row=sheet[f*H:(f+1)*H]
            row[:,d*W:(d+1)*W]=out
            if tier=='p60' and 0<d<4:
                row[:,(8-d)*W:(9-d)*W]=out[:,::-1]

def bake(sample):
    target=Path('artifacts/autosprite') if sample else ROOT
    sheets={tier:np.zeros(((N+1)*H,8*W),np.uint8) for tier in TIERS}
    for d in range(5):
        rig=layers(d)
        for f in ([0,1,5,9,13] if sample else range(N+1)):
            cell=paint(rig,d,f)
            for tier in ('m30','00'):
                out=low_view(cell) if tier=='m30' else ink(cell.copy())
                assert np.min(np.where(out)[0])>0 and np.max(np.where(out)[0])<H-1
                for k in set([d,(-d)%8]):
                    sheets[tier][f*H:(f+1)*H,k*W:(k+1)*W]=out if k==d else out[:,::-1]
        print('view',d,flush=True)
    for tier in ('p30','p60'):
        elevated(sheets[tier],tier)
    for tier,pic in sheets.items():save(pic,target/('walk_'+tier+'.png'))
    views=np.concatenate([sheets['00'][:H,k*W:(k+1)*W] for k in (0,2,4)],axis=1)
    save(views,target/'turnaround.png')
    if not sample:
        (ROOT/'walk.json').write_text(json.dumps(dict(count=N,cols=8,rows=N+1,w=W,h=H,ground=GROUND,fps=16),indent=2)+'\n')
if __name__=='__main__':bake('--sample' in sys.argv)
