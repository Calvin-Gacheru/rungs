# Builds the Rungs athlete from MakeHuman/MPFB public-domain (CC0) parts: body, rig, weights, skin.
import json,gzip,struct,io,sys
import numpy as np
from collections import defaultdict
from PIL import Image,ImageFilter
R='/home/claude/3d/';D=R+'makehumancommunity_mpfb2/src/mpfb/data/'
V=[];VT=[];F=defaultdict(list);g=None
for l in open(D+'3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v':V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt':VT.append([float(x) for x in p[1:3]])
    elif p[0]=='g':g=p[1]
    elif p[0]=='f':F[g].append([tuple(int(y or 0)-1 for y in x.split('/')[:2]) for x in p[1:]])
V=np.array(V);VT=np.array(VT)
def target(name,w):
    for l in gzip.open(D+'targets/macrodetails/'+name+'.target.gz','rt'):
        p=l.split()
        if len(p)==4 and p[0][0]!='#': V[int(p[0])]+=w*np.array([float(x) for x in p[1:]])
target('african-male-young',.75);target('caucasian-male-young',.25)
MU=.64;WT=.42 # muscle, weight
mus={'averagemuscle':(1-MU)*2,'maxmuscle':MU*2-1};wei={'averageweight':WT*2,'minweight':1-WT*2}
for a,x in mus.items():
    for b,y in wei.items():
        target(f'universal-male-young-{a}-{b}',x*y);target(f'proportions/male-young-{a}-{b}-idealproportions',x*y*.8)
V*=.1 # metres
groups={k:sorted({v for f in fs for v,_ in f}) for k,fs in F.items()}
def cube(n): return V[groups[n]].mean(0)
rig=json.load(open(D+'rigs/standard/rig.game_engine.json'));rig=rig.get('bones',rig)
W=json.load(open(D+'rigs/standard/weights.game_engine.json'))['weights']
def pt(e):
    s=e['strategy']
    if s=='CUBE': return cube(e['cube_name'])
    if s=='VERTEX': return V[e['vertex_index']]
    if s=='MEAN': return V[e['vertex_indices']].mean(0)
    raise Exception(s)
names=[];
def order(n):
    if n in names or n=='Root': return
    p=rig[n].get('parent')
    if p and p!='Root': order(p)
    names.append(n)
for n in rig: order(n)
head={n:pt(rig[n]['head']) for n in names};tail={n:pt(rig[n]['tail']) for n in names}
bi={n:i for i,n in enumerate(names)}
w=np.zeros((len(V),len(names)))
for n,l in W.items():
    if n in bi:
        for i,x in l: w[int(i),bi[n]]+=x
ys=V[groups['body']][:,1].min();V[:,1]-=ys
for d in(head,tail):
    for n in d: d[n]=d[n]-[0,ys,0]
s=w.sum(1);s[s==0]=1;w/=s[:,None]
from scipy.sparse import coo_matrix,diags
from scipy.sparse.linalg import spsolve
E0=defaultdict(set)
for f in F['body']:
    q=[v for v,_ in f]
    for a,b in zip(q,q[1:]+q[:1]): E0[a].add(b);E0[b].add(a)
def flatten(c,r): # a smooth chest under the shirt
    I=[v for v in E0 if np.linalg.norm(V[v]-V[c])<r];ix={v:i for i,v in enumerate(I)};A=np.zeros((len(I),len(I)));b=np.zeros((len(I),3))
    for v in I:
        for u in E0[v]:
            wt=1/max(np.linalg.norm(V[u]-V[v]),1e-4);A[ix[v],ix[v]]+=wt
            if u in ix: A[ix[v],ix[u]]-=wt
            else: b[ix[v]]+=wt*V[u]
    V[I]=np.linalg.solve(A,b)
chest=[]
for sg in(1,-1):
    c=[v for v in E0 if .05<V[v,0]*sg<.16 and 1.2<V[v,1]<1.42 and V[v,2]>.05];c=min(c,key=lambda v:np.mean([np.linalg.norm(V[u]-V[v]) for u in E0[v]]));chest.append(V[c].copy());flatten(c,.042)
# twist bones: the shoulder follows the arm's direction but not its spin
for sd in('_l','_r'):
    n='uptwist'+sd;names.append(n);rig[n]={'parent':'clavicle'+sd};a=head['upperarm'+sd];d=head['lowerarm'+sd]-a;head[n]=a;tail[n]=head['lowerarm'+sd];bi[n]=len(names)-1
    t=np.clip(((V-a)@d/(d@d)-.12)/.75,0,1);t=t*t*(3-2*t);k=bi['upperarm'+sd];w=np.c_[w,w[:,k]*(1-t)];w[:,k]*=t
body=F['body'];H=V[groups['body']][:,1].max();print('height %.3f'%H, 'legs %.3f'%(np.linalg.norm(head['calf_l']-head['thigh_l'])+np.linalg.norm(head['foot_l']-head['calf_l'])),'arm %.3f'%(np.linalg.norm(head['lowerarm_l']-head['upperarm_l'])+np.linalg.norm(head['hand_l']-head['lowerarm_l'])),'torso %.3f'%(head['upperarm_l'][1]-head['thigh_l'][1]),'hips',head['thigh_l'][0]*2,'shoulders',head['upperarm_l'][0]*2)
def normals(P,faces):
    N=np.zeros_like(P);
    for f in faces:
        for k in range(1,len(f)-1):
            a,b,c=f[0],f[k],f[k+1];n=np.cross(P[b]-P[a],P[c]-P[a]);N[[a,b,c]]+=n
    return N/np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]
