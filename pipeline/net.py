from ground import *
import networkx as nx, sys
from scipy.spatial import cKDTree
WK=('footway','path','steps','pedestrian','platform','cycleway','service','living_street','residential','track')
G=nx.Graph()
key=lambda p:(round(p[0],1),round(p[1],1))
for i,t,g,cl in W:
    h=t.get('highway')
    if h in WK and t.get('footway')!='sidewalk_' and any(1100<x<1600 and 420<y<960 for x,y in g):
        f={'steps':1.3,'cycleway':3,'service':1.8,'residential':2,'living_street':1.5,'track':1.5,'path':1.2}.get(h,1)
        for a,b in zip(g,g[1:]):
            a,b=key(a),key(b)
            if a!=b: G.add_edge(a,b,w=f*np.hypot(a[0]-b[0],a[1]-b[1]),k='steps' if h=='steps' else 'tunnel' if TUN(t) else 'deck' if t.get('bridge')=='yes' else 'g',id=i)
comp=max(nx.connected_components(G),key=len);print('nodes',len(G),'largest',len(comp))
N=np.array(sorted(comp));K=cKDTree(N)
def near(p): return tuple(N[K.query(p)[1]])
def route(*pts):
    out=[]
    for a,b in zip(pts,pts[1:]):
        r=nx.shortest_path(G,near(a),near(b),weight='w'); out+=r if not out else r[1:]
    k=[G.edges[a,b]['k'] for a,b in zip(out,out[1:])]; return out,k
def ln(r): return sum(np.hypot(a[0]-b[0],a[1]-b[1]) for a,b in zip(r,r[1:]))
if __name__=='__main__':
    print('--- roads')
    for i,t,g,cl in W:
        h=t.get('highway')
        if h in('primary','secondary','tertiary','primary_link','secondary_link','tertiary_link','trunk') and LineString(g).intersects(box(1120,440,1570,940)):
            print(i,h,t.get('name'),t.get('oneway'),t.get('lanes'),[tuple(map(round,p)) for p in (g if len(g)<6 else [g[0],g[len(g)//3],g[2*len(g)//3],g[-1]])])
    print('--- steps')
    for i,t,g,cl in W:
        if t.get('highway')=='steps' and LineString(g).intersects(box(1300,720,1500,860)): print(i,[tuple(round(v,1) for v in p) for p in g],t.get('incline'),t.get('width'))
    print('--- elevators, portals'); 
    for a,b,d in G.edges(data=True):
        if d['k']=='tunnel' and 1300<a[0]<1520: print(a,b,d['id'])
