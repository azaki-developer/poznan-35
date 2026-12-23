"""Felt temperature (UTCI) in full sun and in full shade, 08-20 h, from my SOLWEIG run (27 June 2026).
For each hour: MRT = shade + (sun - shade) * sunlit share, least squares over the 1,471 pavement pieces."""
import pandas as pd,numpy as np,json,sys,os
from pythermalcomfort.models import utci
P=os.environ['POZNAN_DATA']
d=pd.read_csv(P+r"\SOLWEIG_areas\validation\mrt_pieces_hourly_20260627.csv")
m=pd.read_csv(P+r"\SOLWEIG_met\met_Poznan_20260627_CEST.txt",sep=r'\s+')
out={}
for h in range(8,20):
    s,t=d[f'sun_{h:02d}00'],d[f'mrt_{h:02d}00']; ok=s.notna()&t.notna(); k,c=np.polyfit(s[ok],t[ok],1); r=np.corrcoef(s[ok],t[ok])[0,1]
    a=m[m.it==h].iloc[0]; v=max(float(a.U),.5)
    f=lambda q,dt=0: float(utci(tdb=a.Tair+dt,tr=q+dt,v=v,rh=a.RH,limit_inputs=False)['utci'])
    out[h]=dict(t=float(a.Tair),rh=float(a.RH),v=v,mrt_shade=round(c,1),mrt_sun=round(c+k,1),shade=round(f(c),1),sun=round(f(c+k),1),shade2=round(f(c,2),1),sun2=round(f(c+k,2),1),r=round(r,2))
    print(h,out[h])
json.dump(out,open(sys.argv[1]+'/heat.json','w'))