bf=[[v for v,_ in f] for f in body];BN=normals(V,bf)
def along(b,P): a,c=head[b],head[{'upperarm':'lowerarm','thigh':'calf','calf':'foot','lowerarm':'hand'}[b[:-2]]+b[-2:]];d=c-a;return ((P-a)@d)/(d@d)
armw=sum(w[:,bi[n]] for n in names if n[:-2] in('upperarm','uptwist','lowerarm','hand') or n.split('_')[0] in('index','middle','ring','pinky','thumb'))
handw=armw-sum(w[:,bi[b+s]] for b in('upperarm','uptwist','lowerarm') for s in('_l','_r'))
legw=sum(w[:,bi[b+s]] for b in('thigh','calf','foot','ball') for s in('_l','_r'))
left=V[:,0]>0
ta=np.where(left,along('upperarm_l',V),along('upperarm_r',V));tl=np.where(left,along('thigh_l',V),along('thigh_r',V))
far=np.where(left,V[:,0]-head['upperarm_l'][0],head['upperarm_r'][0]-V[:,0])
neck=head['neck_01'];hipY=head['thigh_l'][1]
# ---- clothes: a patch of the body, pushed out, relaxed until it hangs, hems cut straight
def garment(keep,off,floor,relax,hem=None,pull=None,soft=22):
    fs=[f for f in bf if all(keep[v] for v in f)]
    ids=sorted({v for f in fs for v in f});ix={v:i for i,v in enumerate(ids)};fs=[[ix[v] for v in f] for f in fs]
    ids=np.array(ids);B=V[ids].copy();N=BN[ids];nb=defaultdict(set);ed=defaultdict(int)
    for f in fs:
        for a,b in zip(f,f[1:]+f[:1]): nb[a].add(b);nb[b].add(a);ed[tuple(sorted((a,b)))]+=1
    rim=defaultdict(list)
    for (a,b),k in ed.items():
        if k==1: rim[a].append(b);rim[b].append(a)
    L0=[np.array(sorted(nb[i])) if i not in rim else np.array([i]) for i in range(len(ids))];S0=B.copy()
    for _ in range(soft): S0=S0+.6*(np.array([S0[l].mean(0) for l in L0])-S0)
    d=((S0-B)*N).sum(1);B=B+N*np.clip(d,np.where(V[ids][:,1]<hipY+.22,-.001,-.03),.03)[:,None]*(armw[ids]<.6)[:,None];N=normals(B,fs)
    P=B+N*off[ids][:,None]
    if hem: P=hem(ids,P,sorted(rim))
    L=[(np.array(sorted(nb[i])) if i not in rim else np.array(rim[i])) for i in range(len(ids))]
    for it in range(relax):
        Q=np.array([P[l].mean(0) for l in L]);P=P+.5*(Q-P)
        if pull is not None: P=P+pull(ids,P)/relax
        d=((P-B)*N).sum(1);need=np.maximum(floor[ids]-d,0);P+=N*need[:,None]
    for c in chest:
        I=[i for i in range(len(ids)) if np.linalg.norm(V[ids[i]]-c)<.062 and i not in rim]
        if not I: continue
        ii={v:i for i,v in enumerate(I)};A=np.zeros((len(I),len(I)));b=np.zeros((len(I),3))
        for v in I:
            for u in nb[v]:
                wt=1/max(np.linalg.norm(V[ids[u]]-V[ids[v]]),1e-4);A[ii[v],ii[v]]+=wt
                if u in ii: A[ii[v],ii[u]]-=wt
                else: b[ii[v]]+=wt*P[u]
        P[I]=np.linalg.solve(A,b)+N[I]*.004
    if hem: P=hem(ids,P,sorted(rim))
    # turn the edge in, so cloth has thickness
    n=len(P);r=sorted(rim);NN=normals(P,fs);inn={v:n+k for k,v in enumerate(r)}
    P=np.vstack([P,[P[v]-NN[v]*.006 for v in r]]);src=np.concatenate([ids,ids[r]])
    for f in list(fs):
        for a,b in zip(f,f[1:]+f[:1]):
            if ed[tuple(sorted((a,b)))]==1: fs.append([b,a,inn[a],inn[b]])
    return P,fs,src
