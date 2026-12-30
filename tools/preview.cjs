const {chromium}=require('C:/Dev/_rjukan-frozen11/node_modules/playwright'),http=require('http'),fs=require('fs'),path=require('path');
const T={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg'};
const S=http.createServer((q,r)=>{const f=path.join(__dirname,'../site',q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0,async()=>{
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio','--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1200,height:630}});await p.goto('http://localhost:'+S.address().port+'/');await p.waitForSelector('body.ready');await p.addStyleTag({content:'main{display:none!important}'});
await p.evaluate(()=>{__x.go('avenue',true);__x.shift=__x.target-Date.now()+2000});await p.waitForTimeout(3300);await p.screenshot({path:'out/preview.jpg',type:'jpeg',quality:86});await b.close();S.close()});
