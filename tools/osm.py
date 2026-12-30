import urllib.request,urllib.parse,json,sys,time
from concurrent.futures import ThreadPoolExecutor as T
C='-34.60374,-58.38157'
Q=dict(
 obelisk=f'nwr(around:45,{C})[~"."~"."];out geom;',
 bld=f'(way(around:750,{C})[building];relation(around:750,{C})[building];way(around:500,{C})["building:part"];);out geom;',
 road=f'way(around:900,{C})[highway~"^(primary|secondary|tertiary|residential|busway|service|pedestrian|footway|trunk)$"];out geom;',
 green=f'(way(around:900,{C})[leisure~"park|garden"];way(around:900,{C})[landuse~"grass"];way(around:900,{C})[natural~"wood|scrub"];relation(around:900,{C})[leisure~"park|garden"];);out geom;',
 tree=f'(node(around:900,{C})[natural=tree];node(around:600,{C})[highway=street_lamp];node(around:200,{C})[barrier=flagpole];node(around:300,{C})[man_made=flagpole];);out;')
H=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter']
def f(kv):
    k,q=kv
    for n in range(5):
        u=H[n%3]
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,data=urllib.parse.urlencode({'data':'[out:json][timeout:50];'+q}).encode(),headers={'User-Agent':'city-model-research/1.0'}),timeout=55).read();j=json.loads(b);open(f'ref/{k}.json','wb').write(b);return k,len(j['elements']),len(b)
        except Exception as e: er=str(e)[:80];time.sleep(2)
    return k,'FAILED',er
with T(2) as x:
    for r in x.map(f,Q.items()): print(*r)