y=V[:,1];front=V[:,2]
hemY=hipY-.055;SL=.56
collar=neck[1]+.012+np.clip((V[:,2]-neck[2])*-.45,-.055,.03)
shirt=(handw<.02)&(y>hemY-.012)&(y<collar+.004)&(legw<.985)&((armw<.5)|(ta<SL+.03))&~((armw>.4)&(ta>SL+.03))
def shem(ids,P,r):
    for i in r:
        v=ids[i]
        if armw[v]>.55 and ta[v]>.35:
            b='_l' if left[v] else '_r';a=head['upperarm'+b];d=head['lowerarm'+b]-a;t=((P[i]-a)@d)/(d@d);P[i]+=d*(SL-t)
        elif P[i][1]<hipY+.05: P[i][1]=hemY
    return P
loose=np.clip((neck[1]-.18-y)/.35,0,1)
offS=.010+.016*loose+np.where(armw>.5,.006*np.clip(ta/.5,0,1),0)
SP,SF,SI=garment(shirt,offS,.0055+.012*loose+np.where((armw>.5)&(ta>.2),.004,0),26,shem,soft=70)
ST=.60
waist=hipY+.02
short=(armw<.02)&(y<waist+.004)&((legw<.3)|(tl<ST+.03))&(y>.3)&(armw<.3)&~((legw>.3)&(tl>ST+.03))
def phem(ids,P,r):
    for i in r:
        v=ids[i]
        if P[i][1]<hipY-.08:
            b='_l' if left[v] else '_r';a=head['thigh'+b];d=head['calf'+b]-a;t=((P[i]-a)@d)/(d@d);P[i]+=d*(ST-t)
        else: P[i][1]=waist
    return P
dn=np.clip((waist-y)/.34,0,1)
PP,PF,PI=garment(short,.001+.026*dn,.0005+.0145*dn,30,phem,soft=40)
# ---- hair: raised scalp, found from the stubble in the skin texture
skin=Image.open(R+'young_lightskinned_female_diffuse2.png').convert('RGB').resize((1024,1024),Image.LANCZOS)
lum=np.asarray(skin.convert('L').filter(ImageFilter.GaussianBlur(5))).astype(float)
uvv=np.zeros((len(V),2));
for f in body:
    for v,t in f: uvv[v]=VT[t]
