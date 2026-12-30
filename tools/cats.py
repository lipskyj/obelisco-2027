import re,json;src=open('tools/commons.py').read().split("seen={}")[0];exec(src)
seen={}
def go(cat,d=0):
    try: j=api(generator='categorymembers',gcmtitle=cat,gcmtype='file|subcat',gcmlimit=300,prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=330)
    except Exception as e: print(cat,str(e)[:60]);return
    for p in j.get('query',{}).get('pages',{}).values():
        if p['ns']==14:
            print('  '*d+'SUB',p['title']); d<1 and go(p['title'],d+1);continue
        i=p.get('imageinfo',[{}])[0];m=i.get('extmetadata',{});g=lambda k:re.sub('<[^>]+>','',m.get(k,{}).get('value','')).strip()
        if i.get('width',0)<1600 or i.get('height',0)<1000: continue
        seen[p['title']]=dict(t=p['title'],w=i['width'],h=i['height'],th=i.get('thumburl'),page=i.get('descriptionurl'),lic=g('LicenseShortName'),by=g('Artist')[:80],date=g('DateTimeOriginal')[:20])
    print(cat,len(seen))
go('Category:Obelisk of Buenos Aires')
L=[p for p in seen.values() if re.match('CC BY|CC0|Public',p['lic'])];json.dump(L,open('ref/photos.json','w'));print(len(L))
for i,p in enumerate(L): print(i,p['t'][5:70],p['w'],p['h'],p['lic'],p['by'][:25],p['date'][:10],sep=' | ')
