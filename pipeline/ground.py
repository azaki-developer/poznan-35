"""3D ground: exact partition of the surface types + a grid that is fine where the terrain bends."""
from classes import *
import shapely, time, pickle
from shapely import STRtree, constrained_delaunay_triangles as cdt, coverage_simplify, set_precision, get_parts, polygonize
from scipy.ndimage import gaussian_filter, map_coordinates
from rasterio.windows import from_bounds
t0=time.time(); say=lambda *a:print(f'{time.time()-t0:5.1f}s',*a,flush=True)
D=SRC+r'\nDSM\Poznan_nDSM\UMEP_inputs'
PAD=30; gx0,gy0,gx1,gy1=WORLD[0]-PAD,WORLD[1]-PAD,WORLD[2]+PAD,WORLD[3]+PAD
def rd(n):
    with rasterio.open(D+'\\'+n) as s: return s.read(1,window=from_bounds(X0+gx0,Y0-gy1,X0+gx1,Y0-gy0,s.transform),boundless=True,fill_value=0).astype('f4')
dem=rd('DEM.tif'); bad=(dem<30)|(dem>150); dem[bad]=np.median(dem[~bad]); demS=gaussian_filter(dem,.8); demL=gaussian_filter(dem,4)
def samp(a,x,y):
    x,y=np.asarray(x,float),np.asarray(y,float); r=map_coordinates(a,[np.atleast_1d(y)-gy0-.5,np.atleast_1d(x)-gx0-.5],order=1,mode='nearest'); return r if x.ndim else r[0]
BR=ok(Polygon(next(g for i,t,g,c in W if i==441647741))); RX0,RX1,RY0,RY1=1356,1423,769,816.5
def street(x,y):  # street level across the bridge (the height model has a hole there)
    x=np.asarray(x,float);y=np.asarray(y,float);yy=np.clip(y,771,814);f=np.clip((x-RX0)/(RX1-RX0),0,1)
    return samp(demL,np.full_like(yy,RX0-3),yy)*(1-f)+samp(demL,np.full_like(yy,RX1+6),yy)*f
Z_TRACK,Z_PLAT=75.25,76.05
YARDP=unary_union(polys(lambda t:t.get('landuse')=='construction')).buffer(-1); shapely.prepare(YARDP); demY=gaussian_filter(dem,7)
def H(x,y,lower=None,mat=None):
    """ground height; lower=True inside the bridge polygon (tram level)"""
    x=np.asarray(x,float);y=np.asarray(y,float); h=samp(demS,x,y)
    iy=shapely.contains_xy(YARDP,x,y); h=np.where(iy,samp(demY,x,y),h)
    inR=(x>RX0)&(x<RX1)&(y>RY0+1)&(y<RY1-1); h=np.where(inR,street(x,y),h)
    if lower is not None: h=np.where(lower,Z_PLAT,h)
    return h
if __name__=='__main__':
    # --- final surface parts, top priority first
    yard=[p for p in polys(lambda t:t.get('landuse')=='construction')]
    LL=list(L)
    if yard:
        y=unary_union(yard); bl2=unary_union([p for _,t,p in BUILD if p.intersects(y)]).buffer(3.5,join_style=2)
        LL.insert(1,(GRASS,y.buffer(-3).difference(bl2)))
    core_tr=unary_union([l.buffer(3.3) for l in pst]); LL.append((BALLAST,core_tr.difference(unary_union(polys(lambda t:t.get('railway')=='platform')))))
    rem=wb; parts=[]
    bld=unary_union([p for _,t,p in BUILD]).buffer(-.3)
    rem=rem.difference(bld)
    near=unary_union([l.buffer(16) for l in pst])
    for m,g in reversed(LL):
        g=set_precision(ok(g).intersection(wb),.02); q=intersection(rem,g); 
        if q.is_empty: continue
        rem=difference(rem,g)
        for lvl in ((q,)): parts.append((m,lvl))
    a=rem.intersection(near); parts.append((DRY,a)); parts.append((PAVE,rem.difference(near)))
    P=[];M=[]
    for m,g in parts:
        for q in flat(g):
            for z,zone in((cb,0),(wb.difference(cb),1)):
                for s in flat(q.intersection(z)):
                    if s.area>.05: P.append(s);M.append((m,zone))
    say('parts',len(P))
    P=np.array([set_precision(p,.02) for p in P]);M=np.array(M)
    out=[]
    for z,tol in((0,.22),(1,1.1)):
        s=M[:,1]==z; g=coverage_simplify(P[s],tol,simplify_boundary=False); out.append((g,M[s]))
    P=np.concatenate([o[0] for o in out]);M=np.concatenate([o[1] for o in out]);say('simplified',sum(shapely.get_num_coordinates(P)))
    # --- quadtree lines
    seg=set()
    def cell(x,y,s,lo,tol):
        n=np.linspace(0,1,5);gx,gy=np.meshgrid(x+n*s,y+n*s);h=H(gx,gy)
        fx,fy=np.meshgrid(n,n);pl=(h[0,0]*(1-fx)+h[0,-1]*fx)*(1-fy)+(h[-1,0]*(1-fx)+h[-1,-1]*fx)*fy
        if s>lo and abs(h-pl).max()>tol:
            for i in(0,1):
                for j in(0,1): cell(x+i*s/2,y+j*s/2,s/2,lo,tol)
        else:
            for a in(((x,y),(x+s,y)),((x,y),(x,y+s)),((x+s,y),(x+s,y+s)),((x,y+s),(x+s,y+s))): seg.add(a)
    for x in range(WORLD[0],WORLD[2],20):
        for y in range(WORLD[1],WORLD[3],20):
            c=box(x,y,x+20,y+20).intersects(box(CORE[0]+1,CORE[1]+1,CORE[2]-1,CORE[3]-1)); cell(x,y,20,2.5 if c else 10,.16 if c else .8)
    say('grid lines',len(seg))
    U=shapely.union_all([LineString(s) for s in seg],grid_size=.02).intersection(wb)
    allu=shapely.union_all([U,BR.boundary]+[g.boundary for g in P],grid_size=.02); say('noded',shapely.get_num_geometries(allu))
    F=get_parts(polygonize(get_parts(allu))); say('faces',len(F))
    rp=shapely.point_on_surface(F); tree=STRtree(P); qi,ti=tree.query(rp,predicate='intersects')
    mat=np.full(len(F),-1);mat[qi]=M[ti,0]; k=mat>=0;F=F[k];mat=mat[k];rp=rp[k]; say('kept',len(F))
    T=cdt(F);T_parts,fi=get_parts(T,return_index=True); c=shapely.get_coordinates(T_parts).reshape(-1,4,2)[:,:3]; say('triangles',len(c))
    low=shapely.intersects(BR,rp); tm=mat[fi]; tl=low[fi]
    pickle.dump(dict(tri=c,mat=tm,low=tl),open('ground.pkl','wb')); say('saved')
    print({NAMES[i]:int((tm==i).sum()) for i in range(16)})