smp=lambda uv:lum[np.clip(((1-uv[:,1])*1024).astype(int),0,1023),np.clip((uv[:,0]*1024).astype(int),0,1023)]
hz=head['head'];eye=cube('joint-l-eye');eyr=cube('joint-r-eye')
az=np.degrees(np.arctan2(abs(V[:,0]),V[:,2]-(hz[2]+.012)));line=eye[1]+np.interp(az,[0,25,42,58,74,88,100,112,128,150,180],[.066,.066,.058,.050,.030,.012,.018,.014,-.022,-.052,-.060])
hh=np.where((y>eye[1]-.09)&(uvv[:,0]>.63),y-line,-1);earish=(abs(V[:,0])>.077)&(y<eye[1]+.028)&(V[:,2]>hz[2]-.03);hh[earish]=-1
HF=[f for f in bf if any(hh[v]>-.002 for v in f) and all(hh[v]>-.03 for v in f)]
ids=np.array(sorted({v for f in HF for v in f}));ix={v:i for i,v in enumerate(ids)};HF=[[ix[v] for v in f] for f in HF]
HP=V[ids]+BN[ids]*np.clip(hh[ids]*.42+.0002,-.003,.0125)[:,None];HI=ids
print('faces',len(SF),len(PF),len(HF))
# ---- body that shows: nothing under the clothes, inside the shoes or inside the mouth
inn=np.zeros(len(V),bool)
hideS=shirt&(y<collar-.012)&~((armw>.4)&(ta>SL-.10))&(y>hemY+.02);hideP=short&~((legw>.3)&(tl>ST-.10))&(y<waist)
hid=hideS|hideP|(y<.132)
mouth=np.zeros(len(V),bool)
keepF=[f for f in body if not all(hid[v] for v,_ in f) and not all(uvv[v][0]<.16 and .54<uvv[v][1]<.65 for v,_ in f) and not all(uvv[v][0]>.75 and uvv[v][1]<.145 for v,_ in f)]
# ---- shoes: smooth cross-sections along each foot, a sole and a sock
def shoe(sd):
    P=[];FF=[];mat=[];src=[]
    s='_l' if sd>0 else '_r';ft=[v for v in groups['body'] if y[v]<.10 and legw[v]>.5 and (V[v,0]>0)==(sd>0)];Q=V[ft]
    ank=head['foot'+s];ball=head['ball'+s];ax=tail['ball'+s]-ank;ax[1]=0;ax/=np.linalg.norm(ax);sx=np.array([ax[2],0,-ax[0]])
    t=(Q-ank)@ax;u=(Q-ank)@sx;z0,z1=t.min()-.010,t.max()+.014;n=26;m=20;rings=[]
    for k in range(n):
        q=k/(n-1);tt=z0+(z1-z0)*(.5-.5*np.cos(np.pi*q));win=abs(t-tt)<.02
        c=win&(Q[:,1]<.07)
        lo,hi=(u[c].min(),u[c].max()) if c.sum()>3 else (u[win].min(),u[win].max()) if win.any() else rings[-1][1:3];top=Q[win,1].max() if win.any() else .03
        rings.append([tt,lo,hi,top])
    G=np.array([[r[0],r[1],r[2],r[3]] for r in rings])
    from scipy.ndimage import gaussian_filter1d as gf
    G[:,1]=gf(G[:,1],1.6,mode='nearest')-.005;G[:,2]=gf(G[:,2],1.6,mode='nearest')+.005;G[:,3]=np.minimum(gf(G[:,3],1.3,mode='nearest')+.008,.098)
    e=lambda q:np.sqrt(np.clip(1-np.clip((q-.80)/.20,0,1)**2.4,0,1))*np.sqrt(np.clip(1-np.clip((.13-q)/.13,0,1)**2.4,0,1))
    base=len(P)
    for k,(tt,lo,hi,top) in enumerate(G):
        q=(tt-z0)/(z1-z0);wd=max(e(q),.001);c=(lo+hi)/2;hw=(hi-lo)/2*wd;toe=np.clip((q-.62)/.38,0,1);h=max(top*(1-.0*toe),.05)*(.55+.45*wd) if q>.5 else .098*(.80+.20*wd)
        for j in range(m+1):
            a=np.pi*j/m;ca,sa=np.cos(a),np.sin(a);x=np.sign(ca)*abs(ca)**.62*hw;yy=.022+(h-.022)*abs(sa)**.72
            if .10<q<.40: x*=1-.10*abs(sa)
            P.append(ank*[1,0,1]+ax*tt+sx*(c+x)+[0,yy+.012*toe**2,0]);mat.append(0);src.append((q,j/m))
    for k in range(n-1):
        for j in range(m): a=base+k*(m+1)+j;FF.append(([a,a+m+1,a+m+2,a+1],0))
    # sole
    b2=len(P);prof=[(.0,.985,.002),(.008,1.05,0),(.020,1.055,0),(.027,1.02,0)]
    for k,(tt,lo,hi,top) in enumerate(G):
        q=(tt-z0)/(z1-z0);wd=max(e(q),.001);c=(lo+hi)/2;hw=(hi-lo)/2*wd+.002;lift=.014*np.clip((q-.72)/.28,0,1)**2
        ring=[(-1,p) for p in prof[::-1]]+[(1,p) for p in prof]
        for sg,(yy,ww,_) in ring: P.append(ank*[1,0,1]+ax*tt+sx*(c+sg*hw*ww)+[0,yy+lift,0]);src.append(q)
    for k in range(n-1):
        for j in range(7): a=b2+k*8+j;FF.append(([a,a+1,a+9,a+8],1))
    # sock
    b3=len(P);
    for yy in(.07,.095,.125,.150):
        sl=[v for v in groups['body'] if abs(y[v]-yy)<.012 and legw[v]>.5 and (V[v,0]>0)==(sd>0)];c=V[sl].mean(0);rx=np.ptp((V[sl]-c)@sx)/2+.009;rz=np.ptp((V[sl]-c)@ax)/2+.009
        for j in range(18): a=2*np.pi*j/18;P.append([c[0],yy,c[2]]+sx*rx*np.cos(a)+ax*rz*np.sin(a));src.append(-yy)
    for k in range(3):
        for j in range(18): a=b3+k*18+j;b=b3+k*18+(j+1)%18;FF.append(([a,a+18,b+18,b],2))
    P=np.array(P);ww=np.zeros((len(P),len(names)))
    for i,p in enumerate(P):
        tb=(p-ank)@ax/((ball-ank)@ax);kk=np.clip((tb-.86)/.28,0,1)
        if p[1]>.085 and i>=b3: c=np.clip((p[1]-.085)/.05,0,1);ww[i,bi['calf'+s]]=c;ww[i,bi['foot'+s]]=1-c
        else: ww[i,bi['foot'+s]]=1-kk;ww[i,bi['ball'+s]]=kk
    return P,FF,ww,src
