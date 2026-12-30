import re,base64,io
from PIL import Image
sk=open(__import__('os').path.expanduser('~/.claude/skills/skilly-game-submit-summary/SKILL.md'),encoding='utf-8').read()
bridge=re.search(r'```html\n(<script>\n\(function \(\) \{\n  var listeners.*?</script>)\n```',sk,re.S).group(1)
h=open('site/index.html',encoding='utf-8').read();m=open('site/main.js',encoding='utf-8').read();d=open('site/data.js').read()
def sub(s,R):
    for a,b in R:
        assert s.count(a)==1,(s.count(a),a[:80]);s=s.replace(a,b)
    return s
b=io.BytesIO();Image.open('ref/ph63.jpg').convert('RGB').resize((1600,900),3).save(b,'JPEG',quality=70,optimize=True,progressive=True);photo='data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
CSS='''[hidden]{display:none!important}
#todo{margin:0 0 10px;font-size:15px;text-shadow:0 1px 8px #000;width:fit-content}
#sum{position:fixed;inset:0;display:grid;place-items:center;padding:16px;background:#060d20d9;z-index:5}
#sum section{width:min(680px,100%);max-height:100%;overflow:auto;background:#0f1c3a;padding:clamp(18px,3vw,32px);border-radius:14px}
#sum h2{margin:0 0 4px;font-weight:400;font-size:clamp(26px,3vw,36px)}#sum p{margin:0 0 16px;font-size:17px;color:#e5dccb}
#sum table{width:100%;border-collapse:collapse;font-size:16px;margin-bottom:18px}#sum th,#sum td{text-align:right;padding:9px 8px;border-bottom:1px solid #f6f1e726;font-weight:400}#sum th{color:#cfc8ba;font-size:14px}#sum .ok{color:#8fe3a6}#sum .no{color:#ff9d8a}
#sum button{background:#ffb35c;color:#231200;border-radius:22px}
'''
h=sub(h,[('<head>\n','<head>\n'+bridge+'\n'),('</style>',CSS+'</style>'),('data-src="photo.jpg"','data-src="'+photo+'"'),
('<main>\n','<main id="game">\n'),
('    <div class="bar">\n','    <p id="todo" dir="rtl" lang="he" aria-live="polite"></p>\n    <div class="bar">\n'),
('<a href="https://www.openstreetmap.org/copyright" id="n2">OpenStreetMap contributors</a>','<span id="n2">OpenStreetMap contributors</span>'),
('<a href="https://commons.wikimedia.org/wiki/File:CABA_-_Avenida_9_de_Julio_by_night.jpg">Fernando</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>','Fernando, Wikimedia Commons, CC BY-SA 4.0 (creativecommons.org/licenses/by-sa/4.0)'),
])
h=re.sub(r'<meta name="claude:search"[^>]*>\n','',h)
UI=r'''
(function () {
  var $ = function (id) { return document.getElementById(id); }, VIEWS = ['avenue', 'corrientes', 'above', 'photo'];
  var NAMES = { avenue: 'השדרה', corrientes: 'רחוב קוריינטס', above: 'מבט מלמעלה', photo: 'השוואה לתמונה' };
  var seen, midnight, start, done = false, timer = 0;
  function begin() { seen = { avenue: true }; midnight = false; start = Date.now(); done = false; todo(); }
  function count() { return VIEWS.filter(function (v) { return seen[v]; }).length; }
  function todo() {
    var n = VIEWS.length - count(), t = [];
    if (n) t.push(n === 1 ? 'לפתוח עוד תצוגה אחת (' + NAMES[VIEWS.filter(function (v) { return !seen[v]; })[0]] + ')' : 'לפתוח עוד ' + n + ' תצוגות');
    if (!midnight) t.push('לראות את חצות');
    $('todo').textContent = done ? 'סיימת!' : 'כדי לסיים: ' + t.join(', ');
  }
  function check() { if (done) return; todo(); if (count() === VIEWS.length && midnight) complete(false); }
  // הנקודה היחידה שבה הפעילות נגמרת
  function complete(noPicture) {
    if (done) return; done = true; todo();
    Skilly.finish({ kind: 'activity', title: 'ספירה לאחור לשנת 2027 בבואנוס איירס', score: 100,
      results: [{ question: 'הפעילות', userAnswer: noPicture ? 'הסתיימה בלי ההדמיה, שלא נטענה' : 'הפעילות הושלמה', correctAnswer: 'לפתוח את ארבע התצוגות ולראות את חצות', correct: !noPicture, points: 100 }],
      stats: { attempts: 1, views: count(), midnight: midnight, timeSec: Math.round((Date.now() - start) / 1000), notLoaded: !!noPicture } });
    timer = setTimeout(function () { renderSummary(Skilly.saved, { allowRetry: true }); }, noPicture ? 0 : 7000);   // להספיק לראות את הזיקוקים
  }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; }
  function panel(title) { var old = $('sum'); if (old) old.remove(); var w = el('div'), s = el('section'); w.id = 'sum'; w.dir = 'rtl'; w.lang = 'he'; s.appendChild(el('h2', title)); w.appendChild(s); document.body.appendChild(w); return s; }
  function renderSummary(saved, opt) {
    saved = saved || {}; var st = saved.stats || {}, rows = saved.results || [], teacher = Skilly.isTeacherReview, name = Skilly.studentName;
    if (window.game) window.game.stop(); $('game').hidden = true;
    var s = panel(teacher ? 'סיכום עבודת התלמיד' + (name ? ': ' + name : '') : 'סיימת' + (name ? ', ' + name : '') + '!');
    var line = 'ציון: ' + (saved.score === undefined ? 0 : saved.score) + ' מתוך 100'; if (st.timeSec !== undefined) line += ' · זמן: ' + Math.floor(st.timeSec / 60) + ':' + String(st.timeSec % 60).padStart(2, '0') + ' דקות'; s.appendChild(el('p', line));
    var t = el('table'), h = el('tr'); ['מה', 'מה נעשה', 'מה היה צריך', '', 'נקודות'].forEach(function (x) { h.appendChild(el('th', x)); }); t.appendChild(h);
    rows.forEach(function (r) { var q = el('tr'); [r.question, r.userAnswer, r.correctAnswer].forEach(function (x) { q.appendChild(el('td', x || '')); }); q.appendChild(el('td', r.correct ? '✓' : '✗', r.correct ? 'ok' : 'no')); q.appendChild(el('td', r.points === undefined ? '' : String(r.points))); t.appendChild(q); });
    s.appendChild(t); if (st.views !== undefined) s.appendChild(el('p', 'תצוגות שנפתחו: ' + st.views + ' מתוך 4 · חצות: ' + (st.midnight ? 'נצפתה' : 'לא נצפתה')));
    if (opt && opt.allowRetry && window.game) { var b = el('button', 'שחק שוב'); b.onclick = function () { Skilly.reset(); $('sum').remove(); $('game').hidden = false; begin(); window.game.restart(); }; s.appendChild(b); b.focus(); }
  }
  function message(text) { if (window.game) window.game.stop(); $('game').hidden = true; panel(text); }
  window.activity = { view: function (v) { seen[v] = true; check(); }, midnight: function () { if (!midnight) { midnight = true; check(); } }, done: function () { return done; } };
  begin();
  // אם ההדמיה לא נטענת במחשב הזה, התלמיד לא נתקע
  var stuck = setTimeout(function () { if (document.body.classList.contains('ready') || $('sum') || done) return; $('game').hidden = true; var s = panel('ההדמיה לא נטענה במחשב הזה'); s.appendChild(el('p', 'אפשר לרענן את הדף ולנסות שוב, או לסיים ככה.')); var b = el('button', 'לסיים ככה'); b.onclick = function () { complete(true); }; s.appendChild(b); }, 30000);
  window.activity.loaded = function () { clearTimeout(stuck); var s = $('sum'); if (s && !done && !Skilly.isTeacherReview) { s.remove(); $('game').hidden = false; } if (halt) window.game.stop(); };
  var halt = false;
  Skilly.onInit(function (saved) {
    if (Skilly.isTeacherReview) { halt = true; clearTimeout(stuck); clearTimeout(timer); if (saved && saved.completed) renderSummary(saved, { allowRetry: false }); else message('התלמיד עדיין לא הגיש את הפעילות'); return; }
    if (saved && saved.completed) { halt = true; done = true; clearTimeout(stuck); clearTimeout(timer); renderSummary(saved, { allowRetry: false }); }
  });
})();
'''
m=sub(m,[
("b.onclick = () => go(b.dataset.view); });","b.onclick = () => { go(b.dataset.view); window.activity.view(b.dataset.view); }; });"),
("requestAnimationFrame(frame); const dt","if (halted) return; requestAnimationFrame(frame); const dt"),
("clockFace(sec); direct(t, sec); traffic(dt);","clockFace(sec); direct(t, sec); traffic(dt); if (sec > 0) counted = true; else if (counted) window.activity.midnight();"),
("const ready = () => { tick(0); document.body.classList.add('ready'); last = performance.now(); requestAnimationFrame(frame); };","""window.game = {
  stop() { halted = true; if (ac) ac.suspend().catch(() => {}); },
  restart() { counted = false; shift = 0; show = null; shown = ''; go('avenue', true); if (ac && soundOn) ac.resume().catch(() => {}); if (halted) { halted = false; last = performance.now(); requestAnimationFrame(frame); } }
};
const ready = () => { tick(0); document.body.classList.add('ready'); last = performance.now(); requestAnimationFrame(frame); window.activity.loaded(); };"""),
("/* ---------- frame ---------- */","/* ---------- frame ---------- */\nlet halted = false, counted = false;"),
])
m=re.sub(r'^window\.__x = .*\n','',m,flags=re.M)
h=sub(h,[('<script src="data.js"></script>','<script>'+UI+'</script>\n<script>'+d+'</script>'),('<script type="module" src="main.js"></script>','<script type="module">\n'+m+'</script>')])
out='skilly/obelisco-2027-skilly.html';open(out,'w',encoding='utf-8',newline='\n').write(h)
print(len(h.encode())//1000,'KB photo',len(photo)//1000)
print({k:h.count(k) for k in['Skilly.finish(','postMessage(','alert(','confirm(','prompt(','localStorage','sessionStorage','document.cookie','window.open','Skilly.save(','target="_blank"','href="http']}, 'bridge first', h.split('<head>\n')[1].startswith(bridge),'bridge intact',bridge in h)
# --- the 3D library and the map packed inside the file; the game's own code stays readable; works with no internet
import subprocess,gzip
imports=re.findall(r"^import .*\n",m,flags=re.M);names=[re.search(r'\{ (\w+) \}',x).group(1) for x in imports[1:]]
used=sorted(set(re.findall(r'THREE\.([A-Z]\w+)',m)))
lib="import { "+', '.join(used)+" } from 'three';\n"+''.join(imports[1:])+"window.LIB = { THREE: { "+', '.join(used)+" }, "+', '.join(names)+" };\n"
open('build/lib.js','w').write(lib)
subprocess.run(['node','build/node_modules/esbuild/bin/esbuild','build/lib.js','--bundle','--minify','--format=esm','--target=es2022','--outfile=build/out.js','--log-level=warning','--legal-comments=none'],check=True)
js=open('build/out.js',encoding='utf-8').read()
pack=lambda t:base64.b64encode(gzip.compress(t.encode(),9,mtime=0)).decode()
L,Z=pack(js),pack(d[len('window.DATA='):])
for x in imports: m=m.replace(x,'',1)
load="""// three.js 0.186.1 (MIT) and the map data are packed in this file, so nothing is loaded from the internet
const unpack = async id => new Response(new Blob([Uint8Array.from(atob(document.getElementById(id).textContent), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
window.DATA = JSON.parse(await unpack('map'));
const code = await unpack('lib');
await new Promise(done => { window.libReady = done; const s = document.createElement('script'); s.type = 'module'; s.textContent = code + ';window.libReady();'; document.head.appendChild(s); });
const { THREE, """+', '.join(names)+""" } = window.LIB;
"""
h=h.replace('<script>'+d+'</script>','<script type="text/plain" id="map">'+Z+'</script>\n<script type="text/plain" id="lib">'+L+'</script>')
i=h.index('<script type="module">\n');h=h[:i]+'<script type="module">\n'+load+m+'</script>\n</body>\n</html>\n'
h=re.sub(r'<script type="importmap">.*?</script>\n','',h,flags=re.S)
open(out,'w',encoding='utf-8',newline='\n').write(h)
print('self-contained',len(h.encode())//1000,'KB | lib',len(L)//1000,'map',len(Z)//1000,'photo',len(photo)//1000,'names',names)
print({k:h.count(k) for k in['Skilly.finish(','postMessage(','alert(','confirm(','prompt(','localStorage','sessionStorage','document.cookie','window.open','Skilly.save(','target="_blank"','jsdelivr','importmap']},'bridge',h.split('<head>\n')[1].startswith(bridge), 'in lib',[k for k in['postMessage','localStorage','alert('] if k in js])
