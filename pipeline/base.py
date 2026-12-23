"""shared: OSM in local map pixels (1 px = 1 m, origin 357190/509634, y down)"""
import json,io,sys,os
from pyproj import Transformer
from shapely.geometry import Polygon,LineString,Point,MultiPolygon,box
sys.stdout.reconfigure(encoding='utf-8')
T=Transformer.from_crs(4326,2180,always_xy=True); X0,Y0=357190,509634
E=json.load(open('osm.json',encoding='utf-8'))['elements']
def P(q): x,y=T.transform(q['lon'],q['lat']); return (x-X0,Y0-y)
W=[];ND=[]
for e in E:
    t=e.get('tags') or {}
    if e['type']=='way':
        g=[P(q) for q in e['geometry'] if q]
        if len(g)>1: W.append((e['id'],t,g,g[0]==g[-1] or (abs(g[0][0]-g[-1][0])<.01 and abs(g[0][1]-g[-1][1])<.01)))
    elif e['type']=='node': ND.append((e['id'],t,P(e)))
REL=[e for e in E if e['type']=='relation']
