import json,urllib.request,re,sys,time
L=json.load(open('ref/photos.json'))
for k in map(int,sys.argv[1:]):
    p=L[k];W=1920
    u=re.sub(r'/\d+px-',f'/{W}px-',p['th']).split('?')[0]
    for n in range(3):
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'city-model-research/1.0'}),timeout=40).read();open(f'ref/ph{k}.jpg','wb').write(b);print(k,len(b),p['w'],p['h'],p['lic'],p['by'],p['date'],p['page']);break
        except Exception as e: print(k,str(e)[:50]);time.sleep(4)
    time.sleep(1.5)
