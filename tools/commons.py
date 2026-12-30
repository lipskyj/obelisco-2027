import urllib.request,urllib.parse,json,re
def api(**p):
    p.update(format='json',action='query');return json.load(urllib.request.urlopen(urllib.request.Request('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(p),headers={'User-Agent':'city-model-research/1.0'}),timeout=40))
seen={}
for cat in['Obelisco de Buenos Aires','Obelisco de Buenos Aires in 2019','Obelisco de Buenos Aires in 2018','Obelisco de Buenos Aires by year','Plaza de la República, Buenos Aires','Obelisco de Buenos Aires at night','Aerial photographs of the Obelisco de Buenos Aires','Quality images of Buenos Aires']:
    try: j=api(generator='categorymembers',gcmtitle='Category:'+cat,gcmtype='file|subcat',gcmlimit=200,prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=330)
    except Exception as e: print(cat,str(e)[:60]);continue
    for p in j.get('query',{}).get('pages',{}).values():
        if p['ns']==14: print('  SUB',p['title'].encode('ascii','replace').decode());continue
        i=p.get('imageinfo',[{}])[0];m=i.get('extmetadata',{});g=lambda k:re.sub('<[^>]+>','',m.get(k,{}).get('value','')).strip()
        if i.get('width',0)<1500: continue
        seen[p['title']]=dict(t=p['title'],w=i['width'],h=i['height'],th=i.get('thumburl'),page=i.get('descriptionurl'),lic=g('LicenseShortName'),by=g('Artist')[:80],date=g('DateTimeOriginal')[:20])
    print(cat,len(seen))
json.dump(list(seen.values()),open('ref/photos.json','w'))
