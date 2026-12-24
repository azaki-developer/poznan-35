"""Writes docs/data/world.json + ground.json. JS axes: x east, z south (px y), y up; origin (1345,690), 60 m a.s.l."""
from ground import *
from net import G,route,ln
import json,sys,collections,base64
from scipy.ndimage import maximum_filter
from scipy.spatial import cKDTree
OUT=sys.argv[1]; OX,OY,OZ=1345,690,60; R1=lambda v:round(float(v),1); R2=lambda v:round(float(v),2)
def xz(p): return [R2(p[0]-OX),R2(p[1]-OY)]
def h(x,y,low=None): return H(np.array([x]),np.array([y]),None if low is None else np.array([low]))[0]-OZ
W_={}
# ---------------------------------------------------------------- ground
d=pickle.load(open('ground.pkl','rb')); T,Mt,Lo=d['tri'],d['mat'],d['low']
dk=[]; isl=unary_union(polys(lambda t:t.get('area:highway')=='traffic_island')); x0_,_,x1_,_=BR.bounds
walks=intersection(BR,unary_union([box(x0_,760,x1_,776.4),box(x0_,809.4,x1_,830)])); med=intersection(BR,unary_union([isl,box(x0_,788.2,x1_,790.4)])).difference(walks)
for m,g in((PAVE,walks),(CONC,med),(ASPH,BR.difference(walks).difference(med))): dk+=[(m,s) for s in flat(g) if s.area>.05]
DT=[];DM=[]
for m,s in dk:
    for t in get_parts(cdt(shapely.segmentize(s,6))): DT.append(shapely.get_coordinates(t)[:3]);DM.append(m)
DT=np.array(DT);DM=np.array(DM); nG=len(T); T=np.concatenate([T,DT]);Mt=np.concatenate([Mt,DM]);Lo=np.concatenate([Lo,np.zeros(len(DT),bool)]);Dk=np.arange(len(T))>=nG
# orientation: want counter-clockwise seen from above (y up, z south): cross>0 in px (x right, y down) means clockwise on screen
a=(T[:,1,0]-T[:,0,0])*(T[:,2,1]-T[:,0,1])-(T[:,1,1]-T[:,0,1])*(T[:,2,0]-T[:,0,0]); T[a>0]=T[a>0][:,::-1]
P=T.reshape(-1,2); m3=np.repeat(Mt,3); l3=np.repeat(Lo,3); d3=np.repeat(Dk,3)
def hh(x,y): 
    z=np.where(d3,street(x,y),H(x,y,l3)); return np.where(l3&(m3==BALLAST),Z_TRACK,z)
