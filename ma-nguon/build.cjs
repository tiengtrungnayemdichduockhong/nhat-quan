const fs=require('fs');const {pinyin}=require('pinyin-pro');
// du-lieu/ là dữ liệu tải về, RA là thư mục nhận bản web (mặc định: thư mục cha, tức gốc kho)
const path=require('path'),SRC=__dirname+'/',DL=process.env.DL||SRC+'du-lieu/',RA=process.env.RA||path.join(__dirname,'..')+'/',lp=p=>{const [a,...r]=p.split('/');return path.join(path.dirname(require.resolve(a+'/package.json')),...r)};
const norm=s=>s.toLowerCase().replace(/u:|ü/g,'v').replace(/\s+/g,' ').trim();
// Hán Việt
const HV={};for(const l of fs.readFileSync(DL+'hanviet.csv','utf8').split(/\r?\n/).slice(1)){const m=l.match(/^(.),"?\[(.*?)\]"?,(\S+)$/u);if(!m)continue;const r=[...m[2].matchAll(/'([^']+)'/g)].map(x=>x[1]);if(!r.length)continue;HV[m[1]+norm(m[3])]??=r[0];HV[m[1]]??=r[0]}
Object.assign(HV,{'市chang2':'trường','場chang2':'trường','場':'trường','場chang3':'trường','率lv4':'suất','效':'hiệu','傚':'hiệu','効':'hiệu','效xiao4':'hiệu','監jian1':'giám','卷juan3':'quyển','捲juan3':'quyển','絲':'ti','絲si1':'ti','計ji4':'kế'});
const hv=(t,num)=>{const c=[...t],p=norm(num).split(' ');if(c.length!==p.length)return'';const o=c.map((x,i)=>HV[x+p[i]]||HV[x]);return o.every(Boolean)?o.join(' '):''};
// CVDICT
const D={};for(const l of fs.readFileSync(DL+'CVDICT.u8','utf8').split('\n')){const m=l.match(/^(\S+) (\S+) \[(.*?)\] \/(.*)\/\s*$/);if(m)(D[m[2]]??=[]).push({t:m[1],p:m[3],m:m[4].split('/')})}
const mark=(s,num)=>num.split(' ').map(x=>{const m=x.match(/^([a-zA-Z:üv]+)([1-5])$/);if(!m)return x;let b=m[1].replace(/u:|v/g,'ü'),t=+m[2];if(t===5)return b;const V={a:'āáǎà',e:'ēéěè',i:'īíǐì',o:'ōóǒò',u:'ūúǔù',ü:'ǖǘǚǜ'};let i=b.search(/[ae]/i);if(i<0)i=b.indexOf('ou');if(i<0)i=[...b].map((c,k)=>V[c.toLowerCase()]?k:-1).filter(k=>k>=0).pop();if(i==null||i<0)return x;const c=b[i],r=V[c.toLowerCase()][t-1];return b.slice(0,i)+(c<'a'?r.toUpperCase():r)+b.slice(i+1)}).join(' ');
const junk=/^(họ |họ$|biến thể|dạng cũ|dạng khác|xem |cũng viết|LTC|LT:|CL:|cũng đọc|[一-鿿]+([,，][一-鿿]+)*$|Lượng từ|lượng từ:)/i;
const clean=(a,n)=>{let g=a.map(x=>x.replace(/\S+\|(\S+?)(\[|，|$)/g,'$1$2').replace(/\[[^\]]*\d[^\]]*\]/g,'').replace(/\s+/g,' ').trim()).filter(x=>x&&!junk.test(x)&&!/^(CL|LTC)/.test(x));let o='';for(const x of g){if(o&&(o+'; '+x).length>n)break;o+=(o?'; ':'')+x}return o.length>n+30?o.slice(0,n+27)+'…':o};
const hsk=JSON.parse(fs.readFileSync(DL+'hsk.json'));
const L={};const rows=[];let miss=[];
for(const w of hsk){const lv=w.level.find(x=>x.startsWith('newest-'));const s=w.simplified;if(!lv)continue;
 const want=norm(pinyin(s,{toneType:'num',type:'array'}).join(' ').replace(/0/g,'5'));
 const S=D[s]?s:s.replace(/儿$/,'');const ds=(D[S]||[]).filter(d=>!/^[A-Z]/.test(d.p)||!(D[S]||[]).some(e=>!/^[A-Z]/.test(e.p)));
 const FIX={'了':'le5','得':'de5','地':'di4','着':'zhe5','长':'chang2','还':'hai2'};let d=ds.find(d=>norm(d.p)===(FIX[s]||want)&&clean(d.m,90))||ds.find(d=>clean(d.m,90));
 const f=w.forms[0];const p=d&&S===s?d.p:f.transcriptions.numeric,t=d?d.t:f.traditional;
 const m=d?clean(d.m,90):'';if(!m)miss.push(s);
 rows.push([s,mark(s,p),hv(t,p),m||f.meanings.slice(0,2).join('; '),+lv.slice(-1),w.frequency||99999]);}
