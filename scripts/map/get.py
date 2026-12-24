# Fetches what relief.py needs, into the folder it is run from: python path/to/scripts/map/get.py
# Heights: Terrain Tiles on AWS (SRTM and GMTED2010 from the U.S. Geological Survey, ETOPO1 from NOAA; credit line in
# src/data.mjs). Outlines: Natural Earth, public domain. About 45 MB; files that are already there are kept.
import urllib.request, os, math, json, concurrent.futures as cf
def get(u,f):
    if os.path.exists(f) and os.path.getsize(f)>0: return True
    try:
        d=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=60).read(); open(f,'wb').write(d); return True
    except Exception as e: print(u,e); return False
os.makedirs('raw',exist_ok=True); NE='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
jobs=[(NE+'ne_50m_land.geojson','raw/land50.json'),(NE+'ne_10m_admin_1_states_provinces.geojson','raw/admin1.json')]
def tile(lon,lat,z): n=2**z; r=math.radians(lat); return (lon+180)/360*n,(1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*n
def add(z,w,s,e,n):
    x0,y0=tile(w,n,z); x1,y1=tile(e,s,z); N=2**z
    for x in range(int(x0),int(x1)+1):
        for y in range(max(0,int(y0)),min(N-1,int(y1))+1): jobs.append((f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x%N}/{y}.png',f'raw/{z}_{x%N}_{y}.png'))
add(4,-180,-70,179.9,80); add(6,55,-3,100,32); add(8,68,4,86,21); add(10,73.6,9.6,77.9,13.2)
with cf.ThreadPoolExecutor(12) as ex: r=list(ex.map(lambda j:get(*j),jobs))
print(sum(r),'of',len(r),'files')
# The states that are coloured, their neighbours, and everything else in India and Sri Lanka as one
names=['Kerala','Karnataka','Tamil Nadu','Telangana','Andhra Pradesh','Puducherry','Goa']; states={}; others=[]; us=[]
for f in json.load(open('raw/admin1.json',encoding='utf8'))['features']:
    p=f['properties']; g=f['geometry']; polygons=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
    if p.get('admin')=='United States of America': us+=polygons
    elif p.get('admin')=='India' and p.get('name') in names: states[p['name']]=g
    elif p.get('admin') in('India','Sri Lanka'): others+=polygons
states['United States']={'type':'MultiPolygon','coordinates':us}
json.dump(states,open('states.json','w')); json.dump({'type':'MultiPolygon','coordinates':others},open('others.json','w')); print(len(states),'states')