# ---- eyes
d=open(R+'th/avatars/mpfb.glb','rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);B0=20+n+8
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];T={5126:'f4',5123:'u2',5125:'u4',5121:'u1'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    return np.frombuffer(d,T,a['count']*c,B0+v['byteOffset']+a.get('byteOffset',0)).reshape(-1,c)
em=[m for m in j['meshes'] if m['name']=='high-poly'][0]['primitives'][0];EP=acc(em['attributes']['POSITION']).astype(float);EU=acc(em['attributes']['TEXCOORD_0']);EI=acc(em['indices']).reshape(-1,3).astype(int)
ea=np.asarray(Image.open(R+'brown_eye.png').convert('RGBA'));print('eye',ea.shape,ea[...,3].mean());al=ea[...,3][np.clip((EU[:,1]*ea.shape[0]).astype(int),0,ea.shape[0]-1),np.clip((EU[:,0]*ea.shape[1]).astype(int),0,ea.shape[1]-1)];EI=EI[(al[EI]>200).all(1)]
EY=np.zeros_like(EP)
for sd,c in((1,groups['helper-l-eye']),(-1,groups['helper-r-eye'])):
    m=EP[:,0]*sd>0;a=EP[m];tc=V[c];ce=(tc.max(0)+tc.min(0))/2;r=np.ptp(tc,0).max()/2;ca=(a.max(0)+a.min(0))/2;ra=np.ptp(a,0)[:2].max()/2;EY[m]=ce+(a-ca)*r/ra*.985
# ---- skin: brown tone, brows, a little colour variation; blank where clothes cover it
S=np.asarray(skin).astype(float)/255;Y=S@[.3,.59,.11];tone=np.array([.515,.335,.232]);k=(Y/.66)[...,None]
C=tone*np.clip(k,.25,1.5)**1.12;ch=S-Y[...,None];C+=ch*np.array([.55,.45,.45])*.62-np.array([.055,.012,-.012])*.62
SZ=1024;pos=np.full((SZ,SZ,3),np.nan)
hs=[f for f in body if all(y[v]>eye[1]-.14 for v,_ in f) and uvv[f[0][0]][0]>.63]
for f in hs:
    for a in range(1,len(f)-1):
        t=[f[0],f[a],f[a+1]];q=np.array([[VT[x][0]*SZ,(1-VT[x][1])*SZ] for _,x in t]);p=V[[x for x,_ in t]]
        x0,y0=np.floor(q.min(0)).astype(int);x1,y1=np.ceil(q.max(0)).astype(int);xx,yy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));den=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
        if abs(den)<1e-9: continue
        l0=((q[1,1]-q[2,1])*(xx+.5-q[2,0])+(q[2,0]-q[1,0])*(yy+.5-q[2,1]))/den;l1=((q[2,1]-q[0,1])*(xx+.5-q[2,0])+(q[0,0]-q[2,0])*(yy+.5-q[2,1]))/den;l2=1-l0-l1
        ok=(l0>=-.03)&(l1>=-.03)&(l2>=-.03)&(xx>=0)&(yy>=0)&(xx<SZ)&(yy<SZ);pos[yy[ok],xx[ok]]=l0[ok][:,None]*p[0]+l1[ok][:,None]*p[1]+l2[ok][:,None]*p[2]