rows.sort((a,b)=>a[4]-b[4]||a[5]-b[5]);

const FX={};for(const l of fs.readFileSync(SRC+'fix.txt','utf8').split('\n')){const p=l.split('|');if(p[3])FX[p[0]]=p}
for(const r of rows){const f=FX[r[0]];if(f){if(f[1])r[1]=f[1];if(f[2])r[2]=f[2];r[3]=f[3]}}
const seen=new Set(),H=rows.filter(r=>!seen.has(r[0])&&seen.add(r[0])).map(r=>r.slice(0,5));
const HM=new Map(H.map(r=>[r[0],r]));
const NOTE={};for(const l of fs.readFileSync(SRC+'notes.txt','utf8').split('\n')){const p=l.split('|');if(p[1])NOTE[p[0]]=p[1]}
const ent=(w,m)=>{const f=HM.get(w);let py,h;if(f){py=f[1];h=f[2]}else{const want=norm(pinyin(w,{toneType:'num',type:'array',toneSandhi:false}).join(' ').replace(/0/g,'5'));const d=(D[w]||[]).find(d=>norm(d.p)===want)||(D[w]||[])[0];if(d){py=mark(w,d.p);h=hv(d.t,d.p)}else{py=pinyin(w,{toneSandhi:false});h=[...w].map(c=>HM.get(c)?.[2]||hv((D[c]||[{t:c}])[0].t,(D[c]||[{p:''}])[0].p)).join(' ')}}
 if(!/^(中国|越南|中文|世界)/.test(w))py=py.toLowerCase();
 return[w,py,h.replace('tế  dụng','tế hiệu dụng').trim(),m,null,NOTE[w]||null]};
const LES=[];let unit='',cur;for(const l of fs.readFileSync(SRC+'lessons.txt','utf8').split('\n')){if(l.startsWith('## '))unit=l.slice(3);else if(l.startsWith('# ')){const[t,v]=l.slice(2).split('|');LES.push(cur={t,v,unit,w:[],s:[]})}else if(l.startsWith('g|'))cur.g=l.slice(2).split('|');else if(l.startsWith('w|'))cur.w=l.slice(2).split('|').map(x=>ent(...x.split('=')));else if(l.startsWith('s|')){const k=l.indexOf('=');cur.s.push([l.slice(2,k),l.slice(k+1)])}}
for(const l of LES){for(const w of l.w){const s=l.s.find(s=>s[0].split(' ').includes(w[0]));if(s)w[4]=s}l.g.push(l.s[0][0].replace(/ /g,''),l.s[0][1])}
const KH=require('./khoa.cjs'),COURSES=KH.load(),tw=new Set(COURSES.flatMap(c=>c.units).flatMap(u=>u.items).flatMap(l=>l.w||[]).map(w=>w[0]));
for(const l of LES)for(const w of l.w)tw.add(w[0]);const score=w=>tw.has(w)?1:HM.has(w)?1.05:D[w]&&[...w].length<6?1.35:0;
for(const c of COURSES)for(const u of c.units)for(const l of u.items){if(l.k!=='l')continue;const own=new Set(l.w.map(w=>w[0]));l.w=l.w.map(([w,m,p])=>{const e=ent(w,m);if(p)e[1]=p;return e});l.s=l.s.map(([z,v])=>[KH.cut(z,w=>own.has(w)?.9:score(w)).flatMap(([t,h])=>h?[t]:[...t]).join(' ').replace(/ +/g,' '),v]);for(const w of l.w){const s=l.s.find(s=>s[0].replace(/ /g,'').includes(w[0]));if(s)w[4]=s}if(l.g&&l.s[0])l.g.push(l.s[0][0].replace(/ /g,''),l.s[0][1])}
// ngữ pháp: đặt mỗi bài sau bài từ vựng đầu tiên đã dạy gần đủ chữ dùng trong ví dụ
const GRAM=[];{let c=0,g;for(const raw of fs.readFileSync(SRC+'nguphap.txt','utf8').split('\n')){const l=raw.trim();if(!l)continue;if(l.startsWith('## ')){c=+l.slice(3);continue}
 if(l.startsWith('# ')){const[t,f,k]=l.slice(2).split('|');GRAM.push(g={n:GRAM.length,c,t,f,k:k.split(','),e:[],x:[],s:[],q:[],tr:[],o:null});continue}
 const[k,...r]=l.split('|');if(k==='e')g.e.push(r[0]);else if(k==='x')g.x.push(r);else if(k==='s')g.s.push([KH.cut(r[0],score).flatMap(([t,h])=>h?[t]:[...t]).join(' ').replace(/ +/g,' '),r[1]]);else if(k==='f')g.q.push([r[0],r.slice(1,-1),r.at(-1)]);else if(k==='t')g.tr.push(r);else if(k==='o')g.o=r;else throw Error('ngu phap: '+l)}
 const kn=new Set(),han=t=>[...t].filter(x=>/\p{Script=Han}/u.test(x)),add=ws=>ws.forEach(w=>han(w[0]).forEach(x=>kn.add(x)));const seq=[LES.map((l,i)=>['l'+i,l.w]),...COURSES.map(co=>{let k=0;return co.units.flatMap(u=>u.items.map(l=>[l.id||'c'+co.n+'-'+k++,l.w||[]]))})];
 seq.forEach((ls,ci)=>{const gs=GRAM.filter(g=>g.c===ci),need=gs.map(g=>[...new Set(han([...g.s.map(x=>x[0]),...g.tr.map(x=>x[1])].join('')))]),best=gs.map(()=>[-1,0]);ls.forEach(([id,w],i)=>{add(w);gs.forEach((g,j)=>{const cov=need[j].filter(x=>kn.has(x)).length/need[j].length;if(!g.at&&cov>=.9){g.at=id;g.i=i}if(cov>best[j][0])best[j]=[cov,id,i]})});gs.forEach((g,j)=>{if(!g.at){g.at=best[j][1];g.i=best[j][2]}});
  if(!ci){gs.forEach((g,j)=>g.at='l'+[1,2,5,4,6,7,10,12,11,13,14,18,17,19][j]);return}
  let last=-1;const gap=Math.max(1,Math.floor(ls.length/(gs.length+1)));gs.forEach((g,j)=>{const want=Math.max(g.i,ci?Math.min(ls.length-1,j*gap):0);if(want>last&&want!==g.i){g.at=ls[want][0];g.i=want}last=g.i})});
 console.log('ngu phap',GRAM.length,GRAM.map(g=>g.at).join(' '))}
