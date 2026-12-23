"""Independent check of the shade rule: shadows from the original 1 m laser heights, sun position from the Shady Way pipeline.
usage (in this folder): node dump.mjs | python check_shadows.py"""
import sys,os,json,math,numpy as np,rasterio
from rasterio.windows import from_bounds
U=os.environ['POZNAN_DATA']+r'\nDSM\Poznan_nDSM\UMEP_inputs'
src=open(os.environ.get('SHADY_WAY','../../shady-way')+'/pipeline/1_sun_on_paths.py',encoding='utf-8').read(); a=src.index('def sun('); ns=dict(np=np,math=math,DATE=(2026,6,27),LAT=52.428,LON=16.915); exec(src[a:src.index('@njit',a)],ns)
D=json.load(sys.stdin); P=np.array([p[:2] for r in D for p in r['pts']]); M=170                        # map metres: x east, z south; EPSG:2180 = 358535 + x, 508944 - z
x0,z0=np.floor(P.min(0))-M; x1,z1=np.ceil(P.max(0))+M; w,h=int(x1-x0),int(z1-z0)
def rd(f):
    with rasterio.open(U+'\\'+f) as s: return s.read(1,window=from_bounds(358535+x0,508944-z1,358535+x1,508944-z0,s.transform),out_shape=(h,w)).astype(float)
dem=rd('DEM.tif'); bl=rd('DSM_bldg.tif'); tr=rd('CDSM.tif'); tr[tr<0]=0; tot=[]
for r in D:
    A=[];B=[];e=0
    for x,z,hr,f,alt,az in r['pts']:
        al,az2=ns['sun'](hr*60); e=max(e,abs(al-math.degrees(alt)),abs((az2-math.degrees(az)+180)%360-180)); al,az2=math.radians(al),math.radians(az2); X,Z=x-x0,z-z0; g=dem[int(Z),int(X)]; lit=1
        for q in np.arange(1,160,.5):
            i,j=int(Z-math.cos(az2)*q),int(X+math.sin(az2)*q)
            if not(0<=i<h and 0<=j<w): break
            y=g+r['eye']+q*math.tan(al); t=tr[i,j]
            if y>g+75: break
            if bl[i,j]-dem[i,j]>2 and bl[i,j]>y or dem[i,j]>y or (t>2 and dem[i,j]+t>y>dem[i,j]+t*.25): lit=0;break
        A.append(f);B.append(lit)
    A=np.array(A);B=np.array(B); tot.append(A==B); print(f"{r['id']:11} in the sun: game {A.mean():.2f}  check {B.mean():.2f}  same {np.mean(A==B):.2f}  n {len(A)}  sun position error {e:.4f} deg")
print('all points: same',round(np.concatenate(tot).mean(),3),'n',sum(map(len,tot)))