lift=np.zeros((SZ,SZ))
for c in(eye,eyr): lift=np.maximum(lift,np.nan_to_num(np.exp(-(((pos[...,0]-c[0])/.030)**2+((pos[...,1]-c[1])/.020)**2)*1.2)*(pos[...,2]>c[2]-.03)))
Yb=np.asarray(Image.fromarray((Y*255).astype('u1')).filter(ImageFilter.GaussianBlur(9))).astype(float)/255;Yn=Y+(np.maximum(Y,.52)-Y)*lift*.85
C=C*(np.clip(Yn/.66,.25,1.5)**1.12/np.clip(k[...,0],.25,1.5)**1.12)[...,None]
rng=np.random.default_rng(4);nz=np.asarray(Image.fromarray((rng.random((SZ,SZ))*255).astype('u1')).filter(ImageFilter.GaussianBlur(.7))).astype(float)/255-.5
for c in(eye,eyr):
    X=(pos[...,0]-c[0])*np.sign(c[0]);Yy=pos[...,1]-c[1];mid=.0172+.0028*np.sin(np.clip((X+.018)/.045,0,1)*np.pi)-.10*np.clip(X-.012,0,1);th=.0036*np.clip((X+.021)/.006,0,1)*np.clip((.027-X)/.018,0,1);th[th<.0011]=0
    m=np.clip(1-abs(Yy-mid)/np.maximum(th,1e-4),0,1)*(pos[...,2]>c[2]-.02);m=np.nan_to_num(m)*(th>0);m=np.clip(m*1.7*(1+nz*1.4),0,.80);C=C*(1-m[...,None])+np.array([.075,.05,.04])*m[...,None]
PZ=np.nan_to_num(pos,nan=-9);azt=np.degrees(np.arctan2(abs(PZ[...,0]),PZ[...,2]-(hz[2]+.012)));lt=eye[1]+np.interp(azt,[0,25,42,58,74,88,100,112,128,150,180],[.066,.066,.058,.050,.030,.012,.018,.014,-.022,-.052,-.060]);hm=np.clip((PZ[...,1]-lt+.007)/.010,0,1)*(PZ[...,1]>0);
hm*=~((abs(pos[...,0])>.074)&(pos[...,1]<eye[1]+.03)&(pos[...,2]>hz[2]-.03));C=C*(1-.85*hm[...,None])+np.array([.055,.042,.038])*.85*hm[...,None]
C[int(.25*SZ):int(.78*SZ),:int(.14*SZ)]=tone;yy,xx=np.mgrid[0:SZ,0:SZ]/SZ
flat=(xx<.66)&(yy>.27)&(yy<.50);C[flat]=tone;C[int(.62*SZ):int(.84*SZ),int(.25*SZ):int(.45*SZ)]=tone
C[int(.84*SZ):,int(.74*SZ):]=tone
Image.fromarray((np.clip(C,0,1)*255).astype('u1')).save(R+'out/skin.png')
from PIL import ImageDraw
K=4;sh=Image.new('RGB',(256*K,128*K),(236,238,242));d2=ImageDraw.Draw(sh);px=lambda q,j:(q*256*K,j*128*K)
d2.polygon([px(*p) for p in((0,0),(.17,0),(.20,.5),(.17,1),(0,1))],fill=(28,44,96))
for sg in(0,1):
    f=lambda j:j if not sg else 1-j
    d2.polygon([px(*p) for p in((.30,f(0)),(.50,f(0)),(.60,f(.22)),(.52,f(.36)),(.44,f(.36)),(.42,f(.20)))],fill=(28,44,96))
    d2.line([px(*p) for p in((.24,f(.40)),(.42,f(.385)),(.66,f(.40)))],fill=(190,195,206),width=2*K)
