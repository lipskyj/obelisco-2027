import re,json;exec(open('tools/commons.py').read().split("seen={}")[0])
from concurrent.futures import ThreadPoolExecutor as T;import io,urllib.request
from PIL import Image,ImageDraw
seen={}
def go(cat,d=0):
    c={}
    while True:
        try:j=api(generator='categorymembers',gcmtitle=cat,gcmtype='file|subcat',gcmlimit=50,prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=330,**c)
        except Exception as e: print(cat,str(e)[:60]);return
        for p in j.get('query',{}).get('pages',{}).values():
            if p['ns']==14: d<1 and go(p['title'],d+1);continue
            i=p.get('imageinfo',[{}])[0];m=i.get('extmetadata',{});g=lambda k:re.sub('<[^>]+>','',m.get(k,{}).get('value','')).strip()
            if i.get('width',0)<1600 or i.get('height',0)<1000: continue
            seen[p['title']]=dict(t=p['title'],w=i['width'],h=i['height'],th=i.get('thumburl'),page=i.get('descriptionurl'),lic=g('LicenseShortName'),by=g('Artist')[:80],date=g('DateTimeOriginal')[:20],cat=cat)
        c=j.get('continue')
        if not c: break
    print(cat,len(seen))
go('Category:Obelisk of Buenos Aires')
L=[p for p in seen.values() if re.match('CC BY|CC0|Public',p['lic'])];json.dump(L,open('ref/photos.json','w'));print(len(L))
def th(p):
    try:return Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(p['th'],headers={'User-Agent':'city-model-research/1.0'}),timeout=25).read())).convert('RGB')
    except Exception as e:return None
K=[i for i,p in enumerate(L)][:140]
with T(3) as x: I=list(x.map(lambda i:th(L[i]),K))
C=14;S=Image.new('RGB',(C*110,((len(K)+C-1)//C)*110));d=ImageDraw.Draw(S);bad=0
for n,(k,im) in enumerate(zip(K,I)):
    x,y=n%C*110,n//C*110
    if im: im.thumbnail((108,108));S.paste(im,(x,y))
    else: bad+=1
    d.text((x+2,y+2),str(k),fill='yellow',stroke_width=1,stroke_fill='black')
S.save('out/thumbs.jpg',quality=85);print('no thumb',bad)
