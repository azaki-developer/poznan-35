"""Ground cover polygons for the game area, painted low to high priority. Local px coords (1 = 1 m, y down)."""
from base import *
import numpy as np, geopandas as gpd, rasterio
from shapely.ops import unary_union, linemerge
from shapely import make_valid, transform, intersection, difference
from shapely.geometry import MultiLineString
SRC=os.environ['POZNAN_DATA']                    # folder with the laser scans (nDSM/...), see README
CORE=(1130,450,1560,930); WORLD=(930,250,1790,1130)
cb,wb=box(*CORE),box(*WORLD)
GRASS,DRY,WOOD,ALLOT,ASPH,PAVE,RED,CONC,BALLAST,PLAT,PARK,PITCH,TARTAN,SAND,DIRT,YARD=range(16)
NAMES='GRASS DRY WOOD ALLOT ASPH PAVE RED CONC BALLAST PLAT PARK PITCH TARTAN SAND DIRT YARD'.split()
def ok(p): return p if p.is_valid else make_valid(p)
def polys(f): 
    r=[]
    for i,t,g,cl in W:
        if cl and len(g)>3 and f(t):
            p=ok(Polygon(g))
            if p.intersects(wb): r.append(p)
    return r
def lines(f):
    return [(LineString(g),t) for i,t,g,cl in W if f(t) and LineString(g).intersects(wb)]
def flat(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [q for p in getattr(g,'geoms',[]) for q in flat(p)]
L=[]  # (material, geometry)
def add(m,gs,b=0):
    gs=gs if isinstance(gs,list) else [gs]
    if gs: 
        u=unary_union(gs); L.append((m,u.buffer(b,join_style=2) if b else u))
road=gpd.read_file(SRC+r'\Segment_variables\carriageways.gpkg',bbox=(X0+WORLD[0],Y0-WORLD[3],X0+WORLD[2],Y0-WORLD[1])).geometry
road=[ok(transform(g,lambda a:np.c_[a[:,0]-X0,Y0-a[:,1]])) for g in road]
hw=lambda t:t.get('highway')
TUN=lambda t:'tunnel' in t or t.get('layer')=='-1'
add(PAVE,polys(lambda t:t.get('landuse') in('construction','retail','commercial')))
add(GRASS,polys(lambda t:t.get('landuse') in('residential','grass','meadow','village_green','recreation_ground') or t.get('amenity')=='university' or t.get('leisure') in('park','garden','golf_course')))
add(DRY,polys(lambda t:t.get('natural') in('heath','grassland') or t.get('landuse') in('brownfield','greenfield')))
add(WOOD,polys(lambda t:t.get('natural') in('wood','scrub') or t.get('landuse')=='forest'))
add(ALLOT,polys(lambda t:t.get('landuse')=='allotments'))
add(GRASS,polys(lambda t:t.get('leisure')=='garden'))
# buffered lines: service roads, footways, cycleways
SERV={'residential':5.5,'living_street':5,'service':4.2,'unclassified':5.5,'track':3}
def bl(f,w): return [l.buffer(w(t)/2,cap_style=1) for l,t in lines(lambda t:f(t) and not TUN(t) and t.get('area')!='yes' and t.get('bridge')!='yes')]
add(ASPH,bl(lambda t:hw(t) in SERV,lambda t:SERV[hw(t)]*(0.75 if t.get('service')=='parking_aisle' else 1)))
add(PARK,polys(lambda t:t.get('amenity') in('parking','parking_space') and t.get('surface')!='ground' and t.get('parking') not in('underground','multi-storey')))
add(DIRT,polys(lambda t:t.get('amenity')=='parking' and t.get('surface')=='ground'))
add(PAVE,bl(lambda t:hw(t) in('footway','pedestrian','platform') and t.get('footway')!='crossing',lambda t:2.6))
add(DIRT,bl(lambda t:hw(t)=='path' and t.get('surface') not in('asphalt','paving_stones','concrete','paved'),lambda t:1.4))
add(PAVE,bl(lambda t:hw(t)=='path' and t.get('surface') in('asphalt','paving_stones','concrete','paved'),lambda t:2.6))
add(RED,bl(lambda t:hw(t)=='cycleway' and t.get('surface') in('paving_stones','asphalt',None),lambda t:2.0))
add(ASPH,road)
add(PAVE,polys(lambda t:t.get('area:highway') in('footway','path','bus_stop','platform','pedestrian') or (hw(t) in('footway','pedestrian','platform') and t.get('area')=='yes')))
add(CONC,polys(lambda t:t.get('area:highway') in('traffic_island',)))
add(PITCH,polys(lambda t:t.get('leisure')=='pitch' and t.get('surface') in('artificial_turf','grass')))
add(TARTAN,polys(lambda t:t.get('leisure')=='pitch' and t.get('surface') not in('artificial_turf','grass')))
add(SAND,polys(lambda t:t.get('leisure')=='playground'))
tr=[l for l,t in lines(lambda t:t.get('railway')=='tram')]
pst=[l for l,t in lines(lambda t:t.get('railway')=='tram' and 'Szybki' in (t.get('name') or ''))]
add(BALLAST,[l.buffer(2.1) for l in pst])
add(ASPH,[l.buffer(1.8) for l in tr if l not in pst])
add(PLAT,polys(lambda t:t.get('railway')=='platform'))
BUILD=[(i,t,ok(Polygon(g))) for i,t,g,cl in W if 'building' in t and cl and len(g)>3 and t.get('building') not in('roof','construction')]