d2.polygon([px(*p) for p in((.26,.41),(.67,.43),(.70,.5),(.67,.57),(.26,.59))],fill=(214,218,227))
for q in np.linspace(.33,.65,6): d2.line([px(q,.405),px(q+.012,.5),px(q,.595)],fill=(250,251,253),width=5*K);d2.line([px(q+.018,.42),px(q+.03,.5),px(q+.018,.58)],fill=(168,174,188),width=K)
d2.line([px(.76+.07*(1-abs(2*t-1)**1.6)*-1+.05,t) for t in np.linspace(0,1,40)],fill=(186,191,203),width=int(1.6*K))
sh.resize((256,128),Image.LANCZOS).save(R+'out/shoe.png')
e0=np.asarray(Image.open(R+'brown_eye.png').convert('RGB').resize((256,256),Image.LANCZOS)).astype(float)/255;sat=(e0.max(2)-e0.min(2))/np.maximum(e0.max(2),.01);q=np.clip((sat-.35)/.2,0,1)[...,None];g0=(e0@[.4,.4,.2])[...,None];Image.fromarray((np.clip(e0*.88*(1-q)+q*g0*np.array([.95,.58,.36]),0,1)*255).astype('u1')).save(R+'out/eye.png')
# ---- write GLB
bufs=b'';views=[];accs=[]
def add(a,t,tgt=None,mm=False):
    global bufs
    a=np.ascontiguousarray(a);b=a.tobytes();views.append({'buffer':0,'byteOffset':len(bufs),'byteLength':len(b),**({'target':tgt} if tgt else {})});bufs+=b+b'\0'*(-len(b)%4)
    c={'float32':5126,'uint16':5123,'uint32':5125,'uint8':5121}[a.dtype.name];accs.append({'bufferView':len(views)-1,'componentType':c,'count':len(a),'type':t,**({'min':a.min(0).tolist(),'max':a.max(0).tolist()} if mm else {})});return len(accs)-1
meshes=[]
def mesh(name,P,faces,ww,mat,uv=None,N=None,col=None):
    P=np.asarray(P);tri=[(f[0],f[k],f[k+1]) for f in faces for k in range(1,len(f)-1)];tri=np.array(tri)
    N=normals(P,faces) if N is None else N;o=np.argsort(-ww,1)[:,:4];q=np.take_along_axis(ww,o,1);q/=np.maximum(q.sum(1),1e-9)[:,None]
    at={'POSITION':add(P.astype('f4'),'VEC3',34962,True),'NORMAL':add(N.astype('f4'),'VEC3',34962),'JOINTS_0':add(o.astype('u1'),'VEC4',34962),'WEIGHTS_0':add(q.astype('f4'),'VEC4',34962)}
    if uv is not None: at['TEXCOORD_0']=add(np.asarray(uv).astype('f4'),'VEC2',34962)
    if col is not None: at['COLOR_0']=add(np.asarray(col).astype('f4'),'VEC4',34962)
    meshes.append({'name':name,'primitives':[{'attributes':at,'indices':add(tri.astype('u4').ravel(),'SCALAR',34963),'material':mat}]});print(name,len(P),len(tri))
key={};P=[];U=[];Ns=[];ws=[];fs=[]
for f in keepF:
    r=[]
    for v,t in f:
        if (v,t) not in key: key[v,t]=len(P);P.append(V[v]);U.append([VT[t][0],1-VT[t][1]]);Ns.append(BN[v]);ws.append(w[v])
        r.append(key[v,t])
    fs.append(r)
mesh('body',P,fs,np.array(ws),0,U,np.array(Ns))
cyl=lambda P:np.c_[P[:,0]*1.2+P[:,2]*.8,P[:,1]*1.2+P[:,2]*.3]

def easy(P,fs,ww,n): # cloth bends more gently than skin
    nb=defaultdict(set);same=defaultdict(list)
    for f in fs:
        for a,b in zip(f,f[1:]+f[:1]): nb[a].add(b);nb[b].add(a)
    L=[np.array(sorted(nb[i])) if nb[i] else np.array([i]) for i in range(len(P))]
    for _ in range(n): ww=.5*ww+.5*np.array([ww[l].mean(0) for l in L])
    return ww
mesh('shirt',SP,SF,easy(SP,SF,w[SI],14),1,cyl(SP));mesh('shorts',PP,PF,easy(PP,PF,w[PI],8),2,cyl(PP));
SH=10;hp=[];hf=[];hu=[];hc=[];B0h=V[ids];Nh=BN[ids];tk=np.clip(hh[ids]*.42,0,.0125);qv=(B0h-hz-[0,.06,0]);qv/=np.linalg.norm(qv,axis=1)[:,None];oc=qv/abs(qv).sum(1)[:,None];ouv=np.where(oc[:,1:2]>=0,oc[:,[0,2]],(1-abs(oc[:,[2,0]]))*np.where(oc[:,[0,2]]>=0,1,-1))
for i in range(SH):
    h=(i+1)/SH;o=len(B0h)*i;hp.append(B0h+Nh*(tk*h+.0004)[:,None]);hf+=[[v+o for v in f] for f in HF];hu.append(ouv*7);hc.append(np.c_[np.repeat([[.35+.65*h]*3],len(B0h),0),np.clip((hh[ids]+.004)/.012,0,1)*(1.05-.62*h**1.6)])