const TER=[];for(const l of fs.readFileSync(SRC+'terms.txt','utf8').split('\n')){if(l.startsWith('#')){const p=l.split('|');TER.push({t:p[1],zh:p[2],w:[]})}else if(l){const[w,m,z,v]=l.split('|');const e=ent(w,m);e[4]=[z,v];TER.at(-1).w.push(e)}}
const main={EVAL:fs.readFileSync(SRC+'chamthu.txt','utf8').split('\n').filter(l=>/\|[DS](\||$)/.test(l)).map(l=>l.split('|')),GRAM,COURSES,LESSONS:LES,PINYIN:require(SRC+'pin.cjs'),TERMS:TER,READINGS:require(SRC+'readings.cjs')};
const lex=new Set([...HM.keys(),...LES.flatMap(l=>l.w),...TER.flatMap(t=>t.w)].map(x=>Array.isArray(x)?x[0]:x));
const big=[];for(const s in D){const n=[...s].length;if(HM.has(s)||n>5||!/^\p{Script=Han}+$/u.test(s))continue;const d=D[s].find(d=>!/^[A-Z]/.test(d.p)&&clean(d.m,40))||D[s].find(d=>clean(d.m,40));if(d)big.push([s,mark(s,d.p),hv(d.t,d.p),clean(d.m,40)])}
const ch=new Set([...LES.flatMap(l=>l.w.map(w=>w[0])),...COURSES.filter(c=>c.n<4).flatMap(c=>c.units).flatMap(u=>u.items).flatMap(l=>(l.w||[]).map(w=>w[0])),...TER.flatMap(t=>t.w.map(w=>w[0])),...main.PINYIN.map(p=>p.face)].join(''));
const ST={};for(const c of ch){try{ST[c]=JSON.parse(fs.readFileSync(lp('hanzi-writer-data/'+c+'.json')))}catch{console.log('thieu net',c)}}
// giọng người: từ trong app (24k) và âm tiết luyện thanh
const AU={},AD=DL+'giong/',b64=f=>fs.readFileSync(f).toString('base64');for(const w of [...LES.flatMap(l=>l.w),...COURSES.flatMap(c=>c.units).flatMap(u=>u.items).flatMap(l=>l.w||[]),...TER.flatMap(t=>t.w)].map(w=>w[0]))if(w!=='那'&&fs.existsSync(AD+'w/'+w+'.24.mp3'))AU[w]=b64(AD+'w/'+w+'.24.mp3');
for(const c of fs.readFileSync(SRC+'app.js','utf8').match(/const TS=(.*);/)[1].match(/\p{Script=Han}/gu)){const f=AD+'s/'+pinyin(c,{toneType:'num'})+'.mp3';if(fs.existsSync(f))AU[c]=b64(f)}
const js=o=>JSON.stringify(o).replace(/</g,'\\u003c');
const lib=p=>fs.readFileSync(p,'utf8').replace(/<\/script/gi,'<\\/script').replace(/\/\/# sourceMappingURL.*$/gm,'');
const data=(id,o)=>`<script type="application/json" id="${id}">${js(o)}</script>\n`;
const html=`<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><title>Nhất Quán: tiếng Trung kinh tế</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Be+Vietnam+Pro:wght@400;500;600;700&family=Noto+Sans+SC:wght@400;500;600&display=swap" media="print" onload="this.media='all'">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/lxgw-wenkai-webfont@1.7.0/lxgwwenkai-regular.css" media="print" onload="this.media='all'">
<style>${fs.readFileSync(SRC+'app.css','utf8')}</style></head><body>
<header></header><main id="main"><div class="wrap"><h1>Đang mở app...</h1></div></main><nav aria-label="Các phần"></nav><div id="pop" hidden role="dialog" aria-label="Tra từ"></div>
${data('d-main',main)}${data('d-hsk',H)}${data('d-dict',big)}${data('d-strokes',ST)}${data('d-audio',AU)}
<script>${lib(lp('pinyin-pro/dist/index.js'))}</script>
<script>${lib(lp('ts-fsrs/dist/index.umd.js'))}</script>
<script>${lib(lp('hanzi-writer/dist/hanzi-writer.min.js'))}</script>
<script>${lib(SRC+'pitch.js')}</script>
<script>${lib(SRC+'look.js')}</script>
<script>${lib(SRC+'app.js')}</script></body></html>`;
if(process.env.MOTFILE)fs.writeFileSync(process.env.MOTFILE,html);
// bản web: dữ liệu nặng nằm ở file riêng, trình duyệt giữ lại nên lần sau mở nhanh và mở được khi mất mạng
const W=RA;fs.mkdirSync(W,{recursive:true});for(const f of fs.readdirSync(W))if(/^data-/.test(f))fs.unlinkSync(W+f);
const pack='self.DATA='+JSON.stringify({'d-main':JSON.stringify(main),'d-hsk':JSON.stringify(H),'d-dict':JSON.stringify(big),'d-strokes':JSON.stringify(ST),'d-audio':JSON.stringify(AU)}).replace(/[\u2028\u2029]/g,'')+';',hash=t=>require('crypto').createHash('sha1').update(t).digest('hex').slice(0,10),dn='data-'+hash(pack)+'.js';fs.writeFileSync(W+dn,pack);
let web=html;for(const id of['d-main','d-hsk','d-dict','d-strokes','d-audio']){const a=web.indexOf(`<script type="application/json" id="${id}">`),b=web.indexOf('</script>',a)+9;web=web.slice(0,a)+web.slice(b)}
web=web.replace('<title>',()=>'<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon.png"><link rel="apple-touch-icon" href="icon.png"><meta name="theme-color" content="#ffb11a"><meta name="robots" content="noindex"><title>').replace('</nav><div id="pop"',()=>'</nav><div id="pop"').replace('<script>',()=>`<script src="${dn}"></script><script>`).replace('</body>',()=>"<script>if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})</script></body>");
fs.writeFileSync(W+'index.html',web);
fs.writeFileSync(W+'manifest.webmanifest',JSON.stringify({name:'Nhất Quán',short_name:'Nhất Quán',start_url:'./',display:'standalone',background_color:'#ffffff',theme_color:'#ffb11a',icons:[{src:'icon.png',sizes:'512x512',type:'image/png'}]}));
fs.writeFileSync(W+'sw.js',`const C='nq-1',D='${dn}';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./',D,'icon.png','manifest.webmanifest'])))});
self.addEventListener('activate',e=>e.waitUntil(caches.open(C).then(async c=>{for(const k of await c.keys())if(/data-/.test(k.url)&&!k.url.endsWith(D))await c.delete(k)}).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(/data-/.test(u.pathname))return e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request)))});
`);fs.writeFileSync(W+'.nojekyll','');console.log('web index KB',Math.round(web.length/1e3),dn);
console.log('size MB',(html.length/1e6).toFixed(1),Buffer.byteLength(html)/1e6,'dict',big.length,'strokes',ch.size);
console.log(TER.flatMap(t=>t.w).filter(w=>/率|边际|内卷|监管|丝|央行/.test(w[0])).map(w=>w.slice(0,3).join('|')).join(' ; '))