z=hh(P[:,0],P[:,1]); e=.8
nx_=-(hh(P[:,0]+e,P[:,1])-hh(P[:,0]-e,P[:,1]))/(2*e); ny_=-(hh(P[:,0],P[:,1]+e)-hh(P[:,0],P[:,1]-e))/(2*e)
nl=np.sqrt(nx_**2+ny_**2+1); nx_/=nl; ny_/=nl
CH=110; cx=T[:,:,0].mean(1);cy=T[:,:,1].mean(1); cid=((cx-WORLD[0])//CH).astype(int)*100+((cy-WORLD[1])//CH).astype(int)
blob=[];chunks=[];off=0
for c in np.unique(cid):
    f=np.where(cid==c)[0]; vi=(f[:,None]*3+np.arange(3)).ravel()
    K=np.stack([np.round((P[vi,0]-WORLD[0])*60),np.round((P[vi,1]-WORLD[1])*60),np.round((z[vi]-OZ+5)*1000),np.round(nx_[vi]*127),np.round(ny_[vi]*127),m3[vi]],1).astype(int)
    u,inv=np.unique(K,axis=0,return_inverse=True); inv=inv.ravel(); assert len(u)<65536
    b=b''.join([u[:,0].astype('<u2').tobytes(),u[:,1].astype('<u2').tobytes(),u[:,2].clip(0,65535).astype('<u2').tobytes(),inv.astype('<u2').tobytes(),u[:,3].astype('i1').tobytes(),u[:,4].astype('i1').tobytes(),u[:,5].astype('u1').tobytes()])
    b+=b'\0'*(len(b)%2); chunks.append([off,len(u),len(inv)]);blob.append(b);off+=len(b)
W_['ground']=dict(x0=WORLD[0]-OX,z0=WORLD[1]-OY,chunks=chunks)
# ---------------------------------------------------------------- 1 m grids of the play area
GX0,GY0,GX1,GY1=1150,520,1550,900; X,Y=np.meshgrid(np.arange(GX0,GX1)+.5,np.arange(GY0,GY1)+.5); n=X.size
F=shapely.polygons([np.vstack([t,t[:1]]) for t in T[:nG]]);tr_=STRtree(F);qi,ti=tr_.query(shapely.points(X.ravel(),Y.ravel()),predicate='intersects')
gc=np.full(n,255,'u1');gc[qi]=Mt[:nG][ti]; inB=shapely.contains_xy(BR.buffer(6),X.ravel(),Y.ravel()); gc[inB]=254
hz=np.where(shapely.contains_xy(BR,X,Y),street(X,Y),H(X,Y))-OZ
MG=70; X2,Y2=np.meshgrid(np.arange(GX0-MG,GX1+MG)+.5,np.arange(GY0-MG,GY1+MG)+.5); top=H(X2,Y2)
# ---------------------------------------------------------------- buildings
dsm=rd('DSM_bldg.tif'); B=[]; used=[]
def stats(p):
    c=shapely.get_coordinates(p);x0,y0=np.floor(c.min(0)).astype(int);x1,y1=np.ceil(c.max(0)).astype(int);x,y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
    q=p.buffer(-.9);q=p if q.is_empty else q; k=shapely.contains_xy(q,x,y); k=k if k.sum()>2 else shapely.contains_xy(p,x,y)
    if k.sum()<1: return 0,0,0,H(*p.centroid.coords[0])[()]
    a=dsm[(y[k]-gy0).astype(int).clip(0,dsm.shape[0]-1),(x[k]-gx0).astype(int).clip(0,dsm.shape[1]-1)]; g=H(x[k],y[k]); return (*np.percentile(a-g,[12,50,92]),float(np.percentile(g,20)))
cnt=collections.Counter()
for i,t,p in BUILD:
    if not p.intersects(wb) or p.area<14: continue
    p=max(flat(p),key=lambda q:q.area); p=p.simplify(.35 if p.intersects(cb) else .8); bt=t.get('building'); lv=t.get('building:levels'); lv=int(float(lv.split(';')[0].replace(',','.'))) if lv and lv[0].isdigit() else 0
    a12,a50,a92,base=stats(p); A=p.area; name=t.get('name') or ''; rect=A/p.minimum_rotated_rectangle.area
    small=bt in('garage','garages','shed','service','greenhouse') or A<45
    if a50<2.3: a12=a50=a92=(lv*3.05+.5) if lv else 2.8 if small else 4
    if lv and a50<.72*lv*3: a12=a50=a92=lv*3.05+.6
    pitched=(a92-a12)>1.7 and a92<14 and A<650 and bt not in('retail','commercial') and not small
    H0=a50; fl=max(1,round((a12 if pitched else a50)/3.0))
    if 'Jagienka' in name or 'Zbyszko' in name: st='dorm'
    elif bt=='dormitory': st='dorm11' if a50>20 else 'slab'
    elif i in(1271279875,1271279876,1120518117,1120518118): st='new'
    elif i in(82630600,1219994225,1219994226): st='modern'
    elif i==1159842193: st='market'
    elif i in(34093512,): st='school'
    elif bt=='church': st='church'
    elif small: st='garage'
    elif bt in('retail','commercial') and a50<9: st='shop'
    elif bt=='office' or bt in('school','kindergarten','public'): st='office' if a50<9 or bt=='office' else 'school'
    elif a50>24: st='tower'
    elif bt=='apartments' or a50>12: st='slab'
    elif A<420 and a50<13: st='house'
    else: st='shop' if a50<6 else 'office'
    cnt[st]+=1
    ring=[xz(q) for q in p.exterior.coords[:-1]]
    if p.exterior.is_ccw: ring=ring[::-1]
    r=dict(p=[v for q in ring for v in q],b=R2(base-OZ),h=R1(H0),f=max(1,lv if lv and abs(lv*3-H0)<lv*.9+1.5 else fl),s=st,i=i%9973)
    if not p.intersects(cb): r['o']=1
    if a92-a50>2.2 and A>500 and not pitched and st not in('dorm',): r['u']=R1(a92-a50)
    if pitched and st in('house','slab','office','school','church'):
        ev=max(2.6,min(a12,a50)-.2) ; rg=max(a92+.5,ev+2.2); r['h']=R1(ev); r['f']=max(1,round(ev/2.9)); r['r']=R1(rg-ev)
        if rect>.86: 
            mr=p.minimum_rotated_rectangle; c=list(mr.exterior.coords)[:4]
            if np.hypot(c[0][0]-c[1][0],c[0][1]-c[1][1])<np.hypot(c[1][0]-c[2][0],c[1][1]-c[2][1]): c=c[1:]+c[:1]
            r['g']=[v for q in c for v in xz(q)]
        else:
            k=min(3.2,np.sqrt(A)*.22); I=p.buffer(-k,join_style=2); o=p.buffer(.4,join_style=2); ring2=o.difference(I) if not I.is_empty else o
            rt=[]
            for s,flag in((ring2,None),(I,1)):
                for q in flat(s):
                    for t3 in get_parts(cdt(q)):
                        c=shapely.get_coordinates(t3)[:3]; ar=(c[1,0]-c[0,0])*(c[2,1]-c[0,1])-(c[1,1]-c[0,1])*(c[2,0]-c[0,0]); c=c[::-1] if ar>0 else c
                        for q3 in c: rt+=xz(q3)+[1 if (flag or (not I.is_empty and I.distance(Point(q3))<.05)) else 0]
            r['t']=rt
    elif pitched: r['h']=R1(a50)
    B.append(r); used.append(p)
    k=shapely.contains_xy(p,X2,Y2); top[k]=np.maximum(top[k],base+(r['h']+r.get('r',0)*.5))
for i,t,g,cl in W:
    if t.get('building')=='construction' and cl and ok(Polygon(g)).intersects(cb):
        p=ok(Polygon(g)).simplify(.4); ring=[xz(q) for q in p.exterior.coords[:-1]]; ring=ring[::-1] if p.exterior.is_ccw else ring; base=float(np.percentile(H(*np.array(p.exterior.coords).T),30))
        B.append(dict(p=[v for q in ring for v in q],b=R2(base-OZ),h=15.2,f=5,s='frame',i=i%9973)); used.append(p); top[shapely.contains_xy(p,X2,Y2)]=base+15; print('frame',p.area)
W_['b']=B; print('buildings',len(B),dict(cnt))
# ---------------------------------------------------------------- trees
cd=rd('CDSM.tif'); dc=np.where(cd>40,cd-dem,cd) if np.median(cd[cd>0])>40 else cd; dc=np.clip(dc,0,40); print('canopy max',dc.max())
sm=gaussian_filter(dc,1.0); pk=(sm==maximum_filter(sm,size=5))&(dc>2.6); py,px=np.nonzero(pk); tx,ty,th=px+gx0+.5,py+gy0+.5,dc[py,px]
bt=STRtree(used); pts=shapely.points(tx,ty); hit=np.zeros(len(pts),bool); hit[bt.query(pts,predicate='dwithin',distance=.8)[0]]=True
grd=STRtree(F); mt=np.full(len(pts),-1); q0,q1=grd.query(pts,predicate='intersects'); mt[q0]=Mt[:nG][q1]
inW=(tx>WORLD[0]+3)&(tx<WORLD[2]-3)&(ty>WORLD[1]+3)&(ty<WORLD[3]-3); k=inW&~hit&(mt>=0)&~np.isin(mt,[ASPH,BALLAST,PLAT,PITCH,TARTAN]); tx,ty,th=tx[k],ty[k],th[k]
tk=cKDTree(np.c_[tx,ty]); yy,xx=np.nonzero(dc>2); dd,ii=tk.query(np.c_[xx+gx0+.5,yy+gy0+.5],distance_upper_bound=7); ar=np.bincount(ii[np.isfinite(dd)],minlength=len(tx)); rad=np.sqrt(ar/np.pi).clip(1,6.5)
order=np.argsort(-th); keep=[]; core_=(tx>CORE[0])&(tx<CORE[2])&(ty>CORE[1])&(ty<CORE[3]); cell=collections.defaultdict(list)
for j in order:
    s=(2.6 if core_[j] else 5.2)+.25*rad[j]; g=(int(tx[j]//8),int(ty[j]//8)); okk=True
    for a in(-1,0,1):
        for b in(-1,0,1):
            for q in cell[(g[0]+a,g[1]+b)]:
                if (tx[q]-tx[j])**2+(ty[q]-ty[j])**2<max(s,.62*rad[q])**2: okk=False
    if okk and (core_[j] or th[j]>4.5): keep.append(j);cell[g].append(j)
tr=[]
for j in keep: tr+= [R1(tx[j]-OX),R1(ty[j]-OY),R1(h(tx[j],ty[j])),R1(th[j]),R1(max(rad[j],th[j]*.17,1.1)),int(core_[j])]
# young trees that OSM knows and the height model misses
kt=cKDTree(np.c_[tx[keep],ty[keep]]); extra=0
for i,t,q in ND:
    if t.get('natural')=='tree' and CORE[0]<q[0]<CORE[2] and CORE[1]<q[1]<CORE[3] and kt.query(q)[0]>2.4: tr+=[R1(q[0]-OX),R1(q[1]-OY),R1(h(*q)),3.6,1.2,1];extra+=1
W_['t']=tr; print('trees',len(tr)//6,'core',int(core_[keep].sum()),'young',extra)
# ---------------------------------------------------------------- small things
def pl(g,step=6):
    l=LineString(g); l=l.segmentize(step); return [v for q in l.coords for v in (*xz(q),R2(h(*q)))]
def bar(k): return [(LineString(g),t) for i,t,g,cl in W if t.get('barrier')==k and LineString(g).intersects(cb)]
W_['lamp']=[v for i,t,q in ND if t.get('highway')=='street_lamp' and cb.contains(Point(q)) for v in(*xz(q),R2(h(*q)))]
W_['bench']=[v for i,t,q in ND if t.get('amenity')=='bench' and cb.contains(Point(q)) for v in(*xz(q),R2(h(*q)),float(t.get('direction',0)) if str(t.get('direction','0')).replace('.','').isdigit() else 0)]
W_['bin']=[v for i,t,q in ND if t.get('amenity')=='waste_basket' and cb.contains(Point(q)) for v in(*xz(q),R2(h(*q)))]
W_['sig']=[v for i,t,q in ND if t.get('highway')=='traffic_signals' and cb.contains(Point(q)) for v in(*xz(q),R2(h(*q)))]
W_['fence']=[pl(l.simplify(.3).coords,8) for l,t in bar('fence') if l.length>6]
W_['hedge']=[pl(l.simplify(.3).coords,5) for l,t in bar('hedge')]
rw=[]
for l,t in bar('retaining_wall')+bar('wall'):
    l=l.simplify(.2).segmentize(3); c=np.array(l.coords); 
    if l.length<2: continue
    n=np.gradient(c,axis=0); n=np.c_[-n[:,1],n[:,0]]/np.maximum(1e-6,np.hypot(n[:,0],n[:,1]))[:,None]
    s=[H(c[:,0]+n[:,0]*k,c[:,1]+n[:,1]*k) for k in(-1.8,-1,0,1,1.8)]; hi,lo=np.max(s,0)-OZ,np.min(s,0)-OZ
    rw.append([v for q,a,b in zip(c,lo,hi) for v in(*xz(q),R2(a),R2(b))])
W_['wall']=rw
sh=[p for p in polys(lambda t:t.get('amenity')=='shelter') if p.intersects(cb)]
W_['shelter']=[]
for p in sh:
    m=p.minimum_rotated_rectangle; c=np.array(m.exterior.coords)[:4]; e1,e2=c[1]-c[0],c[2]-c[1]
    if np.hypot(*e1)<np.hypot(*e2): e1,e2=e2,e1
    q=m.centroid; W_['shelter'].append([*xz(q.coords[0]),R2(h(q.x,q.y) if not BR.contains(q) else street(q.x,q.y)-OZ),R2(np.hypot(*e1)),R2(np.hypot(*e2)),R2(np.degrees(np.arctan2(e1[1],e1[0])))])
print('lamps',len(W_['lamp'])//3,'fences',len(W_['fence']),'walls',len(rw),'shelters',len(sh))
# zebra crossings: footway=crossing pieces over car roads
road_u=unary_union(road); zb=[]
for i,t,g,cl in W:
    if t.get('footway')=='crossing' or t.get('path')=='crossing' or t.get('cycleway')=='crossing':
        l=LineString(g)
        if l.intersects(cb) and t.get('cycleway')!='crossing':
            q=l.intersection(road_u); q=max(flat2,key=lambda s:s.length) if (flat2:=[s for s in getattr(q,'geoms',[q]) if s.geom_type=='LineString']) else None
            if q is not None and q.length>4:
                a,b=q.coords[0],q.coords[-1]; zb.append([*xz(a),R2(h(*a)),*xz(b),R2(h(*b))])
W_['zebra']=zb; print('zebras',len(zb))
# parked cars
pk=[]; PKP=[p for p in polys(lambda t:t.get('amenity')=='parking' and t.get('parking') not in('underground','multi-storey')) if p.intersects(cb)]
rng=np.random.default_rng(4); blocks=unary_union([p.buffer(1) for p in used]); aisle=unary_union([l.buffer(2.4) for l,t in lines(lambda t:t.get('highway') in('service','residential'))])
for p in PKP:
    for s in flat(p):
        m=s.minimum_rotated_rectangle;c=np.array(m.exterior.coords)[:4];e1,e2=c[1]-c[0],c[2]-c[1];o=c[0]
        if np.hypot(*e1)<np.hypot(*e2): o=c[1];e1,e2=e2,-e1
        LL_,WW=np.hypot(*e1),np.hypot(*e2);u,v=e1/LL_,e2/WW
        if WW<3.6: rows=[(WW/2,0,5.8)]
        elif WW<9: rows=[(WW/2,90,2.9)]
        else: rows=[(w0,90,2.9) for w0 in np.arange(3,WW-2,8.2 if WW<40 else 7.6)]
        for w0,ang,st in rows:
            for a in np.arange(st/2+.4,LL_-st/2,st):
                q=o+u*a+v*w0
                if rng.random()<.26: continue
                th_=np.degrees(np.arctan2(u[1],u[0]))+ang; bx=shapely.affinity.rotate(box(q[0]-2.3,q[1]-1,q[0]+2.3,q[1]+1),th_)
                if s.contains(bx) and not bx.intersects(blocks) and not (ang and bx.intersects(aisle)): pk+=[*xz(q),R2(h(*q)),round(th_)%360]
W_['parked']=pk; print('parked',len(pk)//4)
# ---------------------------------------------------------------- lines for vehicles
def way(i): return next([tuple(p) for p in g] for j,t,g,c in W if j==i)
def join(ids,end=None):
    out=way(ids[0])
    if len(ids)>1:
        n=way(ids[1]); dd=lambda p:min(np.hypot(p[0]-n[0][0],p[1]-n[0][1]),np.hypot(p[0]-n[-1][0],p[1]-n[-1][1]))
        if dd(out[0])<dd(out[-1]): out=out[::-1]
    for i in ids[1:]:
        g=way(i)
        if np.hypot(out[-1][0]-g[0][0],out[-1][1]-g[0][1])>np.hypot(out[-1][0]-g[-1][0],out[-1][1]-g[-1][1]): g=g[::-1]
        if np.hypot(out[-1][0]-g[0][0],out[-1][1]-g[0][1])>3: print('gap',ids,i,out[-1],g[0])
        out+=g[1:]
    return out
def lane(pts,off,clip=wb,step=4,zf=None):
    l=LineString(pts); l=l.intersection(clip); l=max(flat3,key=lambda s:s.length) if (flat3:=[s for s in getattr(l,'geoms',[l])]) else l
    if LineString(pts).project(Point(l.coords[0]))>LineString(pts).project(Point(l.coords[-1])): l=l.reverse()
    if off: l=l.offset_curve(off,join_style=1)
    n=int(l.length//step); c=np.array([l.interpolate(k*l.length/n).coords[0] for k in range(n+1)]); zz=street(c[:,0],c[:,1]) if zf=='s' else H(c[:,0],c[:,1])
    if zf!='tram':
        dkk=shapely.contains_xy(BR,c[:,0],c[:,1]); zz=np.where(dkk,street(c[:,0],c[:,1]),zz)
    else: zz=np.where((c[:,1]>765)&(c[:,1]<822),Z_TRACK,samp(demL,c[:,0],c[:,1])); 
    zz=np.convolve(np.pad(zz,2,'edge'),np.ones(5)/5,'valid')
    return [v for q,a in zip(c,zz) for v in(*xz(q),R2(a-OZ))]
pia=join([23619223,23752285,293095907]); # north > south
sb=join([293095902,293095899,293095896,293095901,36385493,293095900,210025338]); nb=join([330053455,293095903,293095897,36385489,210025339,293095898,293095895])
wbd=join([31797356,293095910,293095912,293095911,210025344,293095914,23965403,1309008962,1309008961,210025342]); ebd=join([210025343,327959740,327959741,293095913,1309008963,31797369,293095909,210025345,293095916,293095915])
print('road ends',pia[0],pia[-1],sb[0],sb[-1],nb[0],nb[-1],wbd[0],wbd[-1],ebd[0],ebd[-1])
# shapely offset: positive = left of travel in x-right,y-up; our y is down, so positive = right of travel
j=pia.index(min(pia,key=lambda p:np.hypot(p[0]-1232,p[1]-789)))
W_['lanes']=dict(
 pS=lane(pia,1.75), pN=lane(pia[::-1],1.75),
 mS1=lane(sb,1.7),mS2=lane(sb,-1.7), mN1=lane(nb,1.7),mN2=lane(nb,-1.7),
 wN=lane(wbd+pia[:j][::-1],1.6), wS=lane(wbd+pia[j+1:],-1.6), eS=lane(pia[::-1][:len(pia)-j-1]+ebd,1.7), eN=lane(pia[:j]+ebd,1.75))
t1=join([460921871,630378076,900816866]); t2=join([900816869,630378073,257112803]); W_['tram']=[lane(t1,0,zf='tram'),lane(t2,0,zf='tram')]
print({k:len(v)//3 for k,v in W_['lanes'].items()},[len(v)//3 for v in W_['tram']])
# kerbs: edge of all asphalt in the core; centre lines
asp=Polygon()
for m,g in L: asp=unary_union([asp,ok(g)]) if m==ASPH else asp.difference(ok(g)) if m in(PAVE,CONC,GRASS,PLAT,PARK) else asp
asp=unary_union([asp.difference(BR.buffer(.3)),unary_union([s for m,s in dk if m==ASPH]).buffer(.5).difference(walks).difference(med)]).buffer(.35,join_style=2).buffer(-.35,join_style=2).intersection(cb.buffer(20)); kb=[]
edge=asp.boundary.difference(cb.buffer(20).boundary.buffer(.5)).difference(unary_union([l.buffer(2.6) for l in pst]) )
edge=linemerge(edge) if edge.geom_type!='LineString' else edge
def zst(x,y): c=np.array([x]),np.array([y]); return float(street(*c)[0] if BR.contains(Point(x,y)) else H(*c)[0])-OZ
for l in getattr(edge,'geoms',[edge]):
    if l.length<3: continue
    l=l.simplify(.12).segmentize(7); kb.append([v for x,y in l.coords for v in(*xz((x,y)),R2(zst(x,y)))])
W_['kerb']=kb; print('kerb pts',sum(len(k)//3 for k in kb))
W_['mark']=[lane(pia,0,cb.buffer(60)),lane(sb,0,cb.buffer(60)),lane(nb,0,cb.buffer(60)),lane(wbd,0,cb.buffer(60)),lane(ebd,0,cb.buffer(60))]
# ---------------------------------------------------------------- station: bridge, stairs, portals
brc=np.array(BR.exterior.coords); W_['deck']=[v for q in brc[:-1] for v in(*xz(q),R2(street(*q)-OZ))]; W_['low']=dict(track=Z_TRACK-OZ,plat=Z_PLAT-OZ)
S=lambda x,y:float(street(x,y)); P0=Z_PLAT
def zg(x,y): return float(H(x,y))
FL=[[(1379.3,770.2,P0),(1379.5,760.6,P0+2.85),(1375.9,760.4,P0+2.85),(1375.6,770.2,S(1375.6,771))],[(1394.9,770.2,P0),(1395.2,761,P0+2.85),(1398.9,761.2,P0+2.85),(1398.7,770.2,S(1398.7,771))],
    [(1376.8,817,P0),(1376.4,826.6,P0+2.8),(1372.8,826.4,P0+2.8),(1373.1,817,S(1373,815))],[(1392.4,817,P0),(1392.1,826.8,P0+2.8),(1395.6,827,P0+2.8),(1395.8,817,S(1396,815))]]
cur=[[(1409.8,768.8),(1412.5,768.1),(1415.9,766.4),(1418.5,764.1),(1420.4,760.9)],[(1404.1,814.8),(1407.9,814.6),(1412.1,815.7),(1415.8,818.2),(1417.9,821.7)]]
for c in cur:
    l=LineString(c); z0=S(c[0][0],min(max(c[0][1],771),814)); z1=zg(c[-1][0]-1.5,c[-1][1]+(-2 if c[0][1]<790 else 2)); FL.append([(x,y,z0+(z1-z0)*l.project(Point(x,y))/l.length) for x,y in c])
W_['stairs']=[[v for x,y,z_ in f for v in(*xz((x,y)),R2(z_-OZ))] for f in FL]
PT=[((1423.3,757.8),(1463.2,760.5)),((1421.6,825.8),(1464.8,821.7)),((1469.1,768.8),(1469.7,813.6))]; W_['portal']=[]
for a,b in PT:
    a,b=np.array(a),np.array(b);u=(b-a)/np.hypot(*(b-a)); za,zb_=zg(*(a-u*3)),zg(*(b+u*3)); W_['portal'].append([*xz(a),R2(za-OZ),*xz(b),R2(zb_-OZ)]); print('portal',za,zb_,zg(*(a+u*4)),zg(*(b-u*4)))
# ---------------------------------------------------------------- walks
def walk(*segs):
    """segs: ('g',pts...) on the ground, ('n',pts...) routed on the real network, ('s'|'t',a,b) stairs/tunnel with straight height, ('d',pts...) on the bridge, ('l',..) tram level"""
    pts=[]
    for k,*q in segs:
        if k=='n': q,_=route(*q); k='g'; q=[(float(a),float(b)) for a,b in q]
        c=np.array(LineString([p[:2] for p in q]).segmentize(2).coords)
        if k=='g': z_=np.where(shapely.contains_xy(BR,c[:,0],c[:,1]),street(c[:,0],c[:,1]),H(c[:,0],c[:,1]))
        elif k=='d': z_=street(c[:,0],c[:,1])
        elif k=='l': z_=np.full(len(c),P0)
        else:
            l=LineString([p[:2] for p in q]);s=np.array([l.project(Point(p)) for p in c]);ks=[l.project(Point(p[:2])) for p in q];z_=np.interp(s,ks,[p[2] for p in q])
        pts+=[(x,y,z_i,{'g':0,'d':0,'l':1,'s':2,'t':3}[k]) for (x,y),z_i in zip(c,z_)]
    o=[pts[0]]
    for p in pts[1:]:
        if np.hypot(p[0]-o[-1][0],p[1]-o[-1][1])>.25: o.append(p)
    return o
def rs(o,step=1.5,win=3):  # even spacing + rounded corners
    a=np.array(o,float); s=np.r_[0,np.cumsum(np.hypot(*np.diff(a[:,:2],axis=0).T))]; m=int(s[-1]//step); q=np.linspace(0,s[-1],m+1); r=np.c_[[np.interp(q,s,a[:,k]) for k in range(3)]].T
    kd=a[np.searchsorted(s,q).clip(0,len(a)-1),3]
    for k in range(2): 
        e_=np.r_[[r[0,k]]*win,r[:,k],[r[-1,k]]*win]; r[:,k]=np.r_[r[0,k],np.convolve(e_,np.ones(2*win+1)/(2*win+1),'valid')[1:-1],r[-1,k]]
    e_=np.r_[[r[0,2]]*2,r[:,2],[r[-1,2]]*2]; r[:,2]=np.convolve(e_,np.ones(5)/5,'valid'); r[0,2],r[-1,2]=a[0,2],a[-1,2]
    return [v for (x,y,z_),k in zip(r,kd) for v in(*xz((x,y)),R2(z_-OZ),int(k))]
stNE=[(1394.9,770.2,P0),(1395.2,761,P0+2.85),(1398.9,761.2,P0+2.85),(1398.7,770.2,S(1398.7,771))]
za=zg(1420,757.7);zb1=zg(1466.5,760.6);zc=zg(1470,765);zd=zg(1470,817.5)
WAL=dict(
 bus=walk(('g',(1263.5,639.5),(1264,644)),('n',(1264,645),(1212,664),(1187,628)),('g',(1189,631),(1186.6,624))),
 bus2=walk(('n',(1317,645),(1264,645),(1212,664),(1187,628)),('g',(1189,631),(1186.6,624))),
 street=walk(('g',(1246,770.5),(1239.5,771.5)),('n',(1239,771),(1207,672),(1187,628)),('g',(1189,631),(1186.6,624))),
 home=walk(('g',(1246,770.5),(1239.5,771.5)),('n',(1239,771),(1207,672),(1212,664),(1262,641)),('g',(1264,645),(1263.5,639.5))),
 tram=walk(('l',(1393,798),(1393.6,775),(1394.9,770.6)),('s',*stNE),('d',(1398.7,771),(1398,773.2),(1371,773.5)),('n',(1368,773),(1300,768),(1277,769)),('g',(1277,769),(1276,764.5))),
 totram=walk(('g',(1276,764.5),(1278,767)),('n',(1278,767),(1300,764),(1345,757)),('g',(1347,757.5),(1362,757),(1372,755),(1379,762)),('l',(1380,771),(1379.5,796))),
 track=walk(('l',(1379.5,796),(1380,771)),('g',(1379,762),(1372,755)),('g',(1370,747),(1371,741),(1374,739),(1376,735),(1373,730),(1371,716),(1370,674),(1371,654),(1370,637),(1368,625),(1370,608),(1372,598),(1377,575))),
 tunnel=walk(('l',(1393,798),(1393.6,775),(1392.6,771)),('g',(1391.5,766),(1392,758),(1402,756.5),(1419.5,757.6)),('t',(1420,757.7,za),(1466.5,760.6,zb1)),('n',(1472,758),(1484,743),(1519,700))),
 under=walk(('n',(1503,853),(1484,830),(1472,822)),('g',(1470.5,820),(1470,818)),('t',(1470,817.5,zd),(1470,765,zc)),('n',(1472,758),(1484,743),(1519,700))),
)
W_['walk']={k:rs(v) for k,v in WAL.items()}
for k,v in WAL.items(): print(k,round(sum(np.hypot(a[0]-b[0],a[1]-b[1]) for a,b in zip(v,v[1:]))),'m  z',round(min(p[2] for p in v),1),round(max(p[2] for p in v),1))
# passers-by and cyclists elsewhere in the neighbourhood: real footways and cycle paths, picked so that they overlap little
def ambient(kinds,n,lo,hi,seed):
    import random, networkx as nx; from net import key, ln; rd_=random.Random(seed); g=nx.Graph()
    for i,t,q,cl in W:
        if t.get('highway') in kinds and not TUN(t) and t.get('bridge')!='yes':
            for a,b in zip(q,q[1:]):
                a,b=key(a),key(b)
                if a!=b: g.add_edge(a,b,w=np.hypot(a[0]-b[0],a[1]-b[1]))
    V=[v for v in g if 1090<v[0]<1610 and 400<v[1]<980]; out=[]; used=[]
    for _ in range(6000):
        if len(out)>=n: break
        a,b=rd_.choice(V),rd_.choice(V)
        if a==b or not nx.has_path(g,a,b): continue
        r=nx.shortest_path(g,a,b,weight='w'); L=ln(r)
        if not lo<L<hi: continue
        l=LineString(r)
        if l.intersects(BR.buffer(3)) or any(l.buffer(4).intersection(u).length>L*.2 for u in used): continue
        used.append(l); c=np.array(l.segmentize(3).coords); z_=H(c[:,0],c[:,1])
        if np.abs(np.diff(z_)).max()>1.2 or z_.min()<72: continue
        o=[(x,y,z_i,0) for (x,y),z_i in zip(c,z_)]; f=rs(o,3,1); out.append([v for i in range(0,len(f),4) for v in f[i:i+3]])
    return out
W_['amb']=ambient(('footway','path','pedestrian'),20,110,320,4); W_['bike']=ambient(('cycleway',),5,130,420,2); print('ambient walks',len(W_['amb']),'cycle',len(W_['bike']))
# ---------------------------------------------------------------- write
grid=np.round(hz*500).clip(0,65535).astype('<u2').tobytes()+gc.tobytes(); tp=np.round((top-OZ)*4).clip(0,255).astype('u1').tobytes()
W_['grid']=dict(x0=GX0-OX,z0=GY0-OY,w=GX1-GX0,h=GY1-GY0,at=off); off+=len(grid); W_['top']=dict(x0=GX0-MG-OX,z0=GY0-MG-OY,w=GX1-GX0+2*MG,h=GY1-GY0+2*MG,at=off)
bl_=b''.join(blob)+grid+tp; from pack import pack; gj=pack(bl_,W_); open(OUT+'/ground.json','w',encoding='utf-8',newline='\n').write(gj); js=json.dumps(W_,separators=(',',':'),ensure_ascii=False); open(OUT+'/world.json','w',encoding='utf-8').write(js)
import gzip; print('ground.json',len(gj.encode()),'bytes (this number is also in docs/js/main.js), gz',len(gzip.compress(gj.encode()))//1024,'| world.json',len(js)//1024,'KB gz',len(gzip.compress(js.encode()))//1024,'| tris',len(T),'chunks',len(chunks))
