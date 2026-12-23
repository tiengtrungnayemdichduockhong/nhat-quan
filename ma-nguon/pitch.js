/* Đo cao độ và chấm thanh điệu. Chạy ngay trên máy, không gửi âm thanh đi đâu. */
const Pitch=(()=>{
 const SR=8000,HOP=80,WIN=320;
 // cao độ + năng lượng mỗi 10 ms
 function track(x,sr){
  const k=sr/SR,n=Math.floor(x.length/k),y=new Float32Array(n);
  for(let i=0;i<n;i++){let s=0,c=0;for(let j=Math.floor(i*k);j<Math.min(x.length,Math.max(Math.floor(i*k)+1,Math.floor((i+1)*k)));j++){s+=x[j];c++}y[i]=s/c}
  let m=0;for(const v of y)m+=v;m/=n||1;for(let i=0;i<n;i++)y[i]-=m;
  const lo=Math.floor(SR/480),hi=Math.ceil(SR/65),F=Math.max(0,Math.floor((n-WIN-hi)/HOP)),en=[],cand=[];
  for(let f=0;f<F;f++){const o=f*HOP;let e0=0;for(let i=0;i<WIN;i++)e0+=y[o+i]*y[o+i];en.push(10*Math.log10(e0/WIN+1e-10));
   const r=new Float32Array(hi+2);let e1=0;for(let i=0;i<WIN;i++)e1+=y[o+lo-1+i]**2;
   for(let l=lo-1;l<=hi;l++){let s=0;for(let i=0;i<WIN;i++)s+=y[o+i]*y[o+l+i];r[l]=s/Math.sqrt(e0*e1+1e-12);e1+=y[o+l+WIN]**2-y[o+l]**2}
   const c=[];for(let l=lo;l<hi;l++)if(r[l]>.3&&r[l]>=r[l-1]&&r[l]>r[l+1]){const a=r[l-1],b=r[l],d=r[l+1],p=(a-d)/(2*(a-2*b+d)||1);c.push([12*Math.log2(SR/(l+p)/55),b-.0006*l])}
   c.sort((a,b)=>b[1]-a[1]);cand.push(c.slice(0,5))}
  const top=[...en].sort((a,b)=>b-a)[Math.floor(en.length*.05)]??-100;
  // Viterbi: chọn đường cao độ liền mạch
  let P=[];const back=[];for(let f=0;f<F;f++){const quiet=en[f]<top-32,S=[[null,quiet?0:.5],...(quiet?[]:cand[f].map(([s,r])=>[s,1-r]))],B=[],N=[];
   for(const[s,c]of S){let best=f?1e9:0,bi=0;for(let j=0;j<P.length;j++){const q=P[j],t=(s===null)!==(q[0]===null)?.35:s===null?0:Math.min(1.2,Math.abs(s-q[0])*.13);if(q[1]+t<best){best=q[1]+t;bi=j}}B.push(bi);N.push([s,best+c])}back.push([S.map(z=>z[0]),B]);P=N}
  const st=Array(F).fill(null);let j=0;P.forEach((q,i)=>{if(q[1]<P[j][1])j=i});for(let f=F-1;f>=0;f--){st[f]=back[f][0][j];j=back[f][1][j]}
  return{st,en,top}}
 // chia câu thành n âm tiết: tìm chỗ năng lượng lõm, giữ độ dài hợp lý. Không dùng thanh điệu mong đợi để khỏi thiên vị.
 function split({st,en,top},n){
  let a=0,b=en.length-1;while(a<b&&en[a]<top-28)a++;while(b>a&&en[b]<top-28)b--;
  if(b-a<n*7)return null;const e=en.map((v,i)=>{let s=0,c=0;for(let k=-2;k<=2;k++)if(en[i+k]!==undefined){s+=Math.max(en[i+k],top-35);c++}return(s/c-top)/10+(st[i]===null?-.8:0)});
  const L=b-a+1,mean=L/n;let C=[new Map([[a,[0,null]]])];
  for(let s=1;s<=n;s++){const M=new Map(),ends=s===n?[b+1]:Array.from({length:L},(_,i)=>a+i+1);for(const q of ends){let best=null;for(const[p,v]of C[s-1]){const d=q-p;if(d<7)continue;const c=v[0]+1.6*Math.log(d/mean)**2+(s===n?0:e[q]*.9);if(!best||c<best[0])best=[c,p]}if(best)M.set(q,best)}C.push(M)}
  const seg=[];let q=b+1;for(let s=n;s>0;s--){const z=C[s].get(q);if(!z)return null;seg.unshift([z[1],q]);q=z[1]}return seg}
 const med=a=>{const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)]};
 // đường nét 11 điểm của một âm tiết
 function contour(st,[a,b]){let runs=[],r=null;for(let i=a;i<b;i++){if(st[i]===null){r=null;continue}if(r&&Math.abs(st[i]-st[i-1])<4)r.push(i);else runs.push(r=[i])}
  runs=runs.filter(x=>x.length>=5);if(!runs.length)return null;const mx=Math.max(...runs.map(x=>x.length));const u=runs.filter(x=>x.length>=mx*.3).flat();
  const t0=u[0],t1=u.at(-1),k0=t0+(t1-t0)*.1,k1=t1-(t1-t0)*.06,pts=[];
  for(let i=0;i<11;i++){const t=k0+(k1-k0)*i/10;let w=0,s=0;for(const j of u){const g=Math.exp(-(((j-t)/2)**2));w+=g;s+=g*st[j]}pts.push(w>1e-6?s/w:null)}
  for(let i=0;i<11;i++)if(pts[i]===null)pts[i]=pts[i-1]??pts.find(z=>z!==null);return{pts,len:u.length,from:t0,to:t1}}
 const range=st=>{const v=st.filter(z=>z!==null).sort((a,b)=>a-b);return v.length?{lo:v[Math.floor(v.length*.05)],hi:v[Math.floor(v.length*.95)]}:null};
 // mẫu thanh điệu theo thang 5 bậc
 const T={1:x=>4.7,2:x=>x<.3?2.7-.2*x:2.64+2.2*((x-.3)/.7)**1.1,3:x=>x<.5?2.3-2.4*x:1.1+1.7*((x-.5)/.5)**1.5,'3h':x=>2.5-1.5*Math.min(1,x*1.3),4:x=>x<.15?4.8:4.8-3.4*(x-.15)/.85};
 const shape=k=>Array.from({length:11},(_,i)=>T[k](i/10));
 function cost(p,k,known){const q=shape(k),mp=p.reduce((a,b)=>a+b)/11,mq=q.reduce((a,b)=>a+b)/11;let s=0;for(let i=0;i<11;i++)s+=((p[i]-mp)-(q[i]-mq))**2;return Math.sqrt(s/11)+Math.abs(mp-mq)*(known?W.lv:W.lv0)}
 // vị trí: 0 = âm tiết đứng riêng hoặc đầu, 1 = âm tiết sau (giọng tự nhiên hạ dần)
 const V={0:{1:[shape(1)],2:[shape(2),[2,1.8,1.7,1.7,1.8,2,2.4,2.8,3.2,3.6,3.8]],3:[shape(3),shape('3h'),[4,3.6,3.2,2.9,2.7,2.6,2.7,2.9,3.3,3.8,4.3]],4:[shape(4),[4.9,4.9,4.8,4.7,4.6,4.4,4.2,3.9,3.7,3.4,3.1]]},
  1:{1:[[3.7,3.7,3.6,3.6,3.6,3.6,3.6,3.6,3.6,3.6,3.6]],2:[[1.2,1,.9,.9,1,1.1,1.4,1.9,2.3,2.7,2.9],[2.2,2,1.9,2,2.1,2.3,2.6,3,3.4,3.8,4]],3:[[1.4,1,.9,.8,.7,.7,.8,.9,1,1.2,1.5],[2.2,1.7,1.4,1.1,1,1,1.1,1.4,1.8,2.2,2.6]],4:[[4,3.9,3.6,3.3,3,2.5,2.1,1.7,1.5,1.4,1.3],[3.3,3.2,2.9,2.6,2.4,2,1.8,1.6,1.3,1.2,1.1],[4.5,4.4,4.2,4,3.7,3.4,3.1,2.8,2.5,2.3,2.2]]}};
 function cost(p,k,known,pos){let m=1e9,best;const mp=p.reduce((a,b)=>a+b)/11;for(const q of pos===2?[...V[0][k],...V[1][k]]:V[pos][k]){const mq=q.reduce((a,b)=>a+b)/11;let s=0;for(let i=0;i<11;i++)s+=((p[i]-mp)-(q[i]-mq))**2;const c=Math.sqrt(s/11)+Math.abs(mp-mq)*(known?W.lv:W.lv0);if(c<m){m=c;best=q}}return[m,best]}
 const W={lv:.38,lv0:.18,mar:.2,near:.45};
 function grade(x,sr,tones,cal){const tr=x.st?x:track(x,sr),v=tr.st.filter(z=>z!==null);if(v.length<8||tr.top<-52)return{err:'quiet'};
  const seg=split(tr,tones.length);if(!seg)return{err:'short'};
  const own=range(tr.st);let R=cal||own;const span=Math.max(R.hi-R.lo,cal?6:9);if(!cal){const c=(R.hi+R.lo)/2;R={lo:c-span/2,hi:c+span/2}}
  const out=seg.map((g,i)=>{const c=contour(tr.st,g);if(!c)return{want:tones[i],ok:null};const p=c.pts.map(z=>1+4*(z-R.lo)/span);
   const last=i===tones.length-1;if(tones[i]===5)return{want:5,ok:null,p,g};const ps=!i?0:last?1:2,cs={},qs={};for(const k of[1,2,3,4])[cs[k],qs[k]]=cost(p,k,cal,ps);
   const got=+Object.keys(cs).sort((a,b)=>cs[a]-cs[b])[0],d=cs[tones[i]]-cs[got],ok=d<=W.mar;return{want:tones[i],raw:got,ok,near:!ok&&d<=W.near,d,p,g,q:qs[tones[i]]}});
  return{syl:out,range:own,tr}}
 return{track,split,contour,range,grade,shape,W}})();
if(typeof module!=='undefined')module.exports=Pitch;