mesh('hair',np.vstack(hp),hf,np.vstack([w[HI]]*SH),3,np.vstack(hu),np.vstack([Nh]*SH),np.vstack(hc))
ew=np.zeros((len(EY),len(names)));ew[:,bi['head']]=1;mesh('eyes',EY,EI.tolist(),ew,4,EU)
for q,(nm,mt) in enumerate((('shoe',5),('sole',6),('sock',7))):
    A=[];Fq=[];Wq=[];Uq=[]
    for sd in(1,-1):
        P,FF,ww,us=shoe(sd);f=[x for x,m in FF if m==q];u=sorted({i for x in f for i in x});ix={v:i+sum(map(len,A)) for i,v in enumerate(u)};f=[[ix[i] for i in x] for x in f]
        A.append(P[u]);Wq.append(ww[u]);Uq+=[us[i] for i in u];
        Fq+=[x[::-1] for x in f] if (sd<0) else f
    A=np.vstack(A);N=normals(A,Fq);c=A.mean(0)
    for sd in(1,-1): # face outwards
        m=A[:,0]*sd>0;ce=A[m].mean(0)
        if ((A[m]-ce)*N[m]).sum()<0: Fq=[x[::-1] if m[x[0]] else x for x in Fq];N[m]*=-1
    kk=defaultdict(list);[kk[tuple(np.round(p,4))].append(i) for i,p in enumerate(A)]
    for l in kk.values(): v=N[l].sum(0);N[l]=v/max(np.linalg.norm(v),1e-9)
    mesh(nm,A,Fq,np.vstack(Wq),mt,np.array(Uq) if q==0 else None,N)
nodes=[];kids=defaultdict(list)
for n in names:
    p=rig[n].get('parent');p=p if p in bi else None;nodes.append({'name':n,'translation':(head[n]-(head[p] if p else 0)).tolist()})
    if p: kids[bi[p]].append(bi[n])
for k,l in kids.items(): nodes[k]['children']=l
ibm=np.array([[1,0,0,0,0,1,0,0,0,0,1,0,*(-head[n]),1] for n in names],'f4')
nb=len(names);skinI=add(ibm,'MAT4');roots=[bi[n] for n in names if rig[n].get('parent') not in bi]
for i,m in enumerate(meshes): nodes.append({'name':m['name'],'mesh':i,'skin':0})
imgs=[]
for f in('skin','eye','shoe'):
    b=io.BytesIO();Image.open(R+f'out/{f}.png').save(b,'WEBP',quality=88);b=b.getvalue();views.append({'buffer':0,'byteOffset':len(bufs),'byteLength':len(b)});bufs+=b+b'\0'*(-len(b)%4);imgs.append({'bufferView':len(views)-1,'mimeType':'image/webp','name':f});print(f,len(b))
M=lambda n,c,r,t=None:{'name':n,'pbrMetallicRoughness':{'baseColorFactor':[*c,1],'metallicFactor':0,'roughnessFactor':r,**({'baseColorTexture':{'index':t}} if t is not None else {})}}
G={'asset':{'version':'2.0','generator':'Rungs build.py; body, rig and skin from MakeHuman/MPFB, CC0'},'extensionsUsed':['EXT_texture_webp'],'scene':0,'scenes':[{'nodes':roots+list(range(nb,len(nodes)))}],'nodes':nodes,'meshes':meshes,'skins':[{'joints':list(range(nb)),'inverseBindMatrices':skinI}],'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':len(bufs)}],'images':imgs,'textures':[{'extensions':{'EXT_texture_webp':{'source':i}}} for i in range(3)],
 'materials':[M('skin',(1,1,1),.55,0),M('shirt',(.86,.52,.012),.9),M('shorts',(.035,.05,.12),.8),M('hair',(.018,.013,.011),.9),M('eye',(1,1,1),.15,1),M('shoe',(1,1,1),.6,2),M('sole',(.95,.95,.97),.5),M('sock',(.8,.82,.86),.9)]}
js=json.dumps(G,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(R+'out/athlete.glb','wb').write(struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(bufs))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(bufs),b'BIN\0')+bufs)
json.dump({'head':{n:head[n].tolist() for n in names},'tail':{n:tail[n].tolist() for n in names},'parent':{n:rig[n].get('parent') for n in names}},open(R+'out/rig.json','w'))
