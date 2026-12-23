// đọc các file khoa/N.txt thành khóa học
const fs=require('fs'),path=require('path');
const cut=(t,score)=>{const out=[];for(const seg of t.split(/((?:\p{Script=Han})+)/u)){if(!seg)continue;if(!/\p{Script=Han}/u.test(seg[0])){out.push([seg,0]);continue}
 const c=[...seg],n=c.length,b=Array(n+1).fill(null);b[0]=[0,0];for(let i=0;i<n;i++)for(let k=1;k<=8&&i+k<=n;k++){const w=c.slice(i,i+k).join(''),h=score(w);if(!h&&k>1)continue;const s=b[i][0]+(h||3)+(k===1?.15:0);if(!b[i+k]||s<b[i+k][0])b[i+k]=[s,i]}
 const r=[];for(let j=n;j>0;j=b[j][1])r.unshift([c.slice(b[j][1],j).join(''),1]);out.push(...r)}return out};
const META=JSON.parse(fs.readFileSync(path.join(__dirname,'khoa/khoa.json'),'utf8'));
// bài viết ngắn cho các cấp đầu: có id riêng (v0, v1...) nên không làm lệch id các bài cũ
const VIET=[];{let l;for(const raw of fs.readFileSync(path.join(__dirname,'viet.txt'),'utf8').split('\n')){const x=raw.trim();if(!x)continue;if(x.startsWith('# ')){const[h,t,v]=x.slice(2).split('|'),[c,u]=h.split(' ').map(Number);VIET.push({c,u,l:l={k:'v',id:'v'+VIET.length,t,v,s:[],q:[]}})}else if(x[0]==='!')(l.x??=[]).push(x.slice(1).split('|'));else l.s.push(x.split('|'))}}
const load=()=>META.filter(m=>fs.existsSync(path.join(__dirname,'khoa',m.n+'.txt'))).map(m=>{const units=[];let u,l;for(const raw of fs.readFileSync(path.join(__dirname,'khoa',m.n+'.txt'),'utf8').split('\n')){const x=raw.trim();if(!x)continue;
 if(x.startsWith('## ')){const[t,zh]=x.slice(3).split('|');units.push(u={t,zh,items:[]})}
 else if(x.startsWith('# ')){const[t,v]=x.slice(2).split('|');u.items.push(l={k:'l',t,v,w:[],s:[]})}
 else if(x.startsWith('g|'))l.g=x.slice(2).split('|');
 else if(x.startsWith('w|'))for(const e of x.slice(2).split(/;(?=\p{Script=Han}+(?:\[[^\]]+\])?=)/u)){const m=e.match(/^(\p{Script=Han}+)(?:\[([^\]]+)\])?=(.*)$/u);if(!m)throw Error('tu sai: '+e+' trong '+l.t);l.w.push([m[1],m[3].trim(),m[2]])}
 else if(/^@[dnrv] /.test(x)){const[t,v]=x.slice(3).split('|');u.items.push(l={k:x[1],t,v:v||'',s:[],q:[]})}
 else if(x[0]==='!')(l.x??=[]).push(x.slice(1).split('|'));
 else if(x[0]==='?'){const[q,...o]=x.slice(1).split('|');l.q.push([q,o.map(z=>z.replace(/^\*/,'')),o.findIndex(z=>z[0]==='*')])}
 else{const m=x.match(/^([AB]):(.*)$/),[z,v]=(m?m[2]:x).split('|');l.s.push(m?[z,v,m[1]]:[z,v])}}
 for(const v of VIET)if(v.c===m.n)units[v.u].items.push(v.l);return{...m,units}});
module.exports={load,cut};
