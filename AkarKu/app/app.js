/* AkarKu — logika aplikasi (JavaScript)
 * Dimuat oleh index.html. Untuk Google Apps Script, jalankan ../build.sh
 * agar app.js dan style.css digabung menjadi ../dist/index.html. */
/* ================= Penyimpanan di perangkat ================= */
const KEY='akarku-prototipe-v2';
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}}
const P=Object.assign({users:{},current:null,log:[],pin:null},load());
function save(){try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}}
const U=()=>P.users[P.current];
const KLS=u=>String((u&&(u.kelas||u.code))||"");
function newUser(name,kelas){
  const id='u'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  P.users[id]={name,kelas,created:Date.now(),li:0,lessonDone:false,quizScore:null,quizBest:null,litDone:false,paas:null};
  return id;
}
function logEv(area,q,ans,ok,extra){
  if(!P.current) return;
  const ev=Object.assign({id:P.current+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),uid:P.current,t:Date.now(),area,q:q||'',ans:ans==null?'':String(ans),ok:ok===undefined?null:ok},extra||{});
  P.log.push(ev);
  if(P.log.length>5000) P.log.splice(0,P.log.length-5000);
  queueSync(ev);
  save();
}

/* ================= Rekap online ke Google Sheets =================
   Cara utama: aplikasi dibuka dari Google Apps Script (docs/13) → data dikirim lewat google.script.run.
   Jika dipublikasikan di tempat lain (misalnya Netlify), tempel URL Web App di SYNC_URL. */
const CONFIG={ SYNC_URL:'' };
const GAS=typeof google!=='undefined'&&!!(google.script&&google.script.run);
const SYNC_ON=GAS||/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(CONFIG.SYNC_URL.trim());
function gasCall(fn,arg){return new Promise((ok,no)=>google.script.run.withSuccessHandler(ok).withFailureHandler(no)[fn](arg))}
async function apiPost(body){
  if(GAS) return body.type==='events'?gasCall('saveEventsApi',body.events):gasCall('readDataApi',body.key);
  const res=await fetch(CONFIG.SYNC_URL.trim(),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)});
  return res.json();
}
if(!Array.isArray(P.outbox)) P.outbox=[];
let flushTimer=null, flushing=false;
function queueSync(ev){
  if(!SYNC_ON) return;
  const u=P.users[ev.uid]||{};
  P.outbox.push(Object.assign({name:u.name||'',kelas:KLS(u)},ev));
  if(P.outbox.length>3000) P.outbox.splice(0,P.outbox.length-3000);
  clearTimeout(flushTimer); flushTimer=setTimeout(flush,1500);
}
async function flush(){
  if(!SYNC_ON||flushing||!P.outbox.length||navigator.onLine===false) return;
  flushing=true; let more=false;
  try{
    const j=await apiPost({type:'events',events:P.outbox.slice(0,50)});
    if(j&&j.ok&&Array.isArray(j.ids)){ const done=new Set(j.ids); P.outbox=P.outbox.filter(e=>!done.has(e.id)); save(); more=P.outbox.length>0; }
  }catch(_){ /* dicoba lagi nanti */ }
  finally{ flushing=false; }
  if(more) setTimeout(flush,500);
}
window.addEventListener('online',flush);
setInterval(flush,20000);

/* ================= Util ================= */
const R=b=>`<span class="rad"><span class="s">√</span><span class="b">${b}</span></span>`;
const RI=(n,b)=>n===2?R(b):`<span class="rad"><sup class="idx">${n}</sup><span class="s">√</span><span class="b">${b}</span></span>`;
const H=x=>`<mark class="hl">${x}</mark>`;
const FR=(x,y)=>`<span class="frac"><span class="vh">(</span><span class="fn">${x}</span><span class="vh">)/(</span><span class="fd">${y}</span><span class="vh">)</span></span>`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const strip=h=>String(h).replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim();
const num=n=>Number(n).toLocaleString('id-ID');
const dec=x=>Number(x).toLocaleString('id-ID',{maximumFractionDigits:4});
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){const t=b;b=a%b;a=t}return a}
function lpsf(n){for(let k=Math.floor(Math.sqrt(n));k>=1;k--){if(n%(k*k)===0)return k*k}return 1}
function factor(n){const f=[];let d=2;while(d*d<=n){let e=0;while(n%d===0){n/=d;e++}if(e)f.push([d,e]);d+=d===2?1:2}if(n>1)f.push([n,1]);return f}
function ipow(b,e){let r=1;for(let i=0;i<e;i++)r*=b;return r}
function simplifyN(b,n){const f=factor(b);let k=1,m=1;f.forEach(([p,e])=>{k*=ipow(p,Math.floor(e/n));m*=ipow(p,e%n)});return {k,m,f}}
function iroot(b,n){let k=Math.floor(Math.pow(b,1/n)+1e-9);while(k>0&&ipow(k,n)>b)k--;while(ipow(k+1,n)<=b)k++;return k}
const supN=n=>n===2?'²':n===3?'³':`<sup>${n}</sup>`;
const CRN=(c,n,m)=>m===1?num(c):(c===1?'':num(c))+RI(n,num(m));
const CR=(c,m)=>CRN(c,2,m);
const CRs=(c,m)=>c===0?'0':(c<0?'−':'')+CR(Math.abs(c),m);
const idxName=n=>n===2?'akar kuadrat':n===3?'akar pangkat tiga':'akar pangkat '+n;
const perfName=n=>n===2?'kuadrat sempurna':n===3?'pangkat tiga sempurna (kubik)':'pangkat '+n+' sempurna';
function fracRad(nu,de,m){ if(de<0){nu=-nu;de=-de} const g=gcd(nu,de)||1; nu/=g; de/=g; const neg=nu<0,a=Math.abs(nu); if(de===1) return (neg?'−':'')+CR(a,m); return (neg?'−':'')+FR(CR(a,m),num(de)); }
function fmtInput(s){if(!s)return'';const i=s.indexOf('√');if(i<0)return esc(s);return esc(s.slice(0,i))+R(s.slice(i+1)||'&nbsp;&nbsp;')}
function parse(s){ const m=/^(\d*)(?:√(\d+))?$/.exec(s); if(!s||!m||(s.includes('√')&&!m[2])) return null; if(!m[1]&&!m[2]) return null; return {a:m[1]?parseInt(m[1],10):1,b:m[2]?parseInt(m[2],10):1}; }
function mk(c,k,m){return {c,k,m,n:k*k*m,coef:c*k}}
const problemHTML=q=>(q.c>1?q.c:'')+R(q.n);
const problemPlain=q=>(q.c>1?q.c:'')+'√'+q.n;
function solution(q){
  const k2=q.k*q.k;
  if(q.c===1) return `${R(q.n)} = ${R(H(k2)+' × '+q.m)} = ${H(q.k)}${R(q.m)}`;
  return `${q.c}${R(q.n)} = ${q.c} × ${R(H(k2)+' × '+q.m)} = ${q.c} × ${q.k}${R(q.m)} = ${H(q.coef)}${R(q.m)}`;
}
function check(input,q){
  const v=parse(input);
  if(!v) return {ok:false,msg:'Tulis jawaban dalam bentuk a√b, misalnya 6√2.',invalid:true};
  const {a,b}=v,E=q.coef,m=q.m,k2=q.k*q.k, equiv=a*a*b===E*E*m;
  if(equiv&&lpsf(b)===1) return {ok:true,msg:`Tepat! ${solution(q)}`};
  if(equiv) return {ok:false,msg:`Hampir! Nilainya sudah benar, tetapi ${b} masih punya faktor kuadrat sempurna ${H(lpsf(b))}. Sederhanakan lagi.`};
  if(a===m&&b===E) return {ok:false,msg:`Tertukar. Angka yang keluar dari akar adalah ${E}, sedangkan ${m} tetap di dalam akar.`};
  if(a===k2*q.c&&b===m) return {ok:false,msg:`Ingat, yang keluar adalah akarnya: ${R(k2)} = ${q.k}, bukan ${k2}.`};
  if(q.c>1&&a===q.k&&b===m) return {ok:false,msg:`Hampir! Jangan lupa angka ${q.c} di depan: ${q.c} × ${q.k} = ${E}.`};
  if(a===E&&b!==m) return {ok:false,msg:`Angka di luar akar sudah benar. Cek lagi angka di dalam akar: ${q.n} ÷ ${k2} = ${m}.`};
  return {ok:false,msg:`Belum tepat. Cari kuadrat sempurna terbesar yang membagi ${q.n}, yaitu ${k2}.`};
}
function gen(level,avoid){
  const ms=[2,3,5,6,7,10,11];
  for(let t=0;t<500;t++){
    let c=1,k=rnd(2,10),m=pick(ms),n=k*k*m,ok=false;
    if(level==='mudah') ok=n>=8&&n<=50; else if(level==='sedang') ok=n>50&&n<=200;
    else { if(Math.random()<.5){ok=n>200&&n<=600}else{c=rnd(2,4);ok=n>=8&&n<=75} }
    if(ok&&n!==avoid) return mk(c,k,m);
  }
  return mk(1,3,2);
}
const approx=x=>x.toFixed(2).replace('.',',');
const fmtTime=t=>new Date(t).toLocaleString('id-ID',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});

/* ================= Ilustrasi (SVG) ================= */
const MASCOT=(cls='',style='')=>`<img class="kaka ${cls}" src="${KAKA_IMG}" alt="KAKA, maskot AkarKu" ${style?`style="${style}"`:''} draggable="false">`;
const illTile=label=>`<svg class="ill" viewBox="0 0 240 160" role="img" aria-label="Ubin persegi dengan luas ${label}, panjang sisinya belum diketahui">
 <rect x="70" y="14" width="104" height="104" rx="12" fill="#FFF5D1" stroke="#8061C9" stroke-width="3"/>
 <path d="M122 14v104M70 66h104" stroke="#BCA5F5" stroke-width="2" stroke-dasharray="5 5"/>
 <rect x="86" y="54" width="72" height="26" rx="13" fill="#fff"/>
 <text x="122" y="72" text-anchor="middle" font-size="15" font-weight="900" fill="#221C35">${label}</text>
 <path d="M70 132h104" stroke="#5B3FA3" stroke-width="2"/><path d="M70 127v10M174 127v10" stroke="#5B3FA3" stroke-width="2"/>
 <text x="122" y="153" text-anchor="middle" font-size="14" font-weight="800" fill="#5B3FA3">sisi = ?</text>
 <path d="M56 14v104" stroke="#5B3FA3" stroke-width="2"/><path d="M51 14h10M51 118h10" stroke="#5B3FA3" stroke-width="2"/>
 <text x="44" y="71" text-anchor="end" font-size="14" font-weight="800" fill="#5B3FA3">?</text>
</svg>`;
const illTileBox=()=>`<svg class="ill" viewBox="0 0 300 180" role="img" aria-label="Ubin bersisi sekitar 7,07 cm di samping kotak bersisi 7 cm. Ubin sedikit lebih besar.">
 <rect x="20" y="30" width="108" height="108" rx="10" fill="#FFF5D1" stroke="#8061C9" stroke-width="3"/>
 <path d="M74 30v108M20 84h108" stroke="#BCA5F5" stroke-width="2" stroke-dasharray="5 5"/>
 <text x="74" y="160" text-anchor="middle" font-size="13" font-weight="900" fill="#221C35">Ubin</text>
 <text x="74" y="176" text-anchor="middle" font-size="12" font-weight="700" fill="#5B3FA3">sisi ≈ 7,07 cm</text>
 <path d="M172 52l14-14h96l-14 14z" fill="#BCA5F5"/>
 <rect x="172" y="52" width="96" height="86" fill="#E4F2FE" stroke="#4A90C8" stroke-width="3"/>
 <path d="M268 52l14-14v86l-14 14z" fill="#8BC5F5"/>
 <text x="220" y="100" text-anchor="middle" font-size="22">📦</text>
 <text x="220" y="160" text-anchor="middle" font-size="13" font-weight="900" fill="#221C35">Kotak</text>
 <text x="220" y="176" text-anchor="middle" font-size="12" font-weight="700" fill="#5B3FA3">sisi dalam 7 cm</text>
 <text x="150" y="92" text-anchor="middle" font-size="26" font-weight="900" fill="#C2410C">?</text>
</svg>`;
const illDots=()=>{
  const g=(n,x)=>{let s='';for(let i=0;i<n;i++)for(let j=0;j<n;j++)s+=`<circle cx="${x+j*14}" cy="${30+i*14}" r="5" fill="${n===3?'#8061C9':n===2?'#8BC5F5':'#E6B93A'}"/>`;return s};
  return `<svg class="ill" viewBox="0 0 280 120" role="img" aria-label="Titik-titik membentuk persegi: 2 kali 2 sama dengan 4, 3 kali 3 sama dengan 9, 4 kali 4 sama dengan 16">
  ${g(2,30)}${g(3,105)}${g(4,190)}
  <text x="37" y="105" text-anchor="middle" font-size="13" font-weight="800" fill="#221C35">2 × 2 = 4</text>
  <text x="119" y="105" text-anchor="middle" font-size="13" font-weight="800" fill="#221C35">3 × 3 = 9</text>
  <text x="211" y="105" text-anchor="middle" font-size="13" font-weight="800" fill="#221C35">4 × 4 = 16</text></svg>`;
};
const illTree=()=>`<svg class="ill" viewBox="0 0 260 150" role="img" aria-label="Pohon faktor: 72 sama dengan 36 kali 2, dan 36 sama dengan 6 kali 6">
 <path d="M130 34L82 82M130 34l48 48M82 100l-28 26M82 100l28 26" stroke="#BCA5F5" stroke-width="3"/>
 <circle cx="130" cy="28" r="22" fill="#8061C9"/><text x="130" y="34" text-anchor="middle" font-size="17" font-weight="900" fill="#fff">72</text>
 <circle cx="82" cy="90" r="22" fill="#FFE18A" stroke="#C2410C" stroke-width="3"/><text x="82" y="96" text-anchor="middle" font-size="17" font-weight="900" fill="#221C35">36</text>
 <circle cx="178" cy="90" r="20" fill="#E4F2FE"/><text x="178" y="96" text-anchor="middle" font-size="17" font-weight="900" fill="#221C35">2</text>
 <circle cx="54" cy="134" r="14" fill="#EFE8FF"/><text x="54" y="139" text-anchor="middle" font-size="14" font-weight="900" fill="#221C35">6</text>
 <circle cx="110" cy="134" r="14" fill="#EFE8FF"/><text x="110" y="139" text-anchor="middle" font-size="14" font-weight="900" fill="#221C35">6</text>
 <text x="214" y="132" text-anchor="middle" font-size="12" font-weight="800" fill="#C2410C">36 = 6 × 6</text>
 <text x="214" y="146" text-anchor="middle" font-size="12" font-weight="700" fill="#6E6787">kuadrat sempurna</text>
</svg>`;
const illGarden=()=>`<svg class="ill" viewBox="0 0 260 170" role="img" aria-label="Kebun persegi seluas 72 meter persegi dikelilingi pagar kawat">
 <rect x="60" y="14" width="140" height="140" rx="8" fill="#EAF6E4"/>
 <rect x="60" y="14" width="140" height="140" rx="8" fill="none" stroke="#8061C9" stroke-width="3" stroke-dasharray="10 6"/>
 ${[[90,50],[130,44],[170,60],[100,100],[150,110],[175,128]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="#7BC47F"/><circle cx="${x+7}" cy="${y-5}" r="6" fill="#9AD69D"/>`).join('')}
 <rect x="94" y="72" width="72" height="26" rx="13" fill="#fff"/><text x="130" y="90" text-anchor="middle" font-size="15" font-weight="900" fill="#221C35">72 m²</text>
 <text x="32" y="88" text-anchor="middle" font-size="12" font-weight="800" fill="#5B3FA3">kawat</text>
 <text x="32" y="102" text-anchor="middle" font-size="12" font-weight="800" fill="#5B3FA3">34 m</text>
</svg>`;
const illSquare=label=>`<svg class="ill" viewBox="0 0 240 150" role="img" aria-label="Persegi dengan luas ${label}">
 <rect x="72" y="12" width="96" height="96" rx="10" fill="#E4F2FE" stroke="#4A90C8" stroke-width="3"/>
 <rect x="84" y="47" width="72" height="26" rx="13" fill="#fff"/><text x="120" y="65" text-anchor="middle" font-size="14" font-weight="900" fill="#221C35">${label}</text>
 <text x="120" y="132" text-anchor="middle" font-size="14" font-weight="800" fill="#5B3FA3">sisi = ?</text>
</svg>`;
/* Ikon menu */
const ICO={
 book:`<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path d="M6 12q9-4 18 2v26q-9-6-18-2z" fill="#8061C9"/><path d="M42 12q-9-4-18 2v26q9-6 18-2z" fill="#BCA5F5"/><path d="M24 14v26" stroke="#fff" stroke-width="2"/></svg>`,
 pencil:`<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path d="M10 38l4-12L32 8l8 8-18 18z" fill="#FFE18A" stroke="#221C35" stroke-width="2" stroke-linejoin="round"/><path d="M10 38l4-12 8 8z" fill="#F6C9A0"/><path d="M28 12l8 8" stroke="#221C35" stroke-width="2"/><path d="M32 8l8 8 3-3-8-8z" fill="#F5A3C7"/></svg>`,
 story:`<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="8" width="36" height="26" rx="10" fill="#8BC5F5"/><path d="M16 34l-2 8 9-8z" fill="#8BC5F5"/><path d="M16 22l3 5 5-11h8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
 trophy:`<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path d="M14 8h20v10a10 10 0 0 1-20 0z" fill="#FFE18A" stroke="#C99A1E" stroke-width="2"/><path d="M14 12H8q0 8 7 9M34 12h6q0 8-7 9" stroke="#C99A1E" stroke-width="2.5" fill="none"/><rect x="21" y="27" width="6" height="8" fill="#C99A1E"/><rect x="14" y="35" width="20" height="6" rx="3" fill="#8061C9"/></svg>`,
 calc:`<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><rect x="10" y="5" width="28" height="38" rx="7" fill="#1F1A2E"/><rect x="14" y="9" width="20" height="9" rx="3" fill="#BCA5F5"/><text x="31" y="16.5" text-anchor="end" font-size="8" font-weight="900" fill="#1F1A2E">√</text>${[0,1,2].map(r=>[0,1,2].map(c=>`<circle cx="${17+c*7}" cy="${24+r*7}" r="2.4" fill="${r===2&&c===2?'#FFE18A':'#fff'}"/>`).join('')).join('')}</svg>`,
 cards:`<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="12" width="24" height="30" rx="5" fill="#8BC5F5" transform="rotate(-10 20 27)"/><rect x="16" y="8" width="24" height="30" rx="5" fill="#FFE18A" transform="rotate(6 28 23)"/><text x="28" y="27" text-anchor="middle" font-size="12" font-weight="900" fill="#221C35">√x</text></svg>`,
 grid:`<svg class="ico" viewBox="0 0 48 48" aria-hidden="true">${[0,1,2].map(r=>[0,1,2].map(c=>`<rect x="${7+c*12}" y="${7+r*12}" width="10" height="10" rx="3" fill="${(r+c)%3===0?'#8061C9':(r+c)%3===1?'#BCA5F5':'#FFE18A'}"/>`).join('')).join('')}</svg>`,
 chart:`<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="24" width="7" height="16" rx="3.5" fill="#BCA5F5"/><rect x="20" y="14" width="7" height="26" rx="3.5" fill="#8061C9"/><rect x="32" y="20" width="7" height="20" rx="3.5" fill="#8BC5F5"/></svg>`
};
const NAVI={
 beranda:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l8-7 8 7v8a2 2 0 0 1-2 2h-3v-6H9v6H6a2 2 0 0 1-2-2z"/></svg>`,
 belajar:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h6"/></svg>`,
 latihan:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4l5 5L9 20H4v-5z"/><path d="M13 6l5 5"/></svg>`,
 soal:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5q0 4 3 5M16 6h3q0 4-3 5M12 13v4M8 20h8"/></svg>`,
 laporan:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 20V12M12 20V5M19 20v-6"/></svg>`
};

/* ---------- Maskot KAKA (gambar KAKA) dan ilustrasi baru ---------- */
const KAKA_IMG='img/kaka.png';
const SCENE=()=>`<svg class="scene" viewBox="0 0 360 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
 <rect width="360" height="170" fill="#D6EEFC"/>
 <circle class="sun" cx="300" cy="40" r="22" fill="#FFE18A"/>
 <g class="cloud"><ellipse cx="60" cy="38" rx="28" ry="11" fill="#fff"/><ellipse cx="80" cy="31" rx="18" ry="12" fill="#fff"/></g>
 <g class="cloud c2"><ellipse cx="190" cy="24" rx="24" ry="9" fill="#fff"/><ellipse cx="206" cy="19" rx="14" ry="10" fill="#fff"/></g>
 <path d="M0 118 Q90 78 180 112 T360 102 V170 H0Z" fill="#A8DDA9"/>
 <path d="M0 140 Q120 108 240 138 T360 132 V170 H0Z" fill="#7BC47F"/>
 ${[[24,104,1],[70,96,.8],[262,92,1.1],[318,100,.9],[150,112,.7]].map(([x,y,s],i)=>`<g class="tree" style="animation-delay:${-i*0.7}s"><rect x="${x-3*s}" y="${y}" width="${6*s}" height="${26*s}" rx="2" fill="#8B5E3C"/><circle cx="${x}" cy="${y-4*s}" r="${18*s}" fill="#5FAE63"/><circle cx="${x-10*s}" cy="${y+4*s}" r="${11*s}" fill="#6FBF73"/><circle cx="${x+10*s}" cy="${y+2*s}" r="${10*s}" fill="#4F9E53"/></g>`).join('')}
 ${[[40,60],[120,40],[230,70],[330,55]].map(([x,y],i)=>`<path class="leaf" style="animation-delay:${-i*1.6}s" d="M${x} ${y}q6-6 12 0q-6 6-12 0z" fill="#7BC47F"/>`).join('')}
</svg>`;
const illDiag=()=>`<svg class="ill" viewBox="0 0 300 170" role="img" aria-label="Sapu tangan persegi bersisi 6 cm dengan garis diagonal, di samping kotak pensil sepanjang 8 cm">
 <rect x="30" y="20" width="110" height="110" rx="8" fill="#FFF5D1" stroke="#8061C9" stroke-width="3"/>
 <path d="M34 126L136 24" stroke="#C2410C" stroke-width="3" stroke-dasharray="7 5"/>
 <text x="85" y="152" text-anchor="middle" font-size="13" font-weight="800" fill="#5B3FA3">sisi 6 cm</text>
 <text x="96" y="70" font-size="14" font-weight="900" fill="#C2410C">d = ?</text>
 <rect x="170" y="70" width="112" height="34" rx="10" fill="#E4F2FE" stroke="#4A90C8" stroke-width="3"/>
 <rect x="182" y="80" width="70" height="14" rx="7" fill="#FFE18A"/><path d="M252 80l14 7-14 7z" fill="#F6C9A0"/>
 <text x="226" y="128" text-anchor="middle" font-size="13" font-weight="800" fill="#5B3FA3">kotak pensil 8 cm</text>
</svg>`;
const illLadder=()=>`<svg class="ill" viewBox="0 0 300 180" role="img" aria-label="Tangga 6 meter bersandar ke tembok, kaki tangga 2 meter dari tembok, tinggi ujung tangga ditanyakan">
 <rect x="200" y="14" width="70" height="140" fill="#EFE8FF" stroke="#BCA5F5" stroke-width="2"/>
 <rect x="208" y="24" width="54" height="20" rx="4" fill="#FFE18A"/><text x="235" y="38" text-anchor="middle" font-size="10" font-weight="900" fill="#221C35">SPANDUK</text>
 <path d="M20 154H290" stroke="#7BC47F" stroke-width="6"/>
 <path d="M120 152L200 34" stroke="#B07A45" stroke-width="6" stroke-linecap="round"/>
 <path d="M132 152L208 40" stroke="#B07A45" stroke-width="6" stroke-linecap="round" opacity=".55"/>
 <text x="140" y="92" font-size="14" font-weight="900" fill="#5B3FA3">6 m</text>
 <path d="M120 166H200" stroke="#5B3FA3" stroke-width="2"/><text x="160" y="178" text-anchor="middle" font-size="12" font-weight="800" fill="#5B3FA3">2 m</text>
 <text x="282" y="98" font-size="15" font-weight="900" fill="#C2410C">?</text>
</svg>`;
const CHEST=st=>`<svg class="chest ${st}" viewBox="0 0 120 104" aria-hidden="true">
 <ellipse cx="60" cy="97" rx="44" ry="5" fill="#221C35" opacity=".12"/>
 ${st==='open'?`<g class="coins"><circle cx="44" cy="44" r="9" fill="#FFD54A" stroke="#C99A1E" stroke-width="2"/><circle cx="62" cy="38" r="9" fill="#FFD54A" stroke="#C99A1E" stroke-width="2"/><circle cx="79" cy="45" r="9" fill="#8BC5F5" stroke="#4A90C8" stroke-width="2"/><path d="M61 14l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#F5A3C7"/></g>`:''}
 <rect x="18" y="52" width="84" height="42" rx="6" fill="#B07A45" stroke="#7A4E25" stroke-width="3"/>
 <rect x="18" y="64" width="84" height="7" fill="#E6B93A"/>
 <g class="lid" ${st==='open'?'transform="rotate(-32 18 54)"':''}><path d="M16 54 Q16 26 60 26 Q104 26 104 54 Z" fill="#C68A4E" stroke="#7A4E25" stroke-width="3"/><path d="M58 26v28" stroke="#E6B93A" stroke-width="6"/></g>
 <rect x="52" y="58" width="16" height="20" rx="3" fill="#E6B93A" stroke="#C99A1E" stroke-width="2"/>
 ${st==='locked'?'<g><rect x="47" y="60" width="26" height="22" rx="4" fill="#6E6787"/><path d="M52 60v-7a8 8 0 0 1 16 0v7" stroke="#6E6787" stroke-width="4" fill="none"/></g>':''}
</svg>`;
Object.assign(ICO,{
 forest:`<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><rect x="21" y="30" width="6" height="12" rx="2" fill="#8B5E3C"/><circle cx="24" cy="20" r="13" fill="#5FAE63"/><circle cx="14" cy="27" r="8" fill="#7BC47F"/><circle cx="34" cy="26" r="8" fill="#4F9E53"/><path d="M19 20l3 4 6-9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
 game:`<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="15" width="38" height="22" rx="11" fill="#8061C9"/><path d="M15 21v10M10 26h10" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="23" r="3" fill="#FFE18A"/><circle cx="37" cy="29" r="3" fill="#8BC5F5"/></svg>`,
 earth:`<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="#8BC5F5"/><path d="M14 16q6 2 6 8t6 6q2 6-2 10M30 9q-2 6 4 8t8 4" stroke="#5FAE63" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`,
 medal:`<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path d="M16 4h7l3 14h-7zM32 4h-7l-3 14h7z" fill="#8061C9"/><circle cx="24" cy="30" r="13" fill="#FFE18A" stroke="#C99A1E" stroke-width="3"/><path d="M24 22l2.5 5.5 6 .5-4.5 4 1.4 5.8L24 34.8l-5.4 3 1.4-5.8-4.5-4 6-.5z" fill="#E6B93A"/></svg>`,
 chestIco:`<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><rect x="7" y="22" width="34" height="18" rx="3" fill="#B07A45"/><path d="M6 23q0-12 18-12t18 12z" fill="#C68A4E"/><rect x="7" y="27" width="34" height="3" fill="#E6B93A"/><rect x="21" y="25" width="6" height="8" rx="1.5" fill="#E6B93A"/></svg>`
});
Object.assign(NAVI,{
 hutan:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l6 9h-3l4 6H5l4-6H6z"/><path d="M12 18v3"/></svg>`,
 tantangan:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10v5M4.5 12.5h5"/><circle cx="16" cy="11.5" r="1"/><circle cx="18.5" cy="14" r="1"/></svg>`,
 misi:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="10" width="18" height="10" rx="2"/><path d="M3 11q0-6 9-6t9 6M3 14h18M11 13h2v3h-2z"/></svg>`,
 prestasi:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="14" r="6"/><path d="M8 3h3l1 5M16 3h-3l-1 5M12 11.5l1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2-1.5-1.4 2-.3z"/></svg>`
});
/* ================= Perayaan ================= */
function celebrate(){
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fx=document.getElementById('fx'); if(!fx) return;
  const cols=['#8061C9','#BCA5F5','#8BC5F5','#FFE18A','#F5A3C7'];
  for(let i=0;i<34;i++){
    const s=document.createElement('span'); s.className='cf';
    s.style.left=Math.random()*100+'%'; s.style.background=cols[i%cols.length];
    s.style.setProperty('--dx',(Math.random()*160-80)+'px'); s.style.setProperty('--rot',(Math.random()*720-360)+'deg');
    s.style.animationDelay=(Math.random()*.25)+'s'; fx.appendChild(s);
  }
  setTimeout(()=>{fx.innerHTML=''},1900);
}

/* ================= Konten Modul M2 ================= */
const LESSON=[
 {kind:'text',title:'Masalah hari ini',tag:'Pembuka',tone:'t-kun',ill:illTile('50 cm²'),html:'<p>Pak Budi punya ubin berbentuk persegi. Luas ubin itu <b>50 cm²</b>.</p><p>Berapa panjang sisi ubin itu? Kita akan menjawabnya di akhir pelajaran.</p>',mx:`sisi = ${R('50')} cm`},
 {kind:'text',title:'Ingat dulu',tag:'Prasyarat',tone:'t-biru',ill:illDots(),html:'<p><b>Kuadrat sempurna</b> adalah hasil kali bilangan dengan dirinya sendiri.</p><p>Contoh: 4, 9, 16, 25, 36, 49, 64, 81, 100.</p>',mx:`6 × 6 = ${H(36)}`,tip:'Tabel lengkap ada di tombol “Tabel kuadrat” di bawah.'},
 {kind:'text',title:'Sifat penting',tag:'Konsep',tone:'t-lav',html:'<p>Akar dari perkalian boleh dipisah menjadi perkalian akar.</p>',mx:`${R('a × b')} = ${R('a')} × ${R('b')}`},
 {kind:'text',title:'Langkah kuncinya',tag:'Konsep',tone:'t-lav',ill:illTree(),html:'<p>Cari kuadrat sempurna <b>terbesar</b> yang membagi angka di dalam akar.</p>',mx:`${R('72')} = ${R(H(36)+' × 2')}`},
 {kind:'worked',title:'Contoh 1',problem:`Sederhanakan ${R(12)}`,steps:[
   {mx:`${R(12)} = ${R(H(4)+' × 3')}`,why:'4 adalah kuadrat sempurna terbesar yang membagi 12.'},
   {mx:`= ${H(R(4))} × ${R(3)}`,why:'Sifat √(a × b) = √a × √b.'},
   {mx:`= ${H(2)}${R(3)}`,why:'Karena √4 = 2.'}]},
 {kind:'worked',title:'Contoh 2',problem:`Sederhanakan ${R(72)}`,steps:[
   {mx:`${R(72)} = ${R(H(36)+' × 2')}`,why:'36 adalah kuadrat sempurna terbesar yang membagi 72.'},
   {mx:`= ${H(R(36))} × ${R(2)}`,why:'Pisahkan menjadi dua akar.'},
   {mx:`= ${H(6)}${R(2)}`,why:'Karena √36 = 6.'}]},
 {kind:'faded',title:'Coba lengkapi',problem:`Sederhanakan ${R(75)}`,given:[`${R(75)} = ${R('25 × 3')}`,`= ${R(25)} × ${R(3)}`],parts:[
   {ask:'Langkah terakhir hasilnya …',options:[`5${R(3)}`,`3${R(5)}`,`25${R(3)}`,`${R(15)}`],correct:0,
    ok:`Tepat! ${R(25)} = 5, jadi ${R(75)} = 5${R(3)}.`,
    no:['', 'Tertukar. Yang keluar dari akar adalah √25 = 5, dan 3 tetap di dalam.', '25 belum diakarkan. √25 = 5, bukan 25.', 'Akar tidak hilang. √25 = 5 keluar, √3 tetap. Jadi 5√3.']}]},
 {kind:'faded',title:'Coba lengkapi lagi',problem:`Sederhanakan ${R(98)}`,given:[],parts:[
   {ask:`${R(98)} = ${R('▢ × 2')}. Isi kotaknya.`,options:['49','4','9','14'],correct:0,
    ok:'Benar. 98 = 49 × 2, dan 49 = 7 × 7.',no:['', '98 ÷ 4 tidak bulat. Coba 98 ÷ 2 = 49.', '98 ÷ 9 tidak bulat. Coba 98 ÷ 2 = 49.', '14 bukan kuadrat sempurna. Coba 49 = 7 × 7.']},
   {ask:`${R(98)} = ${R(49)} × ${R(2)} = …`,options:[`7${R(2)}`,`49${R(2)}`,`2${R(7)}`,'14'],correct:0,
    ok:`Tepat! ${R(98)} = 7${R(2)}.`,no:['', '49 belum diakarkan. √49 = 7.', 'Tertukar. √49 = 7 keluar, 2 tetap di dalam.', 'Akar 2 tidak hilang. Hasilnya 7√2.']}]},
 {kind:'explain',title:'Mengapa?',q:`Rina menulis ${R(72)} = 2${R(18)}. Apakah itu jawaban akhir?`,
   options:['Belum, karena 18 masih punya faktor kuadrat sempurna 9','Sudah, karena nilainya sama','Belum, karena 2 harus dimasukkan ke dalam akar'],correct:0,
   fb:`Nilainya memang sama. Tetapi 18 = 9 × 2, sehingga 2${R(18)} = 2 × 3${R(2)} = 6${R(2)}. Bentuk paling sederhana: angka di dalam akar tidak punya faktor kuadrat sempurna lagi.`},
 {kind:'pattern',title:'Pola penyelesaian',points:['Cari kuadrat sempurna terbesar yang membagi angka di dalam akar.','Tulis sebagai perkalian.','Tarik akarnya keluar.','Cek: angka di dalam akar tidak punya faktor kuadrat sempurna lagi.']},
 {kind:'context',title:'Jawab masalah ubin',tag:'Kembali ke masalah awal',
   intro:'<p>Ingat masalah di awal: ubin persegi luasnya <b>50 cm²</b>. Berapa panjang sisinya?</p>',
   steps:[
     {mx:`sisi = ${R(50)}`,why:'Luas persegi = sisi × sisi. Jadi, sisi = akar dari luas.'},
     {mx:`= ${R(H(25)+' × 2')} = 5${R(2)} cm`,why:'Sederhanakan seperti yang sudah kamu pelajari.'},
     {mx:`5${R(2)} ≈ 5 × 1,414 = ${H('7,07')} cm`,why:'Nilai √2 kira-kira 1,414. Jadi, sisi ubin kira-kira 7,07 cm.'}],
   q:'<p>Pak Budi mau memasukkan ubin itu ke dalam <b>kotak</b>. Bagian dalam kotak berbentuk persegi dengan sisi <b>7 cm</b>.</p><p><b>Apakah ubin bisa masuk ke dalam kotak?</b></p>',
   cmp:[['Sisi ubin','7,07 cm'],['Sisi kotak','7 cm']],
   options:['Bisa masuk','Tidak bisa masuk'],correct:1,
   fb:'Benar! Sisi ubin 7,07 cm, sedangkan sisi kotak hanya 7 cm. Ubin sedikit lebih besar, jadi tidak bisa masuk.',
   fbNo:'Coba bandingkan 7,07 cm dan 7 cm. Mana yang lebih besar? Ubin hanya bisa masuk jika sisinya sama atau lebih kecil dari sisi kotak.'},
 {kind:'quiz',title:'Kuis modul'},
 {kind:'reflect',title:'Refleksi'}
];
const QUIZ=[mk(1,3,2),mk(1,4,3),mk(1,10,2),mk(2,3,5),mk(1,4,5)];
const FORMULAS=[
 {f:`${R('a × b')} = ${R('a')} × ${R('b')}`,ex:`${R(12)} = ${R(4)} × ${R(3)} = 2${R(3)}`},
 {f:`a${R('c')} + b${R('c')} = (a + b)${R('c')}`,ex:`2${R(3)} + 5${R(3)} = 7${R(3)}`},
 {f:`${R('a')} × ${R('b')} = ${R('ab')}`,ex:`${R(2)} × ${R(8)} = ${R(16)} = 4`},
 {f:`${R('a')} ÷ ${R('b')} = ${R('a ÷ b')}`,ex:`${R(48)} ÷ ${R(3)} = ${R(16)} = 4`},
 {f:`${FR('a',R('b'))} = ${FR('a'+R('b'),'b')}`,ex:`${FR(6,R(3))} = ${FR('6'+R(3),3)} = 2${R(3)}`},
 {f:`${R('a')} = a<sup>1/2</sup>`,ex:`${R(25)} = 25<sup>1/2</sup> = 5`},
 {f:`${RI(3,'a')} = a<sup>1/3</sup>`,ex:`${RI(3,8)} = 2, karena 2 × 2 × 2 = 8`}
];
const FTONES=['t-lav','t-biru','t-kun','t-cream'];

/* ================= Paket Soal ================= */
const I=(c,k,m)=>({type:'in',q:mk(c,k,m)});
const M=(q,options,correct,why,ill)=>({type:'mc',q,options,correct,why,ill});
const BANK={
 mudah:[I(1,2,2),I(1,2,3),I(1,3,2),I(1,3,3),I(1,2,5),
  M('Manakah yang merupakan bilangan kuadrat sempurna?',['12','18','25','32'],2,'25 = 5 × 5. Bilangan lain tidak bisa ditulis sebagai bilangan dikali dirinya sendiri.',illDots()),
  M(`${R(49)} = …`,['7','24,5','14','49'],0,`${R(49)} = 7, karena 7 × 7 = 49.`),
  I(1,3,5),
  M('Faktor kuadrat sempurna <b>terbesar</b> dari 32 adalah …',['4','8','16','2'],2,'32 = 16 × 2, dan 16 = 4 × 4. Angka 4 juga kuadrat sempurna, tetapi bukan yang terbesar. Angka 8 dan 2 bukan kuadrat sempurna.'),
  I(1,5,2)],
 sedang:[I(1,6,2),I(1,7,2),I(1,6,3),I(1,8,2),I(1,5,6),
  M(`Bentuk paling sederhana dari ${R(180)} adalah …`,[`6${R(5)}`,`3${R(20)}`,`2${R(45)}`,`9${R(5)}`],0,`180 = 36 × 5, jadi ${R(180)} = 6${R(5)}. Pilihan 3${R(20)} dan 2${R(45)} nilainya sama, tetapi belum paling sederhana.`),
  M(`${R(60)} terletak di antara …`,['6 dan 7','7 dan 8','8 dan 9','30 dan 31'],1,'7 × 7 = 49 dan 8 × 8 = 64. Karena 60 ada di antara 49 dan 64, maka √60 ada di antara 7 dan 8.'),
  I(2,3,2),I(3,2,3),
  M(`Rina menulis ${R(48)} = 2${R(12)}. Pernyataan yang benar adalah …`,[`Belum paling sederhana, seharusnya 4${R(3)}`,'Sudah benar dan paling sederhana',`Salah, seharusnya 12${R(2)}`,`Salah, seharusnya 24${R(2)}`],0,`12 masih punya faktor 4. ${R(48)} = ${R('16 × 3')} = 4${R(3)}.`)],
 sulit:[I(1,10,3),I(1,6,7),I(1,11,2),I(4,5,3),I(3,8,2),
  M(`${R(9)} + ${R(16)} = …`,['5','7',R(25),'25'],1,`${R(9)} + ${R(16)} = 3 + 4 = 7. Hati-hati: ${R('a')} + ${R('b')} tidak sama dengan ${R('a + b')}.`),
  M('Luas sebuah persegi 200 cm². Panjang sisinya adalah …',[`10${R(2)} cm`,'100 cm',`20${R(5)} cm`,`50${R(2)} cm`],0,`Sisi = ${R(200)} = ${R('100 × 2')} = 10${R(2)} cm.`,illSquare('200 cm²')),
  M(`Urutan dari yang terkecil: 3${R(5)}, 5${R(2)}, 2${R(7)} adalah …`,[`2${R(7)}, 3${R(5)}, 5${R(2)}`,`3${R(5)}, 2${R(7)}, 5${R(2)}`,`5${R(2)}, 3${R(5)}, 2${R(7)}`,`2${R(7)}, 5${R(2)}, 3${R(5)}`],0,`Masukkan angka ke dalam akar: 2${R(7)} = ${R(28)}, 3${R(5)} = ${R(45)}, 5${R(2)} = ${R(50)}. Karena 28 < 45 < 50, urutannya 2${R(7)}, 3${R(5)}, 5${R(2)}.`),
  I(1,14,2),
  M('Kebun persegi luasnya 72 m². Pak Adi punya kawat 34 m untuk memagari keliling kebun. Apakah kawatnya cukup?',['Cukup, keliling kebun sekitar 33,94 m','Tidak cukup, keliling kebun sekitar 36 m','Cukup, keliling kebun sekitar 24 m','Tidak cukup, keliling kebun sekitar 288 m'],0,`Sisi = ${R(72)} = 6${R(2)} ≈ 8,49 m. Keliling = 4 × 6${R(2)} = 24${R(2)} ≈ 33,94 m. Karena 33,94 m kurang dari 34 m, kawatnya cukup.`,illGarden())]
};
const LEVEL_INFO={mudah:['Mudah','Angka kecil di dalam akar, mengenal kuadrat sempurna.','t-biru','🌱'],sedang:['Sedang','Angka lebih besar, ada angka di depan akar, dan letak akar di garis bilangan.','t-kun','🌟'],sulit:['Sulit','Angka besar, membandingkan bentuk akar, dan soal cerita.','t-lav','🏆']};
const examQText=q=>q.type==='in'?`Sederhanakan ${problemPlain(q.q)}`:strip(q.q);
const examCorrect=(q,a)=>q.type==='in'?(a?check(a,q.q).ok:false):a===q.correct;
const kategori=n=>n>=90?'Sangat baik':n>=70?'Baik (tuntas)':n>=50?'Cukup':'Perlu belajar lagi';

/* ================= Hutan Pengetahuan: 4 pos materi ================= */
LESSON[0].say='Halo, aku KAKA si penjelajah akar! Ubin Pak Budi menyimpan teka-teki. Yuk, kita pecahkan bersama.';
const LESSON_M1=[
 {kind:'text',title:'Gembok Angka di Gerbang Hutan',tag:'Cerita',tone:'t-kun',say:'Gerbang hutan terkunci! Tulisannya: “Bilangan apa yang jika dikali dirinya sendiri hasilnya 49?”',ill:illDots(),html:'<p>Untuk membuka gembok, KAKA harus mencari bilangan yang <b>dikuadratkan</b> menghasilkan 49.</p>',mx:`? × ? = 49`},
 {kind:'text',title:'Akar adalah kebalikan kuadrat',tag:'Konsep',tone:'t-lav',html:'<p>3 × 3 = 9, jadi <b>akar dari 9</b> adalah 3. Akar membalik kuadrat.</p>',mx:`3² = 9 → ${R(9)} = ${H(3)}`},
 {kind:'text',title:'Bentuk akar',tag:'Konsep',tone:'t-biru',html:'<p>Kalau hasilnya tidak bulat, misalnya √2 ≈ 1,414…, kita biarkan dalam <b>bentuk akar</b>.</p>',mx:`${R(2)} ≈ 1,414…`},
 {kind:'text',title:'Akar sebagai pangkat pecahan',tag:'Konsep',tone:'t-lav',html:'<p>Bentuk akar bisa ditulis sebagai pangkat setengah.</p>',mx:`${R('a')} = a<sup>1/2</sup>`},
 {kind:'worked',title:'Contoh: membuka gembok',problem:`Tentukan ${R(49)}`,steps:[
   {mx:`${R(49)} = ?`,why:'Cari bilangan yang jika dikali dirinya sendiri hasilnya 49.'},
   {mx:`7 × 7 = ${H(49)}`,why:'Coba 7: ternyata 7 × 7 = 49.'},
   {mx:`${R(49)} = ${H(7)}`,why:'Gembok terbuka! Akar dari 49 adalah 7.'}]},
 {kind:'faded',title:'Coba kamu',problem:'Manakah yang termasuk bentuk akar (hasilnya tidak bulat)?',given:[],parts:[
   {ask:'Pilih satu:',options:[R(16),R(7),R(25),R(36)],correct:1,ok:`Tepat! ${R(7)} ≈ 2,646…, tidak bulat, jadi tetap ditulis bentuk akar.`,no:['√16 = 4, hasilnya bulat.','','√25 = 5, hasilnya bulat.','√36 = 6, hasilnya bulat.']}]},
 {kind:'faded',title:'Satu lagi',problem:'25<sup>1/2</sup> = …',given:[],parts:[
   {ask:'Pilih jawabanmu:',options:['5','12,5','25','50'],correct:0,ok:'Benar! 25<sup>1/2</sup> = √25 = 5.',no:['','Pangkat 1/2 bukan dibagi 2. 25<sup>1/2</sup> = √25.','Pangkat 1/2 berarti akar, jadi hasilnya √25.','Pangkat 1/2 berarti akar, bukan dikali 2.']}]},
 {kind:'pattern',title:'Yang KAKA pelajari',points:['Akar adalah kebalikan dari kuadrat.','√n = k artinya k × k = n.','Jika tidak bulat, tulis dalam bentuk akar.','√a sama dengan a pangkat 1/2.']},
 {kind:'reflect',title:'Refleksi'}
];
const LESSON_M3=[
 {kind:'text',title:'Keranjang Buah KAKA',tag:'Cerita',tone:'t-kun',say:'KAKA memetik buah √3 di dua pohon. Pohon pertama 2√3, pohon kedua 5√3. Berapa semuanya?',html:'<p>Buahnya sejenis (sama-sama √3), jadi bisa dijumlahkan seperti menghitung buah.</p>',mx:`2${R(3)} + 5${R(3)} = ?`},
 {kind:'text',title:'Akar sejenis',tag:'Konsep',tone:'t-lav',html:'<p>Akar <b>sejenis</b> punya angka di dalam akar yang sama. Jumlahkan angka di depannya saja.</p>',mx:`a${R('c')} + b${R('c')} = (a + b)${R('c')}`},
 {kind:'text',title:'Hati-hati!',tag:'Konsep',tone:'t-biru',html:'<p>Akar yang <b>tidak sejenis</b> tidak boleh digabung. √9 + √16 = 3 + 4 = 7, bukan √25 = 5.</p>',mx:`${R('a')} + ${R('b')} ≠ ${R('a + b')}`},
 {kind:'worked',title:'Contoh 1',problem:`Hitung 2${R(3)} + 5${R(3)}`,steps:[
   {mx:`2${R(3)} + 5${R(3)}`,why:'Keduanya sejenis karena sama-sama √3.'},
   {mx:`= (${H('2 + 5')})${R(3)}`,why:'Jumlahkan angka di depan akar.'},
   {mx:`= ${H(7)}${R(3)}`,why:'2 + 5 = 7. Angka di dalam akar tetap.'}]},
 {kind:'worked',title:'Contoh 2',problem:`Hitung ${R(12)} + ${R(27)}`,steps:[
   {mx:`${R(12)} + ${R(27)} = ${H(2+R(3))} + ${H(3+R(3))}`,why:'Sederhanakan dulu: √12 = 2√3 dan √27 = 3√3.'},
   {mx:`= (2 + 3)${R(3)}`,why:'Sekarang keduanya sejenis.'},
   {mx:`= ${H(5)}${R(3)}`,why:'2 + 3 = 5.'}]},
 {kind:'faded',title:'Coba kamu',problem:`Hitung ${R(50)} − ${R(8)}`,given:[`${R(50)} − ${R(8)} = 5${R(2)} − 2${R(2)}`],parts:[
   {ask:'Hasilnya …',options:[`3${R(2)}`,R(42),`7${R(2)}`,'3'],correct:0,ok:`Tepat! (5 − 2)${R(2)} = 3${R(2)}.`,no:['','Jangan kurangkan angka di dalam akar. Sederhanakan dulu, lalu kurangkan angka di depan.','Ini pengurangan, bukan penjumlahan.','√2 tidak hilang. Hasilnya 3√2.']}]},
 {kind:'faded',title:'Bisa digabung?',problem:`2${R(3)} + ${R(5)} = …`,given:[],parts:[
   {ask:'Pilih jawabanmu:',options:['Tidak bisa digabung',`3${R(8)}`,`2${R(8)}`,`3${R(3)}`],correct:0,ok:'Benar! √3 dan √5 tidak sejenis, jadi tetap ditulis 2√3 + √5.',no:['','Angka di dalam akar tidak boleh dijumlahkan.','Angka di dalam akar tidak boleh dijumlahkan.','√5 bukan √3, jadi tidak sejenis.']}]},
 {kind:'pattern',title:'Pola penjumlahan',points:['Sederhanakan setiap bentuk akar dulu.','Kelompokkan yang sejenis (angka di dalam akar sama).','Jumlahkan atau kurangkan angka di depannya.','Yang tidak sejenis tetap ditulis terpisah.']},
 {kind:'reflect',title:'Refleksi'}
];
const LESSON_M4=[
 {kind:'text',title:'Kebun Persegi Panjang',tag:'Cerita',tone:'t-kun',say:'KAKA membuat kebun dengan panjang 3√2 m dan lebar √8 m. Berapa luasnya?',ill:illGarden(),html:'<p>Luas = panjang × lebar. Untuk menghitungnya, kita perlu perkalian bentuk akar.</p>',mx:`3${R(2)} × ${R(8)} = ?`},
 {kind:'text',title:'Mengalikan akar',tag:'Konsep',tone:'t-lav',html:'<p>Dua akar yang dikalikan boleh digabung dalam satu akar.</p>',mx:`${R('a')} × ${R('b')} = ${R('a × b')}`},
 {kind:'text',title:'Luar dengan luar, dalam dengan dalam',tag:'Konsep',tone:'t-biru',html:'<p>Kalikan angka di luar akar dengan di luar, angka di dalam akar dengan di dalam.</p>',mx:`a${R('b')} × c${R('d')} = ac${R('bd')}`},
 {kind:'text',title:'Membagi akar',tag:'Konsep',tone:'t-lav',html:'<p>Pembagian juga boleh digabung dalam satu akar.</p>',mx:`${R('a')} ÷ ${R('b')} = ${R('a ÷ b')}`},
 {kind:'worked',title:'Contoh 1',problem:`Hitung ${R(3)} × ${R(12)}`,steps:[
   {mx:`${R(3)} × ${R(12)} = ${R(H('3 × 12'))}`,why:'Gabungkan dalam satu akar.'},
   {mx:`= ${R(36)}`,why:'3 × 12 = 36.'},
   {mx:`= ${H(6)}`,why:'36 kuadrat sempurna, √36 = 6.'}]},
 {kind:'worked',title:'Contoh 2: luas kebun',problem:`Hitung 3${R(2)} × ${R(8)}`,steps:[
   {mx:`3${R(2)} × ${R(8)} = 3${R(H('2 × 8'))}`,why:'Angka luar 3 tetap, angka dalam dikalikan.'},
   {mx:`= 3${R(16)} = 3 × 4`,why:'√16 = 4.'},
   {mx:`= ${H(12)} m²`,why:'Luas kebun KAKA 12 m².'}]},
 {kind:'faded',title:'Coba kamu',problem:`Hitung ${R(48)} ÷ ${R(3)}`,given:[`${R(48)} ÷ ${R(3)} = ${R('48 ÷ 3')} = ${R(16)}`],parts:[
   {ask:'Hasilnya …',options:['4','16',R(45),'2'],correct:0,ok:'Tepat! √16 = 4.',no:['','16 masih di dalam akar. √16 = 4.','Ini pembagian, bukan pengurangan.','√16 = 4, karena 4 × 4 = 16.']}]},
 {kind:'faded',title:'Satu lagi',problem:`Hitung 2${R(3)} × 4${R(6)}`,given:[`= (2 × 4)${R('3 × 6')} = 8${R(18)}`],parts:[
   {ask:'Bentuk paling sederhananya …',options:[`24${R(2)}`,`8${R(18)}`,`6${R(18)}`,`48${R(2)}`],correct:0,ok:`Benar! 8√18 = 8 × 3√2 = 24√2.`,no:['','Nilainya benar, tetapi 18 masih punya faktor 9. Sederhanakan lagi.','2 × 4 = 8, bukan 6.','√18 = 3√2, jadi 8 × 3 = 24.']}]},
 {kind:'pattern',title:'Pola perkalian dan pembagian',points:['Kalikan atau bagi angka di luar akar.','Kalikan atau bagi angka di dalam akar.','Sederhanakan hasilnya.']},
 {kind:'reflect',title:'Refleksi'}
];
const LESSONS={m1:LESSON_M1,m2:LESSON,m3:LESSON_M3,m4:LESSON_M4};
const MOD_ORDER=['m1','m2','m3','m4'];
const MODS={
 m1:{title:'Mengenal Bentuk Akar',emoji:'🌱',tone:'t-biru',desc:'Gerbang hutan bergembok angka'},
 m2:{title:'Menyederhanakan Bentuk Akar',emoji:'🍃',tone:'t-lav',desc:'Teka-teki ubin Pak Budi'},
 m3:{title:'Penjumlahan dan Pengurangan',emoji:'🍎',tone:'t-kun',desc:'Keranjang buah KAKA'},
 m4:{title:'Perkalian dan Pembagian',emoji:'🌻',tone:'t-cream',desc:'Kebun persegi panjang'}
};
function modProg(u,m){ const l=(u&&u.lessons)||{}; if(l[m]) return l[m]; return m==='m2'?{li:(u&&u.li)||0,done:!!(u&&u.lessonDone)}:{li:0,done:false}; }
function lp(){ const u=U(); u.lessons=u.lessons||{}; if(!u.lessons[S.mod]) u.lessons[S.mod]=Object.assign({},modProg(u,S.mod)); return u.lessons[S.mod]; }
const CL=()=>LESSONS[S.mod]||LESSON;

/* ================= Matematika di Sekitar Kita: cerita literasi ================= */
const STORIES=[
 {id:'ubin',title:'Ubin dan Kotak Pak Budi',topic:'Panjang sisi persegi dari luasnya',ill:illTileBox,
  parts:['Pak Budi punya ubin berbentuk persegi. Luas ubin itu {a}.','Ia ingin memasukkan ubin ke dalam kotak. Bagian dalam kotak berbentuk persegi dengan sisi {b}.','<b>Apakah ubin bisa masuk ke dalam kotak?</b>'],
  chips:{a:'50 cm²',b:'7 cm'},
  modelQ:'Luas persegi = sisi × sisi. Rumus mana yang tepat untuk mencari sisi ubin?',models:['s = 50 ÷ 4',`s = ${R(50)}`,'s = 50²'],modelOk:1,
  modelYes:'Luas = sisi × sisi. Jadi, sisi = akar dari luas.',modelNo:'Kita mencari bilangan yang jika dikalikan dengan dirinya sendiri hasilnya 50.',
  workQ:`Sederhanakan ${R(50)}.`,work:[1,5,2],workOk:`${R(50)} = ${R(H(25)+' × 2')} = 5${R(2)} cm.`,
  apxQ:`Sisi ubin = 5${R(2)} cm. Kira-kira berapa cm? (${R(2)} kira-kira 1,414)`,apx:['7,07','7,5','25','5,2'],apxOk:0,apxHint:'Hitung 5 × 1,414.',nl:[6,8,Math.sqrt(50)],
  conclQ:'Sisi ubin kira-kira 7,07 cm. Sisi kotak 7 cm. Apakah ubin bisa masuk ke dalam kotak?',cmp:[['Sisi ubin','7,07 cm'],['Sisi kotak','7 cm']],
  concl:['Bisa masuk','Tidak bisa masuk'],conclOk:1,conclYes:'Sisi ubin 7,07 cm lebih besar dari 7 cm, jadi tidak bisa masuk. Masuk akal, karena 7 × 7 = 49, hampir 50.',conclNo:'Bandingkan 7,07 cm dan 7 cm. Ubin hanya bisa masuk jika sisinya sama atau lebih kecil.',
  key:'√50 = 5√2 ≈ 7,07 cm, lebih besar dari 7 cm, jadi ubin tidak bisa masuk.',logQ:['Rumuskan: pilih rumus sisi ubin','Kerjakan: sederhanakan √50','Tafsirkan: nilai 5√2 cm','Kesimpulan: ubin masuk kotak 7 cm?']},
 {id:'diagonal',title:'Diagonal Sapu Tangan Rina',topic:'Menghitung diagonal persegi',ill:illDiag,
  parts:['Rina punya sapu tangan berbentuk persegi dengan sisi {a}.','Ia ingin memasukkannya ke kotak pensil yang panjangnya {b}, dengan posisi diagonal.','<b>Apakah diagonal sapu tangan muat di kotak pensil?</b>'],
  chips:{a:'6 cm',b:'8 cm'},
  modelQ:'Diagonal membagi persegi menjadi dua segitiga siku-siku. Rumus mana yang tepat?',models:['d = 6 + 6',`d = ${R('6² + 6²')}`,'d = 6 × 6'],modelOk:1,
  modelYes:'Pakai teorema Pythagoras: d² = 6² + 6², jadi d = √(36 + 36) = √72.',modelNo:'Diagonal adalah sisi miring segitiga siku-siku. Pakai teorema Pythagoras.',
  workQ:`d = ${R('36 + 36')} = ${R(72)}. Sederhanakan ${R(72)}.`,work:[1,6,2],workOk:`${R(72)} = ${R(H(36)+' × 2')} = 6${R(2)} cm.`,
  apxQ:`Diagonal = 6${R(2)} cm. Kira-kira berapa cm? (${R(2)} kira-kira 1,414)`,apx:['8,49','7,2','12','36'],apxOk:0,apxHint:'Hitung 6 × 1,414.',nl:[7,9,Math.sqrt(72)],
  conclQ:'Diagonal kira-kira 8,49 cm. Panjang kotak pensil 8 cm. Apakah muat?',cmp:[['Diagonal','8,49 cm'],['Kotak pensil','8 cm']],
  concl:['Muat','Tidak muat'],conclOk:1,conclYes:'8,49 cm lebih panjang dari 8 cm, jadi tidak muat. Masuk akal, karena diagonal selalu lebih panjang dari sisinya.',conclNo:'Bandingkan 8,49 cm dengan 8 cm.',
  key:'d = √72 = 6√2 ≈ 8,49 cm, lebih panjang dari 8 cm, jadi tidak muat.',logQ:['Rumuskan: rumus diagonal persegi','Kerjakan: sederhanakan √72','Tafsirkan: nilai 6√2 cm','Kesimpulan: diagonal muat kotak 8 cm?']},
 {id:'tangga',title:'Tangga di Balai Desa',topic:'Mengukur jarak dengan teorema Pythagoras',ill:illLadder,
  parts:['Tangga sepanjang {a} disandarkan ke tembok balai desa.','Kaki tangga berjarak {b} dari tembok. Pak RT ingin memasang spanduk setinggi 5,5 m.','<b>Apakah ujung tangga cukup tinggi?</b>'],
  chips:{a:'6 m',b:'2 m'},
  modelQ:'Tangga, tembok, dan tanah membentuk segitiga siku-siku. Rumus tinggi ujung tangga yang tepat?',models:[`t = ${R('6² + 2²')}`,`t = ${R('6² − 2²')}`,'t = 6 − 2'],modelOk:1,
  modelYes:'Tangga adalah sisi miring, jadi t² = 6² − 2² = 36 − 4 = 32.',modelNo:'Tangga adalah sisi terpanjang (sisi miring). Tinggi = √(miring² − alas²).',
  workQ:`t = ${R('36 − 4')} = ${R(32)}. Sederhanakan ${R(32)}.`,work:[1,4,2],workOk:`${R(32)} = ${R(H(16)+' × 2')} = 4${R(2)} m.`,
  apxQ:`Tinggi = 4${R(2)} m. Kira-kira berapa meter? (${R(2)} kira-kira 1,414)`,apx:['5,66','4,2','8','16'],apxOk:0,apxHint:'Hitung 4 × 1,414.',nl:[5,7,Math.sqrt(32)],
  conclQ:'Ujung tangga kira-kira 5,66 m. Spanduk dipasang setinggi 5,5 m. Apakah cukup?',cmp:[['Tinggi tangga','5,66 m'],['Tinggi spanduk','5,5 m']],
  concl:['Cukup','Tidak cukup'],conclOk:0,conclYes:'5,66 m lebih tinggi dari 5,5 m, jadi tangga cukup. Masuk akal, karena tingginya lebih pendek dari panjang tangga 6 m.',conclNo:'Bandingkan 5,66 m dengan 5,5 m.',
  key:'t = √32 = 4√2 ≈ 5,66 m, lebih tinggi dari 5,5 m, jadi cukup.',logQ:['Rumuskan: rumus tinggi tangga','Kerjakan: sederhanakan √32','Tafsirkan: nilai 4√2 m','Kesimpulan: tangga cukup untuk spanduk 5,5 m?']}
];

/* ================= Tantangan KAKA: pembuat soal pilihan ganda ================= */
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a; }
function mcq(q,plain,correct,wrongs,why){
  const opts=[correct]; wrongs.forEach(w=>{ if(w&&!opts.includes(w)&&opts.length<4) opts.push(w); });
  let extra=2; while(opts.length<4){ const w=String(Number(strip(correct).replace(/[^\d]/g,''))+extra++); if(!opts.includes(w)) opts.push(w); }
  const sh=shuffle(opts); return {q,plain,options:sh,correct:sh.indexOf(correct),why};
}
function genPerfect(){ const k=rnd(2,15),n=k*k; return mcq(`${R(n)} = …`,`√${n}`,String(k),[String(k+1),String(k-1),String(k*2),Number.isInteger(n/2)?String(n/2):''],`${k} × ${k} = ${n}, jadi ${R(n)} = ${k}.`); }
function genSimp(level){ const q=gen(level); return mcq(`Sederhanakan ${problemHTML(q)}`,`Sederhanakan ${problemPlain(q)}`,CR(q.coef,q.m),[q.coef>1&&q.m!==q.coef?CR(q.m,q.coef):'',`${q.k*q.k*q.c}${R(q.m)}`,CR(q.coef+1,q.m),CR(q.coef,q.m*2)],solution(q)); }
function genAdd(){ const m=pick([2,3,5,6,7]); let a=rnd(1,7),b=rnd(1,6); const plus=Math.random()<.6; if(!plus&&a<=b){a=b+rnd(1,3);} const r=plus?a+b:a-b, op=plus?'+':'−';
  return mcq(`${CR(a,m)} ${op} ${CR(b,m)} = …`,`${a}√${m} ${op} ${b}√${m}`,CRs(r,m),plus?[CR(a+b,2*m),CR(a*b,m),R((a+b)*m)]:[CR(a+b,m),CR(a*b,m),R((a-b)*m)],`Akar sejenis: (${a} ${op} ${b})${R(m)} = ${CRs(r,m)}.`); }
function genMul(){ const m=pick([2,3,5,6]),k=rnd(2,4),a=m,b=m*k*k; return mcq(`${R(a)} × ${R(b)} = …`,`√${a} × √${b}`,String(m*k),[String(a+b),String(m*k*2),String(a*b)],`${R(a)} × ${R(b)} = ${R(a*b)} = ${m*k}.`); }
function genRat(){ const b=pick([2,3,5,6,7]),t=rnd(1,4),a=b*t; return mcq(`${FR(num(a),R(b))} = …`,`${a}/√${b}`,CR(t,b),[CR(a,b),String(t),R(a)],`Kalikan dengan ${FR(R(b),R(b))}: ${FR(a+R(b),b)} = ${CR(t,b)}.`); }
const genMix=()=>Math.random()<.5?genPerfect():genSimp('mudah');
/* ================= Soal cerita (Latihan dan game) =================
   Cerita pendek (maksimal ±40 kata) dari kehidupan anak SMP. Setiap cerita berujung pada satu bentuk akar
   yang perlu disederhanakan, lalu jawaban ditafsirkan dengan nilai pendekatan dan satuannya. */
const STORY_SQ=[
 {em:'🌷',unit:'m',t:n=>`Bu Sari membuat taman bunga berbentuk persegi di depan kelas. Luas tamannya ${n} m².`,ask:'Berapa panjang sisi taman?',sym:'s'},
 {em:'🦢',unit:'cm',t:n=>`Dina punya kertas origami persegi seluas ${n} cm². Ia ingin melipatnya menjadi burung bangau.`,ask:'Berapa panjang sisi kertas itu?',sym:'s'},
 {em:'🐟',unit:'dm',t:n=>`Pak Budi membuat kolam ikan koi berbentuk persegi. Luas dasar kolamnya ${n} dm².`,ask:'Berapa panjang sisi kolam?',sym:'s'},
 {em:'🎤',unit:'m',t:n=>`Panggung pentas seni kelas IX berbentuk persegi. Luas panggungnya ${n} m².`,ask:'Berapa panjang sisi panggung?',sym:'s'},
 {em:'🥬',unit:'m',t:n=>`Klub sains menanam sayur hidroponik di lahan persegi seluas ${n} m².`,ask:'Berapa panjang sisi lahan itu?',sym:'s'},
 {em:'📰',unit:'dm',t:n=>`OSIS mencetak poster persegi untuk mading sekolah. Luas posternya ${n} dm².`,ask:'Berapa panjang sisi poster?',sym:'s'},
 {em:'🐱',unit:'dm',t:n=>`Rina menjahit alas tidur persegi untuk kucingnya, Mochi. Luas alasnya ${n} dm².`,ask:'Berapa panjang sisi alas itu?',sym:'s'}
];
const STORY_DIAG=[
 {em:'🧱',unit:'cm',t:k=>`Rafi memasang ubin persegi bersisi ${k} cm. Ia menempel pita hias tepat di diagonal ubin.`,ask:k=>`Panjang pita = √(${k}² + ${k}²). Berapa panjangnya?`,sym:'d'},
 {em:'🪁',unit:'dm',t:k=>`Kerangka layang-layang Bima berbentuk persegi bersisi ${k} dm. Sebatang bambu dipasang di diagonalnya.`,ask:k=>`Panjang bambu = √(${k}² + ${k}²). Berapa panjangnya?`,sym:'d'},
 {em:'⚽',unit:'m',t:k=>`Lapangan latihan berbentuk persegi bersisi ${k} m. Dimas berlari lurus dari satu pojok ke pojok seberangnya.`,ask:k=>`Jarak larinya = √(${k}² + ${k}²). Berapa meter?`,sym:'d'}
];
/** Soal dengan angka di depan akar = 1 (cocok untuk cerita). */
function genC1(level,avoid){ for(let t=0;t<300;t++){ const q=gen(level,avoid); if(q.c===1) return q; } return mk(1,3,2); }
/** Memilih cerita yang cocok untuk soal q. */
function storyOf(q){
  if(q.m===2&&Math.random()<.6){ const s=pick(STORY_DIAG); return {em:s.em,unit:s.unit,text:s.t(q.k),ask:s.ask(q.k),sym:s.sym}; }
  const s=pick(STORY_SQ); return {em:s.em,unit:s.unit,text:s.t(q.n),ask:s.ask,sym:s.sym};
}
/** Nilai pendekatan 2 desimal dengan koma, misalnya 7,07. */
const apxOf=q=>(q.coef*Math.sqrt(q.m)).toFixed(2).replace('.',',');
/** Kartu cerita (dipakai di Latihan dan game). */
const storyCard=st=>`<div class="storyq"><span class="semo" aria-hidden="true">${st.em}</span><div><span class="tag">📖 Soal cerita</span><p>${st.text}</p><p><b>${st.ask}</b></p></div></div>`;
/** Soal cerita pilihan ganda untuk game. */
function genStory(level){
  const q=genC1(level==='sulit'?'sedang':(level||'mudah')), st=storyOf(q);
  const m=mcq(`${st.sym} = ${R(q.n)} = …`,`Cerita: ${st.text} ${st.ask}`,CR(q.coef,q.m),[q.coef>1&&q.m!==q.coef?CR(q.m,q.coef):'',`${q.k*q.k}${R(q.m)}`,CR(q.coef+1,q.m),CR(q.coef,q.m*2)],`${solution(q)} ≈ ${apxOf(q)} ${st.unit}.`);
  m.story=st; return m;
}
/** Kartu cerita untuk soal game, kosong jika bukan soal cerita. */
const SQ=q=>q&&q.story?storyCard(q.story):'';
const TF_BANK=[
 {s:`${R(9)} + ${R(16)} = ${R(25)}`,a:false,why:'√9 + √16 = 3 + 4 = 7, sedangkan √25 = 5.'},
 {s:`${R(12)} = 2${R(3)}`,a:true,why:'12 = 4 × 3, jadi √12 = 2√3.'},
 {s:`2${R(18)} sudah bentuk paling sederhana`,a:false,why:'18 = 9 × 2, jadi 2√18 = 6√2.'},
 {s:`${R(50)} lebih dari 7`,a:true,why:'7 × 7 = 49, dan 50 > 49.'},
 {s:`${R(4)} × ${R(9)} = ${R(36)}`,a:true,why:'√4 × √9 = 2 × 3 = 6 = √36.'},
 {s:`3${R(2)} + 2${R(3)} = 5${R(5)}`,a:false,why:'√2 dan √3 tidak sejenis, jadi tidak bisa digabung.'},
 {s:`5${R(2)} = ${R(50)}`,a:true,why:'5√2 = √(25 × 2) = √50.'},
 {s:`${R(8)} = 4`,a:false,why:'4 × 4 = 16, bukan 8. √8 = 2√2.'},
 {s:`${R(49)} = 7`,a:true,why:'7 × 7 = 49.'},
 {s:`${R(2)} × ${R(2)} = 2`,a:true,why:'√2 × √2 = √4 = 2.'},
 {s:`${R(45)} = 9${R(5)}`,a:false,why:'45 = 9 × 5, jadi √45 = 3√5 (√9 = 3, bukan 9).'},
 {s:`${R(48)} ÷ ${R(3)} = 4`,a:true,why:'√48 ÷ √3 = √16 = 4.'},
 {s:`7${R(3)} − 2${R(3)} = 5${R(3)}`,a:true,why:'Akar sejenis: (7 − 2)√3 = 5√3.'},
 {s:`${FR(6,R(3))} = 2${R(3)}`,a:true,why:'6/√3 × √3/√3 = 6√3/3 = 2√3.'},
 {s:`🌷 Taman Bu Sari berbentuk persegi seluas 50 m². Sisinya 5${R(2)} m`,a:true,why:'Sisi = √50 = √(25 × 2) = 5√2 ≈ 7,07 m.'},
 {s:`🦢 Kertas origami Dina seluas 18 cm². Sisinya 9${R(2)} cm`,a:false,why:'√18 = √(9 × 2) = 3√2 cm, bukan 9√2.'},
 {s:`⚽ Lapangan persegi bersisi 4 m. Jarak pojok ke pojok seberangnya kurang dari 6 m`,a:true,why:'d = √(16 + 16) = √32 = 4√2 ≈ 5,66 m, kurang dari 6 m.'}
];
const GAMES={
 tebak:{name:'Tangkap Jawaban!',em:'🫧',desc:'Bantu KAKA menangkap gelembung berisi jawaban benar',tone:'g-hutan',total:8},
 puzzle:{name:'Susun Puzzle Akar',em:'🧩',desc:'Pasang kepingan langkah sampai puzzle utuh',tone:'g-puzzle',total:4},
 pintu:{name:'Buka Pintu Ajaib',em:'🚪',desc:'Pilih kunci yang benar untuk membuka 6 pintu',tone:'g-pintu',total:6},
 cepat:{name:'Siapa Paling Cepat?',em:'⏱️',desc:'5 soal berlomba dengan jam, lalu lihat pembahasan',tone:'g-cepat',total:5},
 cocok:{name:'Cocokkan Pasangan',em:'🔗',desc:'Pasangkan kartu soal dengan kartu jawabannya',tone:'g-cocok',total:5},
 bs:{name:'Benar atau Salah?',em:'⚖️',desc:'Tebak apakah pernyataan KAKA benar',tone:'g-bs',total:8}
};
const GAME_ORDER=['tebak','puzzle','pintu','cepat','cocok','bs'];
/** Ambil 3 pilihan (1 benar + 2 pengecoh) dari soal pilihan ganda. */
function three(q){ const right=q.options[q.correct], opts=shuffle([right,...shuffle(q.options.filter((_,i)=>i!==q.correct)).slice(0,2)]); return Object.assign({},q,{options:opts,correct:opts.indexOf(right)}); }
const TEBAK_GEN=i=>three(i===4||i===7?genStory(i<6?'mudah':'sedang'):i<3?genPerfect():i<6?genSimp('mudah'):Math.random()<.5?genAdd():genMul());
const DOORS=[{lv:'Mudah',gen:genPerfect},{lv:'Mudah',gen:genPerfect},{lv:'Sedang',gen:()=>genSimp('mudah')},{lv:'Sedang',gen:genAdd},{lv:'Sulit',gen:()=>genStory('sedang')},{lv:'Sulit',gen:()=>Math.random()<.5?genMul():genRat()}];
const CEPAT_GEN=[genPerfect,()=>genSimp('mudah'),genAdd,()=>genStory('mudah'),()=>genSimp('sedang')];
const CEPAT_SEC=75;
function pzSimp(level,avoid){
  let q=null; for(let t=0;t<200;t++){ const c=gen(level); if(c.c===1&&c.n!==avoid){ q=c; break; } } if(!q) q=mk(1,3,2);
  const k2=q.k*q.k;
  return {n:q.n,k:q.k,m:q.m,top:R(q.n),plain:`√${q.n}`,steps:[`= ${R(k2+' × '+q.m)}`,`= ${R(k2)} × ${R(q.m)}`,`= ${q.k}${R(q.m)}`],extra:`= ${k2}${R(q.m)}`};
}
function pzAdd(){
  const m=pick([2,3,5]), p=rnd(2,3), s=p===2?pick([3,4]):pick([2,4]);
  return {top:`${R(p*p*m)} + ${R(s*s*m)}`,plain:`√${p*p*m} + √${s*s*m}`,steps:[`= ${p}${R(m)} + ${s}${R(m)}`,`= (${p} + ${s})${R(m)}`,`= ${p+s}${R(m)}`],extra:`= ${R(p*p*m+s*s*m)}`};
}
function pzRat(){
  const b=pick([2,3,5]), t=rnd(2,3), a=b*t;
  return {top:FR(a,R(b)),plain:`${a}/√${b}`,steps:[`= ${FR(a,R(b))} × ${FR(R(b),R(b))}`,`= ${FR(a+R(b),b)}`,`= ${CR(t,b)}`],extra:`= ${CR(a,b)}`};
}

/* ================= Misi Rahasia KAKA: 5 peti harta ================= */
const CHESTS=[
 {name:'Peti Kuadrat Sempurna',gen:genPerfect},
 {name:'Peti Akar Mudah',gen:()=>genSimp('mudah')},
 {name:'Peti Akar Sedang',gen:()=>Math.random()<.5?genStory('sedang'):genSimp('sedang')},
 {name:'Peti Akar Sejenis',gen:genAdd},
 {name:'Peti Kali dan Bagi',gen:()=>Math.random()<.5?genMul():genRat()}
];

/* ================= Galeri Prestasi ================= */
const latihanBenar=uid=>P.log.filter(e=>e.uid===uid&&e.area==='latihan'&&e.ok).length;
const BADGES=[
 {id:'jelajah',em:'🌳',name:'Penjelajah Akar',desc:'Selesaikan 4 pos Hutan Pengetahuan',prog:u=>[MOD_ORDER.filter(m=>modProg(u,m).done).length,4]},
 {id:'teliti',em:'⭐',name:'Bintang Ketelitian',desc:'Kumpulkan 30 bintang',prog:u=>[u.stars||0,30]},
 {id:'master',em:'🧠',name:'Master Penyederhanaan',desc:'Jawab benar 10 soal Latihan',prog:u=>[latihanBenar(P.current),10]},
 {id:'juara',em:'🏆',name:'Juara Tantangan KAKA',desc:'Mainkan semua game Tantangan KAKA',prog:u=>[GAME_ORDER.filter(id=>(u.games||{})[id]).length,GAME_ORDER.length]},
 {id:'harta',em:'💰',name:'Pemburu Harta',desc:'Buka 5 peti Misi Rahasia',prog:u=>[u.chests||0,5]},
 {id:'cerita',em:'🌏',name:'Penjelajah Cerita',desc:'Selesaikan 3 cerita Matematika di Sekitar Kita',prog:u=>[Object.keys(u.lit||{}).length,3]}
];
function showToast(text){ const t=document.createElement('div'); t.className='toast'; t.setAttribute('role','status'); t.textContent=text; document.body.appendChild(t); setTimeout(()=>t.remove(),4500); }
function checkBadges(){
  const u=U(); if(!u) return; u.badges=u.badges||[]; let got=null;
  BADGES.forEach(b=>{ const [v,t]=b.prog(u); if(v>=t&&!u.badges.includes(b.id)){ u.badges.push(b.id); got=b; logEv('lencana',b.name,'diraih',true); } });
  if(got){ save(); setTimeout(()=>{ showToast(`🎖️ Lencana baru: ${got.name}!`); celebrate(); },300); }
}
function addStars(n){ const u=U(); if(!u||!n) return; u.stars=(u.stars||0)+n; save(); checkBadges(); }
function starPop(){ const fx=document.getElementById('fx'); if(!fx) return; const s=document.createElement('span'); s.className='starfly'; s.textContent='+1 ⭐'; fx.appendChild(s); setTimeout(()=>s.remove(),1100); }

/* ================= Musik santai dan efek suara (Web Audio, tanpa file lagu) =================
   Musik dibuat langsung oleh browser, jadi tidak menambah ukuran unduhan dan tetap jalan offline.
   Musik "santai" di seluruh aplikasi, musik "game" saat bermain, dan diam saat kuis/paket soal. */
const SND_KEY='akarku-suara';
const SND={ctx:null,on:(()=>{try{return localStorage.getItem(SND_KEY)!=='off'}catch(_){return true}})(),mood:'off',timer:null,step:0,next:0,bus:{},master:null,delay:null,fx:null,nbuf:null};
const NOTE=n=>440*Math.pow(2,(n-69)/12);
const MOODS={
 calm:{bpm:68,vol:1,chords:[[48,55,59,64],[45,52,55,60],[41,48,52,57],[43,50,55,59]],scale:[72,74,76,79,81,84]},
 game:{bpm:116,vol:.9,chords:[[48,52,55],[43,47,50],[45,48,52],[41,45,48]],scale:[72,74,76,79,81,84,86]}
};
/** Membuat AudioContext (hanya setelah siswa menyentuh layar). @returns {boolean} */
function sndInit(){
  if(SND.ctx) return true;
  const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return false;
  try{
    const c=new AC(); SND.ctx=c;
    SND.master=c.createGain(); SND.master.gain.value=.5; const lim=c.createDynamicsCompressor(); lim.threshold.value=-8; lim.ratio.value=8; SND.master.connect(lim); lim.connect(c.destination);
    SND.delay=c.createDelay(); SND.delay.delayTime.value=.42;
    const fb=c.createGain(); fb.gain.value=.28; const wet=c.createGain(); wet.gain.value=.35;
    SND.delay.connect(fb); fb.connect(SND.delay); SND.delay.connect(wet); wet.connect(SND.master);
    ['calm','game'].forEach(m=>{ const g=c.createGain(); g.gain.value=0; g.connect(SND.master); SND.bus[m]=g; });
    SND.fx=c.createGain(); SND.fx.gain.value=.45; SND.fx.connect(SND.master);
    return true;
  }catch(_){ SND.ctx=null; return false; }
}
function tone(dest,freq,t,dur,o={}){
  const c=SND.ctx, type=o.type||'sine', vol=o.vol||.2, att=o.att||.01;
  const osc=c.createOscillator(), g=c.createGain(); osc.type=type; osc.frequency.setValueAtTime(freq,t);
  if(o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30,freq*o.slide),t+dur);
  g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(vol,t+att); g.gain.exponentialRampToValueAtTime(0.0001,t+Math.max(dur,att+.02));
  let node=osc; if(o.cut){ const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=o.cut; osc.connect(f); node=f; }
  node.connect(g); g.connect(dest);
  if(o.send){ const s=c.createGain(); s.gain.value=o.send; g.connect(s); s.connect(SND.delay); }
  osc.start(t); osc.stop(t+Math.max(dur,att+.02)+.05);
}
function hat(dest,t,dur,vol){
  const c=SND.ctx;
  if(!SND.nbuf){ const b=c.createBuffer(1,Math.floor(c.sampleRate*.2),c.sampleRate), d=b.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; SND.nbuf=b; }
  const s=c.createBufferSource(); s.buffer=SND.nbuf; const f=c.createBiquadFilter(); f.type='highpass'; f.frequency.value=6500;
  const g=c.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t+dur+.02);
}
function playStep(mood,s,t){
  const M=MOODS[mood], b=SND.bus[mood], e=60/M.bpm/2, bar=Math.floor(s/8)%4, pos=s%8, ch=M.chords[bar];
  if(mood==='calm'){
    if(pos===0){ ch.forEach((n,i)=>tone(b,NOTE(n),t+i*.04,e*8.6,{type:'triangle',vol:.05,att:.9,cut:900})); tone(b,NOTE(ch[0]-12),t,e*7,{vol:.12,att:.06}); }
    if(pos%2===0&&Math.random()<.5){ const n=M.scale[Math.floor(Math.random()*M.scale.length)]; tone(b,NOTE(n),t,e*3,{vol:.07,att:.02,send:.6}); }
  } else {
    if(pos%4===0) tone(b,150,t,.18,{vol:.32,slide:.3});
    if(pos%2===1) hat(b,t,.05,.05);
    tone(b,NOTE(ch[0]-12+(pos%2?12:0)),t,e*.9,{type:'triangle',vol:.11,cut:1200});
    tone(b,NOTE(ch[[0,1,2,1,0,2,1,2][pos]]+24),t,e*.8,{vol:.055,att:.005});
    if(pos===0||pos===3||pos===6) tone(b,NOTE(M.scale[(bar*2+pos)%M.scale.length]),t,e*1.4,{type:'square',vol:.022,cut:2200,send:.25});
  }
}
function sndTick(){
  const c=SND.ctx; if(!c||SND.mood==='off') return;
  const e=60/MOODS[SND.mood].bpm/2;
  if(SND.next<c.currentTime) SND.next=c.currentTime+.05;
  while(SND.next<c.currentTime+.25){ playStep(SND.mood,SND.step,SND.next); SND.step++; SND.next+=e; }
}
/** Mengganti suasana musik: 'calm' | 'game' | 'off'. @param {string} m */
function sndMood(m){
  if(!SND.on) m='off'; if(!SND.ctx||m===SND.mood) return;
  const c=SND.ctx, t=c.currentTime;
  if(m!=='off'&&c.state!=='running') c.resume();
  Object.entries(SND.bus).forEach(([k,g])=>{ g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value,t); g.gain.linearRampToValueAtTime(k===m?MOODS[k].vol:0,t+.8); });
  SND.mood=m; SND.step=0; SND.next=t+.1;
  if(m==='off'){ if(SND.timer){ clearInterval(SND.timer); SND.timer=null; } }
  else if(!SND.timer) SND.timer=setInterval(sndTick,60);
}
/** Suasana musik yang cocok untuk layar sekarang. @returns {string} */
function wantMood(){
  const v=S.view;
  if(v==='soal'&&S.exam&&!S.exam.done) return 'off';
  if(v==='belajar'&&U()){ const L=CL()[lp().li]; if(L&&L.kind==='quiz') return 'off'; }
  if(v==='tantangan'&&S.game&&!S.game.done) return 'game';
  if(v==='misi'&&S.misi&&S.misi.phase==='q') return 'game';
  return 'calm';
}
function sndSync(){ sndMood(SND.on?wantMood():'off'); }
/** Efek suara pendek. @param {'ok'|'no'|'pop'|'tap'|'door'|'win'|'tick'|'snap'} kind */
function sfx(kind){
  if(!SND.on||!SND.ctx||SND.ctx.state!=='running') return;
  const t=SND.ctx.currentTime+.01, d=SND.fx;
  if(kind==='ok'){ tone(d,NOTE(76),t,.18,{vol:.25}); tone(d,NOTE(83),t+.1,.32,{vol:.25,send:.3}); }
  else if(kind==='no'){ tone(d,NOTE(55),t,.28,{type:'triangle',vol:.22,slide:.8}); }
  else if(kind==='pop'){ tone(d,520,t,.12,{vol:.3,slide:2.4}); }
  else if(kind==='tap'){ tone(d,NOTE(84),t,.06,{vol:.08}); }
  else if(kind==='snap'){ tone(d,NOTE(79),t,.08,{type:'triangle',vol:.2}); tone(d,NOTE(91),t+.05,.1,{vol:.1}); }
  else if(kind==='door'){ tone(d,NOTE(55),t,.5,{type:'triangle',vol:.14,slide:2,cut:1500}); [72,76,79,84].forEach((n,i)=>tone(d,NOTE(n),t+.25+i*.08,.4,{vol:.12,send:.4})); }
  else if(kind==='win'){ [72,76,79,84,88].forEach((n,i)=>tone(d,NOTE(n),t+i*.09,.38,{vol:.18,send:.3})); }
  else if(kind==='tick'){ tone(d,1800,t,.03,{type:'square',vol:.03}); }
}
['pointerdown','touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,()=>{
  if(!SND.on) return; if(sndInit()){ if(SND.ctx.state!=='running'&&SND.mood!=='off') SND.ctx.resume(); sndSync(); }
},{capture:true,passive:true}));
document.addEventListener('visibilitychange',()=>{ if(!SND.ctx) return; if(document.visibilityState==='hidden') SND.ctx.suspend(); else if(SND.on&&SND.mood!=='off') SND.ctx.resume(); });
function toggleSound(){
  SND.on=!SND.on; try{ localStorage.setItem(SND_KEY,SND.on?'on':'off'); }catch(_){}
  if(SND.on&&sndInit()) SND.ctx.resume(); sndSync();
}
const sndBtn=()=>`<button class="circ snd" data-act="sound" aria-pressed="${SND.on}" aria-label="${SND.on?'Matikan musik':'Nyalakan musik'}">${SND.on?'🔊':'🔇'}</button>`;

/* ================= Kejutan KAKA: pesan harian, soal hari ini, pohon, komik, kostum ================= */
const KAKA_MSG=[
 'Belajar sedikit tapi rutin lebih baik daripada banyak sekaligus. Semangat!',
 'Ingat: √a × √a = a. Ini kunci banyak soal!',
 'Hafal kuadrat 1 sampai 15? Itu senjata rahasia penjelajah akar.',
 'Salah itu wajar. Dari salah, otakmu sedang tumbuh!',
 'Cari faktor kuadrat sempurna terbesar dulu, ya.',
 'Akar sejenis bisa dijumlah, seperti 2 apel + 3 apel.',
 '√9 + √16 bukan √25. Hitung satu per satu dulu.',
 'Bingung? Tanya KAKA. KAKA membimbingmu langkah demi langkah.',
 'Istirahat sebentar setelah 20 menit belajar. Otak jadi segar lagi.',
 'Penyebut berbentuk akar? Kalikan dengan pasangan sekawannya!',
 'Tulis langkahmu satu per satu. Jawabanmu jadi lebih teliti.',
 'Matematika ada di sekitarmu: ubin, tangga, sampai layar HP!',
 'Kumpulkan bintang untuk membuka kostum baru KAKA!',
 'Coba jelaskan materi ke temanmu. Itu cara belajar paling ampuh.'
];
const todayKey=()=>{ const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const dayNum=()=>{ const d=new Date(); return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5); };
/** Menjalankan fn dengan angka acak tetap (sama untuk semua siswa pada hari yang sama). */
function seeded(seed,fn){ const orig=Math.random; let s=(seed>>>0)||1; Math.random=()=>{ s=(Math.imul(s,1664525)+1013904223)>>>0; return s/4294967296; }; try{ return fn(); } finally{ Math.random=orig; } }
const DAILY_GEN=[genPerfect,()=>genSimp('mudah'),()=>genStory('mudah'),genAdd,()=>genSimp('sedang'),genMul,genRat];
function dailyQ(){ const k=todayKey(); if(!S.dq||S.dq.key!==k){ const n=dayNum(); S.dq={key:k,q:seeded(n*7919+13,()=>DAILY_GEN[n%DAILY_GEN.length]())}; } return S.dq.q; }

const TREE_NAME=['Benih','Tunas kecil','Pohon muda','Pohon rindang','Pohon berbuah'];
/** Pohon KAKA yang tumbuh sesuai pos materi yang selesai (0–4). */
function TREE(st){
  const ground=`<ellipse cx="60" cy="104" rx="46" ry="9" fill="#C9A27A"/><ellipse cx="60" cy="101" rx="40" ry="6" fill="#9AD69D"/>`;
  if(st<=0) return `<svg viewBox="0 0 120 120" aria-hidden="true">${ground}<ellipse class="seed" cx="60" cy="96" rx="9" ry="6" fill="#8B5E3C"/><path d="M60 90q2-6 6-7" stroke="#7BC47F" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
  const trunkH=[0,18,34,48,52][st], top=100-trunkH;
  const trunk=`<path d="M57 101 L58 ${top} L62 ${top} L63 101Z" fill="#8B5E3C"/>`;
  let crown='';
  if(st===1) crown=`<path d="M60 ${top+2}q-12-4-14-14q12 0 14 12" fill="#7BC47F"/><path d="M60 ${top+2}q12-4 14-14q-12 0-14 12" fill="#5FAE63"/>`;
  if(st===2) crown=`<circle cx="60" cy="${top-6}" r="16" fill="#7BC47F"/><circle cx="50" cy="${top+2}" r="10" fill="#5FAE63"/><circle cx="70" cy="${top+2}" r="10" fill="#6CBA70"/>`;
  if(st>=3) crown=`<circle cx="60" cy="${top-12}" r="24" fill="#7BC47F"/><circle cx="40" cy="${top}" r="16" fill="#5FAE63"/><circle cx="80" cy="${top}" r="16" fill="#6CBA70"/><circle cx="60" cy="${top+4}" r="14" fill="#5FAE63"/>`;
  const fruit=st>=4?[[44,top-6],[72,top-18],[62,top+4],[82,top+2],[52,top-22]].map(([x,y],i)=>`<g class="fruit" style="animation-delay:${i*.3}s"><circle cx="${x}" cy="${y}" r="7" fill="#FFE18A" stroke="#E6B93A" stroke-width="1.5"/><text x="${x}" y="${y+3.5}" font-size="9" text-anchor="middle" font-weight="900" fill="#8061C9">√</text></g>`).join(''):'';
  return `<svg viewBox="0 0 120 120" aria-hidden="true">${ground}<g class="treesway">${trunk}${crown}${fruit}</g></svg>`;
}

/* Komik Matematika: halaman komik multi-panel. Panel dibuka satu per satu dengan tombol (tanpa perpindahan otomatis). */
/** Tokoh siswa SMP bergaya chibi (SVG). who: rani | dimas. mood: ask | happy | think | wow | talk */
function KID(who,mood){
  const girl=who==='rani', hair=girl?'#6B3E26':'#26232F', skin='#F6D2B3', navy='#2B3A67';
  const back=girl?`<path d="M18 52q-2 44 10 62h44q12-18 10-62z" fill="${hair}"/>`:'';
  const front=girl?`<path d="M20 50q4-32 30-32t30 32q-10-14-22-16q-4 8-16 10q-14 2-22 6z" fill="${hair}"/><circle cx="74" cy="34" r="5" fill="#F5A3C7"/>`
    :`<path d="M19 50q0-34 31-34t31 34q-6-12-14-14l-4 6-4-8q-10 6-26 6q-8 2-14 10z" fill="${hair}"/>`;
  const eyes=mood==='happy'?`<path d="M34 58q5-6 10 0M56 58q5-6 10 0" stroke="#221C35" stroke-width="3" fill="none" stroke-linecap="round"/>`
    :mood==='wow'?`<ellipse cx="39" cy="57" rx="5" ry="6.5" fill="#221C35"/><ellipse cx="61" cy="57" rx="5" ry="6.5" fill="#221C35"/><circle cx="41" cy="54.5" r="2" fill="#fff"/><circle cx="63" cy="54.5" r="2" fill="#fff"/>`
    :`<ellipse cx="39" cy="${mood==='think'?55:57}" rx="4" ry="5" fill="#221C35"/><ellipse cx="61" cy="${mood==='think'?55:57}" rx="4" ry="5" fill="#221C35"/><circle cx="40.5" cy="${mood==='think'?53:55}" r="1.6" fill="#fff"/><circle cx="62.5" cy="${mood==='think'?53:55}" r="1.6" fill="#fff"/>`;
  const mouth=mood==='wow'?`<ellipse cx="50" cy="71" rx="4" ry="5" fill="#9B2C2C"/>`:mood==='think'?`<path d="M45 71h9" stroke="#9B2C2C" stroke-width="2.6" stroke-linecap="round"/>`
    :mood==='happy'?`<path d="M42 67q8 10 16 0z" fill="#9B2C2C"/>`:`<path d="M44 68q6 6 12 0" stroke="#9B2C2C" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  const mark=mood==='ask'?`<text x="88" y="26" font-size="22" font-weight="900" fill="#8061C9">?</text>`:mood==='wow'?`<text x="88" y="26" font-size="22" font-weight="900" fill="#F59E0B">!</text>`
    :mood==='think'?`<circle cx="86" cy="22" r="3" fill="#8061C9"/><circle cx="93" cy="14" r="4" fill="#8061C9"/>`:mood==='happy'?`<text x="84" y="24" font-size="16" fill="#F59E0B">✦</text>`:'';
  const legs=girl?`<path d="M30 118h40l6 16H24z" fill="${navy}"/><rect x="34" y="134" width="7" height="8" fill="${skin}"/><rect x="59" y="134" width="7" height="8" fill="${skin}"/>`
    :`<rect x="31" y="118" width="17" height="24" rx="3" fill="${navy}"/><rect x="52" y="118" width="17" height="24" rx="3" fill="${navy}"/>`;
  const arm=mood==='think'?`<path d="M70 96q10 -6 2 -22" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="71" cy="74" r="5" fill="${skin}"/>`
    :mood==='ask'||mood==='wow'?`<path d="M72 96q12-10 12-26" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="84" cy="68" r="5" fill="${skin}"/>`
    :`<path d="M72 96q6 10 4 20" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="76" cy="118" r="5" fill="${skin}"/>`;
  return `<svg class="kid" viewBox="0 0 100 150" aria-hidden="true">${back}
    ${legs}<rect x="22" y="146" width="56" height="4" rx="2" fill="#000" opacity=".12"/>
    <path d="M26 92q24-10 48 0v28H26z" fill="#fff" stroke="#D9D3E6" stroke-width="1.5"/><path d="M42 88l8 10 8-10" fill="#fff" stroke="#D9D3E6"/><path d="M48 96h4l2 16-4 4-4-4z" fill="${navy}"/>
    <path d="M28 96q-6 10-4 20" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="24" cy="118" r="5" fill="${skin}"/>${arm}
    <rect x="44" y="78" width="12" height="12" fill="${skin}"/><circle cx="50" cy="54" r="30" fill="${skin}"/>
    ${front}${eyes}<circle cx="31" cy="66" r="4.5" fill="#F5A3C7" opacity=".7"/><circle cx="69" cy="66" r="4.5" fill="#F5A3C7" opacity=".7"/>${mouth}${mark}</svg>`;
}
const CAST_NAME={rani:'Rani',dimas:'Dimas',kaka:'KAKA'};
/** Latar panel komik. */
function CBG(bg){
  const svg=b=>`<svg class="cbg" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${b}</svg>`;
  const cloud=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="0" r="12" fill="#fff"/><circle cx="14" cy="-6" r="15" fill="#fff"/><circle cx="30" cy="0" r="12" fill="#fff"/><rect x="0" y="0" width="30" height="12" fill="#fff"/></g>`;
  if(bg==='langit') return svg(`<rect width="320" height="200" fill="#BFE3FF"/>${cloud(30,40,1)}${cloud(230,28,.8)}${cloud(150,60,.6)}<path d="M0 160q80-40 160-10t160-10v60H0z" fill="#9AD69D"/><path d="M0 175q90-25 180 0t140-5v30H0z" fill="#7BC47F"/><g transform="translate(236 92)"><rect x="0" y="20" width="56" height="44" fill="#E9DEFF"/><rect x="-6" y="6" width="16" height="58" fill="#D5C6FA"/><rect x="46" y="6" width="16" height="58" fill="#D5C6FA"/><path d="M-8 6l10-16 10 16zM44 6l10-16 10 16z" fill="#8061C9"/><path d="M20 64v-16a8 8 0 0 1 16 0v16z" fill="#8061C9"/><path d="M28 20v-18" stroke="#8061C9" stroke-width="2"/><path d="M28 2h14l-4 5 4 5H28z" fill="#F59E0B"/><text x="31" y="11" font-size="7" font-weight="900" fill="#fff">√</text></g>`);
  if(bg==='kelas') return svg(`<rect width="320" height="200" fill="#FFF5D1"/><rect y="150" width="320" height="50" fill="#E8D3B0"/><rect x="18" y="26" width="84" height="66" rx="4" fill="#BFE3FF" stroke="#C9A27A" stroke-width="6"/><path d="M60 26v66M18 59h84" stroke="#C9A27A" stroke-width="4"/><rect x="140" y="22" width="160" height="80" rx="6" fill="#2F5D50" stroke="#C9A27A" stroke-width="6"/><text x="156" y="56" font-size="18" fill="#fff" opacity=".7" font-weight="700">√9 = 3</text><text x="210" y="86" font-size="14" fill="#fff" opacity=".5">x² = 16</text><rect x="20" y="132" width="110" height="10" rx="3" fill="#C9A27A"/>`);
  if(bg==='papan') return svg(`<rect width="320" height="200" fill="#2F5D50"/><rect x="6" y="6" width="308" height="188" rx="10" fill="none" stroke="#C9A27A" stroke-width="10"/><path d="M30 176q40-6 80 0M220 30q30 6 70-2" stroke="#fff" stroke-opacity=".18" stroke-width="3" fill="none"/>`);
  if(bg==='taman') return svg(`<rect width="320" height="200" fill="#E4F2FE"/><circle cx="276" cy="36" r="20" fill="#FFE18A"/>${cloud(40,36,.8)}<rect y="140" width="320" height="60" fill="#9AD69D"/>${[26,70,114,250,292].map((x,i)=>`<path d="M${x} 168v-22" stroke="#5FAE63" stroke-width="3"/><circle cx="${x}" cy="142" r="7" fill="${['#F5A3C7','#FFE18A','#BCA5F5','#F5A3C7','#FFE18A'][i]}"/>`).join('')}<rect x="150" y="120" width="70" height="40" fill="#F3E3C7" stroke="#C9A27A" stroke-width="2"/><path d="M150 160L220 120" stroke="#E5484D" stroke-width="3" stroke-dasharray="6 4"/>`);
  if(bg==='pasar') return svg(`<rect width="320" height="200" fill="#FFF5D1"/><path d="M10 30h300l-14 34H24z" fill="#F5A3C7"/><path d="M10 30h40l-6 34H24zM96 30h40l-4 34H92zM182 30h40l2 34h-40zM268 30h42l-14 34h-30z" fill="#fff" opacity=".7"/><rect x="24" y="136" width="272" height="56" rx="8" fill="#C9A27A"/>${[50,74,98,220,244,268].map((x,i)=>`<circle cx="${x}" cy="128" r="11" fill="${i<3?'#E5484D':'#F59E0B'}"/>`).join('')}`);
  if(bg==='rumah') return svg(`<rect width="320" height="200" fill="#BFE3FF"/><rect y="168" width="320" height="32" fill="#9AD69D"/><rect x="196" y="24" width="110" height="144" fill="#F3E3C7"/><path d="M240 24v-20" stroke="#8B5E3C" stroke-width="3"/><path d="M240 4h28v10h-28z" fill="#E5484D"/><path d="M240 14h28v10h-28z" fill="#fff"/><path d="M150 168L206 40" stroke="#8B5E3C" stroke-width="7" stroke-linecap="round"/>${[0,1,2,3,4,5].map(i=>`<path d="M${158+i*9} ${150-i*20}h14" stroke="#8B5E3C" stroke-width="3"/>`).join('')}`);
  return svg(`<rect width="320" height="200" fill="#F6F2FD"/>`);
}
/* Data komik. Setiap panel: bg, head (kotak narasi), say [{w,t}], cast [{w,mood}], box {h,mx,note}, wide, kind (title|end), list */
const COMICS=[
 {id:'akar',title:'Apa Itu Bentuk Akar?',em:'🌱',tone:'t-biru',hero:'rani',panels:[
  {kind:'title',bg:'langit',cast:[{w:'rani',mood:'wow'},{w:'kaka'}]},
  {bg:'kelas',head:'Di kelas IX-A…',say:[{w:'rani',t:'KAKA, bentuk akar itu apa, sih?'},{w:'kaka',t:'Ayo mulai dari akar kuadrat dulu!'}],cast:[{w:'rani',mood:'ask'},{w:'kaka'}]},
  {bg:'papan',say:[{w:'kaka',t:'Akar kuadrat mencari bilangan yang jika dikuadratkan menghasilkan angka di dalam akar.'}],box:{h:'Contoh',mx:`${R(9)} = 3`,note:'karena 3² = 9'},cast:[{w:'rani',mood:'think'},{w:'kaka'}]},
  {bg:'papan',say:[{w:'rani',t:'Kalau √2, hasilnya berapa?'},{w:'kaka',t:'Tidak ada bilangan bulat yang kuadratnya 2!'}],box:{h:'Ini bentuk akar',mx:`${R(2)} ≈ 1,414…`,note:'Desimalnya tidak berhenti dan tidak berulang.'},cast:[{w:'rani',mood:'ask'},{w:'kaka'}]},
  {bg:'kelas',say:[{w:'rani',t:'Oh! Jadi √4 bukan bentuk akar, karena hasilnya 2.'},{w:'kaka',t:'Tepat! √2, √3, dan √5 adalah bentuk akar.'}],box:{h:'Bandingkan',mx:`${R(4)} = 2 · ${R(25)} = 5`,note:'Hasilnya bilangan bulat, jadi bukan bentuk akar.'},cast:[{w:'rani',mood:'wow'},{w:'kaka'}]},
  {bg:'taman',wide:true,head:'Penerapan dalam Kehidupan Sehari-hari',say:[{w:'kaka',t:'Diagonal ubin persegi bersisi 1 m ternyata panjangnya √2 m!'}],box:{h:'Diagonal persegi (Pythagoras)',mx:`d = ${R('1² + 1²')} = ${R(2)} ≈ 1,41 m`,note:'Masuk akal: diagonal lebih panjang dari sisinya.'},cast:[{w:'kaka'},{w:'rani',mood:'happy'}]},
  {kind:'end',bg:'langit',list:['Akar kuadrat mencari bilangan yang kuadratnya sama dengan isi akar.','√9 = 3, karena 3² = 9.','Bentuk akar hasilnya bukan bilangan bulat, misalnya √2.'],say:[{w:'rani',t:'Sekarang aku paham!'}],cast:[{w:'rani',mood:'happy'},{w:'kaka'}]}]},
 {id:'sederhana',title:'Menyederhanakan √72',em:'🍃',tone:'t-lav',hero:'dimas',panels:[
  {kind:'title',bg:'langit',cast:[{w:'dimas',mood:'wow'},{w:'kaka'}]},
  {bg:'kelas',head:'Saat mengerjakan PR…',say:[{w:'dimas',t:'√72 besar sekali. Bisa dibuat lebih sederhana?'},{w:'kaka',t:'Bisa! Kita cari kuadrat sempurna.'}],cast:[{w:'dimas',mood:'think'},{w:'kaka'}]},
  {bg:'papan',say:[{w:'kaka',t:'Kuadrat sempurna: 4, 9, 16, 25, 36, 49, …'},{w:'dimas',t:'36 membagi 72! 36 = 6 × 6.'}],box:{h:'Langkah 1: cari faktor kuadrat sempurna terbesar',mx:`72 = ${H(36)} × 2`},cast:[{w:'dimas',mood:'wow'},{w:'kaka'}]},
  {bg:'papan',say:[{w:'kaka',t:'Akar dari perkalian boleh dipisah.'}],box:{h:'Langkah 2: pisahkan akarnya',mx:`${R(72)} = ${R(36)} × ${R(2)}`},cast:[{w:'dimas',mood:'think'},{w:'kaka'}]},
  {bg:'papan',say:[{w:'dimas',t:'√36 = 6. Jadi √72 = 6√2!'},{w:'kaka',t:'Hebat, Dimas!'}],box:{h:'Langkah 3: hitung akar kuadrat sempurna',mx:`${R(36)} × ${R(2)} = ${H('6')}${R(2)}`},cast:[{w:'dimas',mood:'happy'},{w:'kaka'}]},
  {bg:'kelas',wide:true,head:'Awas jebakan!',say:[{w:'dimas',t:'Kalau aku pakai 72 = 4 × 18, boleh?'},{w:'kaka',t:'Boleh, tapi 2√18 belum paling sederhana. 18 masih punya faktor 9.'}],box:{h:'Lanjutkan sampai tuntas',mx:`2${R(18)} = 2 × 3${R(2)} = 6${R(2)}`},cast:[{w:'dimas',mood:'ask'},{w:'kaka'}]},
  {kind:'end',bg:'langit',list:['Cari faktor kuadrat sempurna terbesar.','Pisahkan: √(a × b) = √a × √b.','Cek lagi: isi akar tidak punya faktor kuadrat sempurna.'],say:[{w:'dimas',t:'√72 = 6√2. Mudah!'}],cast:[{w:'dimas',mood:'happy'},{w:'kaka'}]}]},
 {id:'apel',title:'Rahasia Akar Sejenis',em:'🍎',tone:'t-kun',hero:'rani',panels:[
  {kind:'title',bg:'langit',cast:[{w:'rani',mood:'happy'},{w:'kaka'}]},
  {bg:'pasar',head:'Di pasar buah…',say:[{w:'rani',t:'Aku beli 2 apel, lalu 3 apel lagi.'},{w:'kaka',t:'Jadi semuanya 5 apel!'}],box:{h:'Benda sejenis',mx:'2 🍎 + 3 🍎 = 5 🍎'},cast:[{w:'rani',mood:'talk'},{w:'kaka'}]},
  {bg:'papan',say:[{w:'kaka',t:'Anggap √3 sebagai apel.'}],box:{h:'Akar sejenis',mx:`2${R(3)} + 3${R(3)} = ${H('5')}${R(3)}`,note:'Jumlahkan angka di depan akar. Akarnya tetap.'},cast:[{w:'rani',mood:'think'},{w:'kaka'}]},
  {bg:'pasar',say:[{w:'rani',t:'Kalau 2 apel + 3 jeruk?'},{w:'kaka',t:'Tidak bisa jadi 5 apel. √3 dan √2 juga begitu!'}],box:{h:'Tidak sejenis',mx:`2${R(3)} + 3${R(2)}`,note:'Tidak bisa digabung menjadi satu suku.'},cast:[{w:'rani',mood:'ask'},{w:'kaka'}]},
  {bg:'papan',head:'Awas jebakan!',say:[{w:'rani',t:'Apakah √9 + √16 = √25?'},{w:'kaka',t:'Coba hitung satu per satu.'}],box:{h:'Ternyata berbeda',mx:`${R(9)} + ${R(16)} = 3 + 4 = 7`,note:'Padahal √25 = 5. Jadi √a + √b ≠ √(a + b).'},cast:[{w:'rani',mood:'wow'},{w:'kaka'}]},
  {bg:'papan',wide:true,head:'Trik: sederhanakan dulu',say:[{w:'kaka',t:'Kadang akar baru terlihat sejenis setelah disederhanakan.'}],box:{h:'Contoh',mx:`${R(8)} + ${R(18)} = 2${R(2)} + 3${R(2)} = 5${R(2)}`},cast:[{w:'kaka'},{w:'rani',mood:'happy'}]},
  {kind:'end',bg:'langit',list:['Hanya akar sejenis yang bisa dijumlah atau dikurang.','Jumlahkan angka di depan akar, akarnya tetap.','√a + √b tidak sama dengan √(a + b).'],say:[{w:'rani',t:'Seperti apel dan jeruk!'}],cast:[{w:'rani',mood:'happy'},{w:'kaka'}]}]},
 {id:'kali',title:'Kali, Bagi, dan Merasionalkan',em:'🌻',tone:'t-cream',hero:'dimas',panels:[
  {kind:'title',bg:'langit',cast:[{w:'dimas',mood:'happy'},{w:'kaka'}]},
  {bg:'kelas',head:'Jam istirahat…',say:[{w:'dimas',t:'KAKA, bagaimana cara mengalikan bentuk akar?'},{w:'kaka',t:'Kalikan angka di dalam akarnya.'}],cast:[{w:'dimas',mood:'ask'},{w:'kaka'}]},
  {bg:'papan',say:[{w:'kaka',t:'Hasilnya ternyata bilangan bulat!'}],box:{h:'Perkalian',mx:`${R(2)} × ${R(8)} = ${R(16)} = 4`},cast:[{w:'dimas',mood:'wow'},{w:'kaka'}]},
  {bg:'papan',say:[{w:'dimas',t:'Pembagian juga begitu?'},{w:'kaka',t:'Ya! Bagi angka di dalam akarnya.'}],box:{h:'Pembagian',mx:`${R(48)} ÷ ${R(3)} = ${R(16)} = 4`},cast:[{w:'dimas',mood:'ask'},{w:'kaka'}]},
  {bg:'kelas',say:[{w:'dimas',t:'Kalau 6/√3? Penyebutnya masih ada akar.'},{w:'kaka',t:'Kita rasionalkan. Kalikan dengan √3/√3.'}],cast:[{w:'dimas',mood:'think'},{w:'kaka'}]},
  {bg:'papan',wide:true,say:[{w:'kaka',t:'√3 × √3 = 3, jadi penyebutnya menjadi bilangan bulat.'}],box:{h:'Merasionalkan penyebut',mx:`${FR(6,R(3))} × ${FR(R(3),R(3))} = ${FR('6'+R(3),3)} = 2${R(3)}`},cast:[{w:'dimas',mood:'happy'},{w:'kaka'}]},
  {kind:'end',bg:'langit',list:['√a × √b = √(a × b).','√a ÷ √b = √(a ÷ b).','Untuk a/√b, kalikan dengan √b/√b.'],say:[{w:'dimas',t:'Ternyata seru juga!'}],cast:[{w:'dimas',mood:'happy'},{w:'kaka'}]}]},
 {id:'tangga',title:'Tangga Pak RT',em:'🪜',tone:'t-biru',hero:'rani',panels:[
  {kind:'title',bg:'langit',cast:[{w:'rani',mood:'happy'},{w:'kaka'}]},
  {bg:'rumah',head:'Persiapan lomba 17 Agustus…',say:[{w:'rani',t:'Pak RT mau memasang bendera setinggi 5,5 m.'},{w:'kaka',t:'Tangganya 6 m. Kakinya 2 m dari tembok.'}],cast:[{w:'rani',mood:'talk'},{w:'kaka'}]},
  {bg:'rumah',say:[{w:'rani',t:'Apakah ujung tangganya cukup tinggi?'},{w:'kaka',t:'Ayo kita hitung bersama!'}],cast:[{w:'rani',mood:'ask'},{w:'kaka'}]},
  {bg:'papan',head:'Rumuskan',say:[{w:'kaka',t:'Tangga, tembok, dan tanah membentuk segitiga siku-siku.'}],box:{h:'Tangga adalah sisi miring',mx:`t = ${R('6² − 2²')} = ${R('36 − 4')}`},cast:[{w:'rani',mood:'think'},{w:'kaka'}]},
  {bg:'papan',head:'Kerjakan',say:[{w:'rani',t:'36 − 4 = 32. Lalu 32 = 16 × 2.'}],box:{h:'Sederhanakan',mx:`t = ${R(32)} = ${R(H(16)+' × 2')} = 4${R(2)}`},cast:[{w:'rani',mood:'talk'},{w:'kaka'}]},
  {bg:'rumah',wide:true,head:'Tafsirkan',say:[{w:'rani',t:'5,66 m lebih dari 5,5 m. Tangganya cukup!'},{w:'kaka',t:'Masuk akal, karena masih lebih pendek dari tangga 6 m.'}],box:{h:'Nilai pendekatan',mx:`4${R(2)} ≈ 4 × 1,414 ≈ 5,66 m`},cast:[{w:'rani',mood:'wow'},{w:'kaka'}]},
  {kind:'end',bg:'langit',list:['Rumuskan: tulis rumus dari situasi nyata.','Kerjakan: sederhanakan bentuk akarnya.','Tafsirkan: hitung nilai pendekatan, lalu cek kewajarannya.'],say:[{w:'rani',t:'Matematika membantu Pak RT!'}],cast:[{w:'rani',mood:'happy'},{w:'kaka'}]}]}
];
/** Satu tokoh di panel. */
const castHTML=c=>c.w==='kaka'?`<div class="cchar kk">${KAKA_DRESS('')}<span class="cname">KAKA</span></div>`:`<div class="cchar">${KID(c.w,c.mood||'talk')}<span class="cname">${CAST_NAME[c.w]}</span></div>`;
/** Satu panel komik. */
function panelHTML(c,p,i,isNew){
  const cast=p.cast||[], side=w=>cast.findIndex(x=>x.w===w)>0?'r':'l';
  const says=(p.say||[]).map(s=>`<div class="cb ${side(s.w)}"><b>${CAST_NAME[s.w]}:</b> ${s.t}</div>`).join('');
  const box=p.box?`<div class="cbox"><span>${p.box.h}</span><div class="mx">${p.box.mx}</div>${p.box.note?`<p>${p.box.note}</p>`:''}</div>`:'';
  let inner;
  if(p.kind==='title') inner=`<div class="ctitle"><span class="csign">Komik Matematika</span><b class="clogo">AkarKu</b><span class="cribbon">${c.title}</span><span class="csub">Petualangan KAKA di Dunia Bilangan Akar</span></div>`;
  else if(p.kind==='end') inner=`<div class="cend"><h3>Kesimpulan</h3><ul>${p.list.map(t=>`<li>${t}</li>`).join('')}</ul></div>${says}<span class="cyuk">Yuk, lanjut belajar bersama AkarKu! ⭐</span>`;
  else inner=`${p.head?`<span class="chead">${p.head}</span>`:''}${says}${box}`;
  return `<section class="cpanel ${p.wide||p.kind?'wide':''} ${p.kind?'k-'+p.kind:''} ${isNew?'cnew':''}" id="cp${i}" aria-label="Panel ${i+1}">${CBG(p.bg)}<div class="cin">${inner}</div><div class="ccast">${cast.map(castHTML).join('')}</div><span class="cno">${i+1}</span></section>`;
}

/* Kostum KAKA: terbuka dengan bintang */
const COSTUMES=[
 {id:'asli',name:'KAKA Asli',em:'🌿',need:0},
 {id:'pita',name:'Pita Manis',em:'🎀',need:10},
 {id:'kacamata',name:'Kacamata Keren',em:'🕶️',need:20},
 {id:'mahkota',name:'Mahkota Juara',em:'👑',need:35},
 {id:'aura',name:'Aura Bintang',em:'✨',need:50},
 {id:'pelangi',name:'Pelangi Ajaib',em:'🌈',need:75}
];
const ACC={pita:'<i class="acc pita">🎀</i>',kacamata:'<i class="acc kaca">🕶️</i>',mahkota:'<i class="acc mahkota">👑</i>',aura:'<i class="acc s1">⭐</i><i class="acc s2">✨</i><i class="acc s3">⭐</i>',pelangi:'<i class="acc pelangi">🌈</i>'};
/** KAKA dengan kostum yang sedang dipakai siswa. */
function KAKA_DRESS(cls='',force){ const u=U(), c=force||(u&&u.costume)||'asli'; return `<span class="kwrap cos-${c} ${cls}">${ACC[c]&&c==='pelangi'?ACC[c]:''}${MASCOT('')}${ACC[c]&&c!=='pelangi'?ACC[c]:''}</span>`; }
/* ================= State tampilan ================= */
const VIEWS=['beranda','komik','belajar','latihan','literasi','kalkulator','soal','laporan','hutan','tantangan','misi','prestasi'];
const NEED_USER=['belajar','komik','latihan','literasi','soal','laporan','hutan','tantangan','misi','prestasi'];
const S={view:'beranda',mod:'m2',game:null,misi:null,komik:null,dq:null,scr:{},prac:null,lit:null,exam:null,sheet:null,chat:{open:false,msgs:[],busy:false,err:'',draft:'',key:''},sheetTab:'rumus',flip:{},nameDraft:'',kelasDraft:'',pdf:null,repSel:null,
  sq:{from:1,to:20,one:''},
  calc:{tab:'sederhana',s:{a:'1',n:'2',b:'72'},o:{a1:'1',b1:'12',op:'+',a2:'1',b2:'27'},r:{form:'A',a:'6',c:'1',d:'3',b:'3',sign:'−',t:'1',rc:'5'},out:null},
};
function resetScr(){
  const L=CL()[U()?lp().li:0];
  S.scr={rev:1,part:0,picked:{},done:false,quiz:{i:0,input:'',fb:null,score:0},paas:null,note:''};
  if(L.kind==='text'||L.kind==='pattern') S.scr.done=true;
}
function go(view){ if(location.hash!=='#'+view) location.hash=view; else render(); }
window.addEventListener('hashchange',()=>{
  const v=location.hash.slice(1)||'beranda';
  S.view=VIEWS.includes(v)?v:'beranda';
  if(NEED_USER.includes(S.view)&&!P.current) S.view='beranda';
  S.sheet=null; S.pdf=null; S.chat.open=false;
  if(S.view!=='tantangan'){ stopRace(); S.game=null; }
  if(S.view!=='misi') S.misi=null;
  if(S.view!=='komik') S.komik=null;
  if(S.view==='soal'&&S.exam&&S.exam.done) S.exam=null;
  if(S.view==='latihan'&&!S.prac) newPrac('mudah');
  if(S.view==='literasi'&&!S.lit) newLit();
  if(S.view==='belajar') resetScr();
  render(); window.scrollTo(0,0);
});
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden') save(); });

/* ================= Komponen ================= */
const topbar=(title,prog,ask)=>`<header class="top"><div class="wrap">
  <button class="circ" data-act="home" aria-label="Kembali ke beranda">←</button>
  <h1>${title}</h1>${prog?`<div class="prog"><div class="bar"><i style="width:${prog[0]/prog[1]*100}%"></i></div>${prog[0]}/${prog[1]}</div>`:''}
  ${sndBtn()}${ask?`<button class="circ askbtn" data-act="chat" aria-label="Tanya KAKA">${MASCOT('')}</button>`:''}
</div></header>`;
const actions=inner=>`<footer class="actions"><div class="wrap">${inner}</div></footer>`;
const bnav=()=>`<nav class="bnav" aria-label="Menu utama"><div class="bnav-in">${[['beranda','Beranda'],['hutan','Hutan Pengetahuan'],['tantangan','Tantangan KAKA'],['misi','Misi Rahasia'],['prestasi','Galeri Prestasi']].map(([v,l])=>`<button class="bn ${S.view===v?'on':''}" data-act="nav" data-to="${v}" aria-label="${l}" ${S.view===v?'aria-current="page"':''}>${NAVI[v]}<span>${l}</span></button>`).join('')}</div></nav>`;
const tools=`<div class="tools"><button class="tool" data-act="sheet" data-tab="rumus">📘 Kartu rumus</button><button class="tool" data-act="sheet" data-tab="tabel">🔢 Tabel kuadrat</button></div>`;
function keyboard(input){
  const hasRoot=input.includes('√');
  const k=(v,cls='',dis=false,label)=>`<button class="key ${cls}" data-key="${v}" ${dis?'disabled':''} aria-label="${label||v}">${v}</button>`;
  return `<div class="kb" role="group" aria-label="Papan ketik matematika">
   ${k(7)}${k(8)}${k(9)}${k('⌫','fn',false,'Hapus satu')}
   ${k(4)}${k(5)}${k(6)}${k('√','rt',hasRoot,'Akar')}
   ${k(1)}${k(2)}${k(3)}${k('C','fn',false,'Hapus semua')}
   <div></div>${k(0)}<div></div><div></div></div>`;
}
const ansBox=input=>`<div class="ans" aria-live="polite">${input?fmtInput(input):'<span class="ph">Ketuk angka dan √ di bawah</span>'}<span class="caret"></span></div>`;
const fbBox=(ok,msg,title)=>`<div class="fb ${ok?'ok pop':'no'}" role="status"><b class="h">${ok?'✓ '+(title||'Tepat!'):'✗ '+(title||'Hampir!')}</b><div>${msg}</div></div>`;
const stepsHTML=st=>`<div class="steps">${st.map((x,i)=>`<div class="step"><span class="no">LANGKAH ${i+1}</span><div class="mx">${x.mx}</div><div class="why">${x.why}</div></div>`).join('')}</div>`;

/* ================= Statistik ================= */
const AREA={kunjungan:'Kunjungan',contoh:'Belajar',kuis:'Kuis','kuis-selesai':'Nilai kuis',latihan:'Latihan',literasi:'Literasi',refleksi:'Refleksi',kalkulator:'Kalkulator','paket-mulai':'Mulai paket soal',paket:'Paket soal','paket-selesai':'Nilai paket soal',asisten:'Asisten AI',game:'Tantangan KAKA',misi:'Misi Rahasia',lencana:'Lencana',komik:'Komik',harian:'Soal Hari Ini',kostum:'Kostum KAKA',unduh:'Unduh laporan'};
function userStats(id,D){
  const ev=D.log.filter(e=>e.uid===id), u=D.users[id];
  const lat=ev.filter(e=>e.area==='latihan'), kuis=ev.filter(e=>e.area==='kuis-selesai');
  return {id,u,ev,visits:ev.filter(e=>e.area==='kunjungan').length,last:ev.length?ev[ev.length-1].t:(u.created||0),
    latB:lat.filter(e=>e.ok).length,latN:lat.length,quizLast:kuis.length?kuis[kuis.length-1].ans:null,quizN:kuis.length,
    lit:u.litDone,paas:u.paas,calc:ev.filter(e=>e.area==='kalkulator').length};
}
const localD=()=>({users:P.users,log:P.log});
const paketTxt=(u,l)=>{const r=(u.paket||{})[l];return r?`${r.last}${r.n>1?` (terbaik ${r.best}, ${r.n}×)`:''}`:'—'};

/* ================= Beranda ================= */
function viewBeranda(){
  const others=Object.entries(P.users).sort((a,b)=>(b[1].lastSeen||0)-(a[1].lastSeen||0)).slice(0,6);
  if(!P.current){
    return `<section class="welcome"><div class="wrap">
        <div class="wcard"><b>Selamat Datang</b><b>di <mark>AkarKu</mark></b></div>
        <div class="welcome-kaka">${MASCOT('float')}</div>
        <p style="font-weight:800;text-align:center">Halo, aku <b>KAKA</b>! Ayo jelajahi dunia bentuk akar bersamaku.</p>
      </div></section>
      <main><div class="wrap">
      <div class="card">
        <label class="flabel" for="nick">Nama panggilanmu<input id="nick" class="field" maxlength="20" autocomplete="off" placeholder="Misalnya: Nisa" value="${esc(S.nameDraft)}"></label>
        <label class="flabel" for="kelas">Kelas<input id="kelas" class="field" maxlength="12" autocomplete="off" placeholder="Misalnya: IX A" value="${esc(S.kelasDraft)}"></label>
      </div>
      ${others.length?`<div class="card t-lav"><p class="small"><b>Pernah memakai HP ini?</b> Ketuk namamu:</p><div class="tools">${others.map(([id,u])=>`<button class="tool" data-act="resume" data-id="${id}">${esc(u.name)}${KLS(u)?' · Kelas '+esc(KLS(u)):''}</button>`).join('')}</div></div>`:''}
      <div class="note"><span>Jawaban dan nilaimu tersimpan di perangkat ini. Kamu bisa mengunduh hasil belajarmu kapan saja di halaman <b>Laporan</b>.</span></div>
    </div></main>${actions(`<button class="btn primary" data-act="start">Mulai petualangan →</button>`)}`;
  }
  const u=U(), s=userStats(P.current,localD());
  const modsDone=MOD_ORDER.filter(m=>modProg(u,m).done).length;
  const best=Math.max(0,...['mudah','sedang','sulit'].map(l=>((u.paket||{})[l]||{}).best||0));
  const world=(to,tone,ico,title,sub,badge,i)=>`<button class="world ${tone}" data-act="nav" data-to="${to}" style="--d:${i*0.08}s"><span class="wico">${ico}</span><div><b>${title}</b><span>${sub}</span></div><span class="wbadge">${badge}</span></button>`;
  const tile=(to,act,tab,tone,ico,title,sub)=>`<button class="tile ${tone}" data-act="${act}" ${to?`data-to="${to}"`:''} ${tab?`data-tab="${tab}"`:''}>${ICO[ico]}<b>${title}</b><span>${sub}</span><span class="arr">↗</span></button>`;
  return `<main class="has-nav"><div class="wrap">
    <div class="hello"><div class="avatar">${MASCOT('')}</div><div><b>Hai, ${esc(u.name)}!</b><span class="muted small">Penjelajah akar${KLS(u)?' · Kelas '+esc(KLS(u)):''}</span></div>
      ${sndBtn()}<button class="starpill" data-act="nav" data-to="prestasi" aria-label="Bintang dan prestasi">⭐ ${u.stars||0}</button></div>
    <div class="scene-card">${SCENE()}
      <div class="scene-kaka">${KAKA_DRESS('float')}</div>
      <div class="scene-text"><span class="tag">Petualangan KAKA</span><h2>Jelajahi <mark>Dunia Akar</mark></h2>
        <button class="btn primary" data-act="nav" data-to="hutan">Mulai jelajah →</button></div>
    </div>
    <div class="say kmsg">${MASCOT('')}<p class="bubble"><span class="tag">💬 Pesan dari KAKA</span><br>${KAKA_MSG[dayNum()%KAKA_MSG.length]}</p></div>
    <div class="sec"><h3>Dunia KAKA</h3></div>
    <div class="worlds">
      ${world('hutan','t-lav',ICO.forest,'Hutan Pengetahuan','Materi dalam cerita dan contoh interaktif',`${modsDone}/4`,0)}
      ${world('tantangan','t-kun',ICO.game,'Tantangan KAKA','6 mini game seru, kumpulkan bintang',`⭐ ${u.stars||0}`,1)}
      ${world('misi','t-biru',ICO.chestIco,'Misi Rahasia KAKA','Selesaikan misi, buka peti harta',`${u.chests||0}/5`,2)}
      ${world('literasi','t-cream',ICO.earth,'Matematika di Sekitar Kita','Cerita bentuk akar di kehidupan nyata',`${Object.keys(u.lit||{}).length}/3`,3)}
      ${world('komik','t-kun','<span class="emo">📖</span>','Komik Matematika','Cerita bergambar petualangan KAKA',`${Object.keys(u.komik||{}).length}/${COMICS.length}`,4)}
      ${world('prestasi','t-lav',ICO.medal,'Galeri Prestasi','Lencana, kostum, dan bintangmu',`${(u.badges||[]).length}/${BADGES.length}`,5)}
    </div>
    ${(()=>{ const q=dailyQ(), d=u.daily&&u.daily.key===todayKey()?u.daily:null;
      return `<div class="card daily t-biru"><div class="dhead"><span class="dico">🎯</span><div><b>Soal Hari Ini</b><span class="small muted">${d?'Kembali lagi besok untuk soal baru!':'Jawab benar dapat +3 ⭐'}</span></div></div>
        ${SQ(q)}<div class="mx center">${q.q}</div>
        <div class="opts grid2">${q.options.map((o,oi)=>`<button class="opt ${d?(oi===q.correct?'sel-ok':oi===d.pick?'sel-no':''):''}" data-act="dPick" data-o="${oi}" ${d?'disabled':''}>${o}</button>`).join('')}</div>
        ${d?fbBox(d.ok,q.why,d.ok?'Benar! +3 ⭐':'Belum tepat'):''}</div>`; })()}
    <div class="card tree-card t-cream"><div class="treebox">${TREE(Math.min(4,modsDone))}</div><div><span class="tag">🌱 Benih Pengetahuan</span><b>${TREE_NAME[Math.min(4,modsDone)]}</b><span class="small muted">Selesaikan pos materi di Hutan Pengetahuan untuk menumbuhkan pohon KAKA (${modsDone}/4).</span></div></div>
    <button class="act t-biru" data-act="chat" style="grid-template-columns:72px 1fr auto"><div class="pic" style="width:72px;height:72px">${MASCOT('')}</div><div><b class="title">Tanya KAKA 💬</b><span class="unit">Bingung? KAKA membimbingmu berpikir langkah demi langkah, tanpa langsung memberi jawaban.</span></div><span class="go">↗</span></button>
    <div class="sec"><h3>Latihan dan Alat Bantu</h3><button class="linkbtn" data-act="nav" data-to="laporan" style="min-height:auto">Lihat laporan</button></div>
    <div class="tiles">
      ${tile('latihan','nav','','t-lav','pencil','Latihan Soal',s.latN?`${s.latB} benar dari ${s.latN}`:'Mudah · Sedang · Sulit')}
      ${tile('soal','nav','','t-kun','trophy','Paket Soal',best?`Nilai terbaik ${best}`:'10 soal, ada nilai')}
      ${tile('kalkulator','nav','','t-cream','calc','Kalkulator Akar','Hitung dengan langkahnya')}
      ${tile('laporan','nav','','t-biru','chart','Laporan','Unduh hasil belajarmu')}
      ${tile('','sheet','rumus','t-kun','cards','Kartu Rumus','Flashcard warna-warni')}
      ${tile('','sheet','tabel','t-lav','grid','Tabel Kuadrat','Pilih angkamu sendiri')}
    </div>
    <div class="note"><span>Bukan ${esc(u.name)}? Ganti pengguna agar jawabanmu tercatat atas namamu sendiri.</span>
      <div class="tools"><button class="tool" data-act="logout">👤 Ganti pengguna</button></div></div>
  </div></main>${bnav()}`;
}

/* ================= Belajar ================= */
function viewBelajar(){
  const u=U(), L=CL()[lp().li], s=S.scr; let body='', bar='';
  const nav=(canNext,label='Lanjut →')=>`<div class="row"><button class="btn ghost" data-act="prev" ${lp().li===0?'disabled':''}>← Kembali</button><button class="btn primary" data-act="next" ${canNext?'':'disabled'}>${label}</button></div>`;
  if(L.kind==='text'){
    body=`${L.tag?`<span class="tag">${L.tag}</span>`:''}<h2>${L.title}</h2>${L.say?`<div class="say">${MASCOT('float')}<p class="bubble">${L.say}</p></div>`:''}<div class="card ${L.tone||''}">${L.ill||''}${L.html}<div class="mx center">${L.mx}</div></div>${L.tip?`<p class="muted small">${L.tip}</p>`:''}`;
    bar=nav(true);
  } else if(L.kind==='worked'){
    const st=L.steps.map((x,i)=>i<s.rev?`<div class="step ${i<s.rev-1?'past':''}"><div class="mx">${x.mx}</div><div class="why">${x.why}</div></div>`:'').join('');
    body=`<span class="tag">Contoh lengkap</span><h2>${L.title}</h2><div class="card"><p><b>${L.problem}</b></p><div class="steps">${st}</div></div><p class="muted small">Langkah ${s.rev} dari ${L.steps.length}</p>`;
    const more=s.rev<L.steps.length;
    bar=`<div class="row"><button class="btn ghost" data-act="replay">↺ Ulangi</button>${more?`<button class="btn ungu" data-act="reveal">Langkah berikutnya ↓</button>`:`<button class="btn primary" data-act="next">Lanjut →</button>`}</div>`;
  } else if(L.kind==='faded'){
    const parts=L.parts.slice(0,s.part+1).map((p,pi)=>{
      const pk=s.picked[pi]||[], solved=pk.includes(p.correct);
      const opts=p.options.map((o,oi)=>`<button class="opt ${pk.includes(oi)?(oi===p.correct?'sel-ok':'sel-no'):''}" data-act="pick" data-p="${pi}" data-o="${oi}" ${solved||pk.includes(oi)?'disabled':''}>${o}</button>`).join('');
      const last=pk[pk.length-1];
      const fb=last===undefined?'':(last===p.correct?fbBox(true,p.ok):fbBox(false,p.no[last]));
      return `<div class="card"><p>${p.ask}</p><div class="opts">${opts}</div>${fb}</div>`;
    }).join('');
    body=`<span class="tag">Contoh rumpang</span><h2>${L.title}</h2><div class="card t-lav"><p><b>${L.problem}</b></p>${L.given.map(g=>`<div class="mx">${g}</div>`).join('')}</div>${parts}`;
    bar=nav(s.done);
  } else if(L.kind==='explain'){
    const pk=s.picked[0];
    const opts=L.options.map((o,oi)=>`<button class="opt ${pk===oi?(oi===L.correct?'sel-ok':'sel-no'):(pk!==undefined&&oi===L.correct?'sel-ok':'')}" data-act="pick1" data-o="${oi}" ${pk!==undefined?'disabled':''}>${o}</button>`).join('');
    body=`<span class="tag">Jelaskan</span><h2>${L.title}</h2><div class="card"><p>${L.q}</p><div class="opts">${opts}</div>${pk!==undefined?fbBox(pk===L.correct,L.fb,pk===L.correct?'Tepat!':'Perhatikan'):''}</div>`;
    bar=nav(s.done);
  } else if(L.kind==='pattern'){
    body=`<span class="tag">Ringkasan</span><h2>${L.title}</h2><div class="card t-kun" style="flex-direction:row;align-items:center;gap:12px"><ol class="pola" style="flex:1">${L.points.map(x=>`<li>${x}</li>`).join('')}</ol>${MASCOT('','width:84px;height:84px;flex:0 0 84px')}</div><p class="muted small">Pola ini berlaku untuk semua soal menyederhanakan bentuk akar.</p>`;
    bar=nav(true);
  } else if(L.kind==='context'){
    const pk=s.picked[0];
    const opts=L.options.map((o,oi)=>`<button class="opt ${pk===oi?(oi===L.correct?'sel-ok':'sel-no'):''}" data-act="pick1" data-o="${oi}" ${pk===L.correct||pk===oi?'disabled':''}>${o}</button>`).join('');
    const st=L.steps.map(x=>`<div class="step"><div class="mx">${x.mx}</div><div class="why">${x.why}</div></div>`).join('');
    const cmp=`<div class="cmp">${L.cmp.map(c=>`<span>${c[0]}</span><b>${c[1]}</b>`).join('')}</div>`;
    body=`<span class="tag">${L.tag}</span><h2>${L.title}</h2><div class="card">${L.intro}<div class="steps">${st}</div></div><div class="card t-biru">${illTileBox()}${L.q}${cmp}<div class="opts">${opts}</div>${pk!==undefined?fbBox(pk===L.correct,pk===L.correct?L.fb:L.fbNo):''}</div>`;
    bar=nav(s.done);
  } else if(L.kind==='quiz'){
    const z=s.quiz;
    if(z.i>=QUIZ.length){
      body=`<span class="tag">Kuis modul</span><div class="card t-lav" style="align-items:center;text-align:center">${MASCOT('','width:110px;height:110px')}<div class="score">${z.score}/5</div><p><b>${z.score>=4?'Hebat! Kamu sudah tuntas.':'Belum tuntas (perlu minimal 4 benar).'}</b></p><p class="small muted">${z.score>=4?'Lanjutkan ke refleksi.':'Coba ulangi contoh, lalu kerjakan Latihan.'}</p></div>`;
      bar=`<div class="row"><button class="btn ghost" data-act="quizRetry">↺ Ulangi kuis</button><button class="btn primary" data-act="next">Lanjut →</button></div>`;
    } else {
      const q=QUIZ[z.i];
      body=`<span class="tag">Kuis modul · Soal ${z.i+1} dari 5</span><h2>Sederhanakan</h2><div class="card t-lav"><div class="mx center" style="font-size:1.9rem">${problemHTML(q)}</div></div>${ansBox(z.input)}${z.fb?fbBox(z.fb.ok,z.fb.ok?z.fb.msg:z.fb.msg+`<br><span class="muted small">Pembahasan: ${solution(q)}</span>`):''}`;
      bar=z.fb?`<button class="btn primary" data-act="quizNext">${z.i<4?'Soal berikutnya →':'Lihat skor →'}</button>`:`${keyboard(z.input)}<button class="btn primary" data-act="quizCheck" ${z.input?'':'disabled'}>Periksa</button>`;
    }
  } else if(L.kind==='reflect'){
    const b=[1,2,3,4,5,6,7,8,9].map(n=>`<button data-act="paas" data-v="${n}" aria-pressed="${s.paas===n}">${n}</button>`).join('');
    body=`<span class="tag">Refleksi</span><h2>Modul M2 selesai 🎉</h2><div class="card"><p><b>Seberapa berat usaha mentalmu untuk memahami materi ini?</b></p><div class="paas">${b}</div><div class="row small muted"><span>1 = sangat ringan</span><span style="text-align:right">9 = sangat berat</span></div></div>
      <div class="card"><label for="note"><b>Bagian yang masih membingungkan?</b> <span class="muted small">(boleh dikosongkan)</span></label><textarea id="note" class="field" maxlength="300">${esc(s.note)}</textarea></div>`;
    bar=`<button class="btn primary" data-act="finish" ${s.paas?'':'disabled'}>Simpan dan selesai</button>`;
  }
  const showTools=!['quiz','reflect'].includes(L.kind);
  return topbar(MODS[S.mod].title,[lp().li+1,CL().length],showTools)+`<main><div class="wrap">${body}</div></main>`+actions((showTools?tools:'')+bar);
}

/* ================= Latihan ================= */
/** Soal latihan baru. Setiap soal ke-3 adalah soal cerita (literasi). */
function newPrac(level,avoid){
  S.pracCount=(S.pracCount||0)+1; const story=S.pracCount%3===0;
  const q=story?genC1(level==='sulit'?'sedang':level,avoid):gen(level,avoid); if(story) q.story=storyOf(q);
  S.prac={level,q,input:'',hints:0,fb:null,ex:gen(level,avoid),tries:0,last:''};
}
function viewLatihan(){
  const p=S.prac,q=p.q;
  const pr=P.log.filter(e=>e.uid===P.current&&e.area==='latihan'), pb=pr.filter(e=>e.ok).length;
  const seg=['mudah','sedang','sulit'].map(l=>`<button data-act="level" data-l="${l}" aria-pressed="${p.level===l}">${l[0].toUpperCase()+l.slice(1)}</button>`).join('');
  const hintTexts=[`Cari kuadrat sempurna terbesar yang membagi ${q.n}. Lihat Tabel kuadrat jika perlu.`,
    `${q.n} = ${q.k*q.k} × ${q.m}, dan ${q.k*q.k} = ${q.k} × ${q.k}.${q.c>1?` Jangan lupa kalikan dengan ${q.c}.`:''}`,
    `Contoh mirip: ${solution(mk(1,p.ex.k,p.ex.m))}`];
  const hints=hintTexts.slice(0,p.hints).map((h,i)=>`<div class="hint"><span class="tag">Petunjuk ${i+1} dari 3</span><div>${h}</div></div>`).join('');
  const body=`<div class="seg" role="group" aria-label="Tingkat kesulitan">${seg}</div>
    ${q.story?`${storyCard(q.story)}<div class="card t-biru"><span class="tag">Tulis dalam bentuk paling sederhana</span><div class="mx center" style="font-size:1.6rem">${q.story.sym} = ${problemHTML(q)} = …</div></div>`
      :`<div class="card t-biru"><span class="tag">Sederhanakan</span><div class="mx center" style="font-size:2rem">${problemHTML(q)}</div></div>`}
    ${ansBox(p.input)}
    ${!p.fb&&p.hints<3?`<button class="hintbtn" data-act="hint">💡 Butuh petunjuk? (${p.hints}/3)</button>`:''}
    ${hints}
    ${p.fb?fbBox(p.fb.ok,p.fb.ok?p.fb.msg+(q.story?`<br>Tafsirkan: ${q.story.sym} = ${CR(q.coef,q.m)} ≈ <b>${apxOf(q)} ${q.story.unit}</b>. Masuk akal, karena ${Math.floor(Math.sqrt(q.n))}² &lt; ${q.n} &lt; ${Math.floor(Math.sqrt(q.n))+1}², jadi nilainya di antara ${Math.floor(Math.sqrt(q.n))} dan ${Math.floor(Math.sqrt(q.n))+1}.`:''):p.fb.msg+`<br><span class="muted small">Pembahasan: ${solution(q)}</span>`):''}
    <p class="muted small" style="font-variant-numeric:tabular-nums">Hasilmu: ${pb} benar dari ${pr.length} soal. Petunjuk tidak mengurangi nilai.</p>`;
  let bar;
  if(p.fb) bar=p.fb.ok?`<button class="btn primary" data-act="pracNext">Soal berikutnya →</button>`:`<div class="row"><button class="btn ghost" data-act="pracRetry">Coba lagi</button><button class="btn primary" data-act="pracNext">Coba soal mirip →</button></div>`;
  else bar=`${keyboard(p.input)}<div class="row"><button class="btn ghost" data-act="sheet" data-tab="tabel" style="flex:0 0 auto" aria-label="Tabel kuadrat">🔢</button><button class="btn primary" data-act="pracCheck" ${p.input?'':'disabled'}>Periksa</button></div>`;
  return topbar('Latihan Soal',null,true)+`<main><div class="wrap">${body}</div></main>`+actions(bar);
}

/* ================= Matematika di Sekitar Kita (Pojok Literasi) ================= */
function newLit(story){ S.lit={story:story||null,step:1,tapped:[],model:null,input:'',fb:null,approx:null,concl:null}; }
const curStory=()=>STORIES.find(x=>x.id===(S.lit&&S.lit.story));
function viewLiterasi(){
  const t=S.lit, u=U();
  if(!t.story){
    const cards=STORIES.map((st,i)=>`<button class="world ${['t-kun','t-biru','t-lav'][i%3]}" data-act="story" data-id="${st.id}" style="--d:${i*0.08}s"><span class="wico">${ICO.earth}</span><div><b>${st.title}</b><span>${st.topic}</span></div><span class="wbadge">${(u.lit||{})[st.id]?'✓':'⭐ 3'}</span></button>`).join('');
    return topbar('Matematika di Sekitar Kita')+`<main class="has-nav"><div class="wrap">
      <div class="say">${MASCOT('float')}<p class="bubble">Bentuk akar ada di sekitar kita! Pilih satu cerita, lalu selesaikan dengan langkah <b>Rumuskan → Kerjakan → Tafsirkan</b>.</p></div>
      <div class="worlds">${cards}</div>
    </div></main>${bnav()}`;
  }
  const st=curStory();
  const chip=(id)=>t.step===1?`<button class="chip ${t.tapped.includes(id)?'on':''}" data-act="tap" data-id="${id}" aria-pressed="${t.tapped.includes(id)}">${st.chips[id]}</button>`:`<b>${st.chips[id]}</b>`;
  const text=st.parts.map(p=>`<p class="stim">${p.replace(/\{(\w)\}/g,(m,k)=>chip(k))}</p>`).join('');
  const cyc=['Rumuskan','Kerjakan','Tafsirkan'].map((n,i)=>`<span class="${t.step>i+1?'done':t.step===i+1?'on':''}">${t.step>i+1?'✓ ':''}${i+1}. ${n}</span>`).join('');
  let body=`<div class="cycle" aria-label="Siklus literasi">${cyc}</div>
   <div class="card t-kun"><span class="tag">${st.title}</span>${st.ill()}${text}</div>`;
  let bar='';
  if(t.step===1){
    const both=t.tapped.length===Object.keys(st.chips).length;
    body+=`<div class="card"><p><b>Langkah 1 · Rumuskan</b></p><p class="small">Ketuk ukuran-ukuran yang penting pada cerita di atas.</p>
      ${both?`<p class="small">${st.modelQ}</p><div class="opts">${st.models.map((m,i)=>`<button class="opt ${t.model===i?(i===st.modelOk?'sel-ok':'sel-no'):''}" data-act="model" data-o="${i}" ${t.model===st.modelOk?'disabled':''}>${m}</button>`).join('')}</div>`:''}
      ${t.model!==null?(t.model===st.modelOk?fbBox(true,st.modelYes):fbBox(false,st.modelNo)):''}</div>`;
    bar=`<button class="btn primary" data-act="litNext" ${t.model===st.modelOk?'':'disabled'}>Lanjut ke Kerjakan →</button>`;
  } else if(t.step===2){
    body+=`<div class="card"><p><b>Langkah 2 · Kerjakan</b></p><p class="small">${st.workQ}</p></div>${ansBox(t.input)}${t.fb?fbBox(t.fb.ok,t.fb.msg):''}`;
    bar=t.fb&&t.fb.ok?`<button class="btn primary" data-act="litNext">Lanjut ke Tafsirkan →</button>`:`${keyboard(t.input)}<button class="btn primary" data-act="litCheck" ${t.input?'':'disabled'}>Periksa</button>`;
  } else if(t.step===3){
    const [lo,hi,val]=st.nl, pos=(val-lo)/(hi-lo)*100, ok=t.approx===st.apxOk;
    body+=`<div class="card"><p><b>Langkah 3 · Tafsirkan</b></p><p class="small">${st.apxQ}</p>
      <div class="opts">${st.apx.map((a,i)=>`<button class="opt ${t.approx===i?(i===st.apxOk?'sel-ok':'sel-no'):''}" data-act="approx" data-o="${i}" ${ok?'disabled':''}>${a}</button>`).join('')}</div>
      ${t.approx!==null&&!ok?fbBox(false,st.apxHint):''}
      ${ok?`<div class="nl" aria-label="Garis bilangan: nilainya sekitar ${approx(val)}"><div class="line"></div>
        ${[lo,(lo+hi)/2,hi].map(n=>{const x=(n-lo)/(hi-lo)*100;return `<div class="tick" style="left:calc(${x}% - 1px)"></div><div class="lbl" style="left:${x}%">${n}</div>`}).join('')}
        <div class="dot" style="left:${pos}%"></div><div class="dl" style="left:${pos}%">≈ ${approx(val)}</div></div>`:''}</div>`;
    if(ok) body+=`<div class="card"><p class="small"><b>Kesimpulan:</b> ${st.conclQ}</p><div class="cmp">${st.cmp.map(c=>`<span>${c[0]}</span><b>${c[1]}</b>`).join('')}</div><div class="opts">${st.concl.map((c,i)=>`<button class="opt ${t.concl===i?(i===st.conclOk?'sel-ok':'sel-no'):''}" data-act="concl" data-o="${i}" ${t.concl===st.conclOk?'disabled':''}>${c}</button>`).join('')}</div>
      ${t.concl===st.conclOk?fbBox(true,st.conclYes,'Tepat, dan masuk akal!'):t.concl!==null?fbBox(false,st.conclNo):''}</div>`;
    bar=`<button class="btn primary" data-act="litDone" ${t.concl===st.conclOk?'':'disabled'}>Selesai</button>`;
  } else {
    body=`<div class="card t-lav" style="align-items:center;text-align:center"><div class="kaka-big">${MASCOT('float')}</div><h2>Cerita selesai!</h2><p class="small">+3 ⭐ untukmu</p></div>
      <div class="card"><p>Kamu sudah memakai bentuk akar untuk masalah nyata:</p><p class="small">${st.key}</p></div>`;
    bar=`<div class="row"><button class="btn ghost" data-act="litAgain">↺ Ulangi</button><button class="btn primary" data-act="litMenu">Cerita lain</button></div>`;
  }
  return topbar('Matematika di Sekitar Kita',null,t.step<4)+`<main><div class="wrap">${body}</div></main>`+actions(bar);
}

/* ================= Paket Soal ================= */
function viewSoal(){
  const ex=S.exam, u=U();
  if(!ex){
    const cards=['mudah','sedang','sulit'].map(l=>{const r=(u.paket||{})[l],[nm,desc,tone,em]=LEVEL_INFO[l];
      return `<button class="lvl ${tone}" data-act="examStart" data-l="${l}"><span class="badge">${em}</span><div><b style="font-size:1.15rem;font-weight:900">${nm} · 10 soal</b><p class="small muted">${desc}</p><p class="small" style="font-weight:800;margin-top:4px">${r?`Terakhir ${r.last} · Terbaik ${r.best} · ${r.n}×`:'Belum dikerjakan'}</p></div><span class="go">↗</span></button>`}).join('');
    return topbar('Paket Soal')+`<main class="has-nav"><div class="wrap">
      <div class="card t-ungu" style="flex-direction:row;align-items:center"><div style="flex:1"><h2 style="color:#fff">Uji kemampuanmu!</h2><p class="small muted">10 soal per tingkat. Pindah soal sesukamu, nilai muncul setelah Selesai. Tanpa batas waktu.</p></div>${ICO.trophy.replace('class="ico"','style="width:72px;height:72px;flex:0 0 72px"')}</div>
      ${cards}
      <p class="muted small">Kartu rumus, tabel kuadrat, dan kalkulator tidak bisa dibuka selama mengerjakan paket soal.</p>
    </div></main>${bnav()}`;
  }
  const qs=BANK[ex.level], name=LEVEL_INFO[ex.level][0];
  if(ex.done){
    const benar=ex.result.filter(Boolean).length, nilai=benar*10;
    const review=qs.map((q,i)=>{
      const a=ex.answers[i], ok=ex.result[i];
      const yours=q.type==='in'?(a?fmtInput(a):'<span class="muted">tidak dijawab</span>'):(a===undefined?'<span class="muted">tidak dijawab</span>':q.options[a]);
      const key=q.type==='in'?CR(q.q.coef,q.q.m):q.options[q.correct];
      return `<div class="card"><div class="vhead"><span class="tag">Soal ${i+1}</span><span class="pill ${ok?'good':'bad'}">${ok?'✓ Benar':'✗ Salah'}</span></div>
        <div>${q.type==='in'?`Sederhanakan <span class="mx" style="font-size:1.25rem">${problemHTML(q.q)}</span>`:q.q}</div>
        <div class="cmp"><span>Jawabanmu</span><b>${yours}</b>${ok?'':`<span>Jawaban benar</span><b>${key}</b>`}</div>
        <p class="small muted">Pembahasan: ${q.type==='in'?solution(q.q):q.why}</p></div>`}).join('');
    return topbar('Nilai Paket '+name)+`<main><div class="wrap">
      <div class="card ${nilai>=70?'t-lav':'t-kun'}" style="align-items:center;text-align:center">${MASCOT('','width:96px;height:96px')}<span class="tag">Nilai paket ${name.toLowerCase()}</span><div class="score">${nilai}</div><b>${benar} dari 10 soal benar · ${kategori(nilai)}</b>
        <p class="small muted">${nilai>=70?'Kamu sudah tuntas. Coba tingkat berikutnya!':'Pelajari pembahasan di bawah, lalu coba lagi. Kamu juga bisa mengulang materi di menu Belajar.'}</p></div>
      <h3>Pembahasan</h3>${review}
    </div></main>`+actions(`<div class="row"><button class="btn ghost" data-act="examStart" data-l="${ex.level}">↺ Ulangi</button><button class="btn primary" data-act="examMenu">Pilih tingkat lain</button></div>`);
  }
  const q=qs[ex.i], a=ex.answers[ex.i];
  const answered=qs.filter((qq,i)=>qq.type==='in'?!!ex.answers[i]:ex.answers[i]!==undefined).length;
  const dots=qs.map((qq,i)=>{const has=qq.type==='in'?!!ex.answers[i]:ex.answers[i]!==undefined;return `<button class="qdot ${i===ex.i?'cur':''} ${has?'has':''}" data-act="examGo" data-i="${i}" aria-label="Soal ${i+1}${has?', sudah dijawab':''}">${i+1}</button>`}).join('');
  const qhtml=q.type==='in'?`<div class="card ${LEVEL_INFO[ex.level][2]}"><span class="tag">Sederhanakan</span><div class="mx center" style="font-size:2rem">${problemHTML(q.q)}</div></div>${ansBox(a||'')}`
    :`<div class="card">${q.ill||''}<p>${q.q}</p><div class="opts">${q.options.map((o,oi)=>`<button class="opt ${a===oi?'sel':''}" data-act="examPick" data-o="${oi}" aria-pressed="${a===oi}">${String.fromCharCode(65+oi)}. ${o}</button>`).join('')}</div></div>`;
  const confirm=ex.confirm?`<div class="fb no" role="alert"><b class="h">Masih ada ${10-answered} soal belum dijawab</b><div>Soal yang tidak dijawab dihitung salah. Tetap selesai?</div><div class="row"><button class="btn ghost" data-act="examCancel">Kembali mengerjakan</button><button class="btn primary" data-act="examSubmit" data-force="1">Ya, selesai</button></div></div>`:'';
  const last=ex.i===9;
  const navb=`<div class="row"><button class="btn ghost" data-act="examPrev" ${ex.i===0?'disabled':''}>← Sebelumnya</button>${last?`<button class="btn primary" data-act="examSubmit">Selesai</button>`:`<button class="btn primary" data-act="examNext">Berikutnya →</button>`}</div>`;
  return topbar('Paket '+name,[ex.i+1,10])+`<main><div class="wrap">
    <div class="vhead"><span class="tag">Soal ${ex.i+1} dari 10</span><span class="muted small">${answered}/10 dijawab</span></div>
    ${qhtml}${confirm}
    <div><p class="small muted" style="margin-bottom:8px">Lompat ke soal:</p><div class="qdots">${dots}</div></div>
    ${!last?`<button class="linkbtn" data-act="examSubmit">Selesai dan lihat nilai</button>`:''}
  </div></main>`+actions((q.type==='in'?keyboard(a||''):'')+navb);
}

/* ================= Hutan Pengetahuan ================= */
function viewHutan(){
  const u=U();
  const st=MOD_ORDER.map((m,i)=>{ const p=modProg(u,m), n=LESSONS[m].length;
    return `<button class="station ${MODS[m].tone}" data-act="mod" data-m="${m}" style="--d:${i*0.1}s"><span class="snum ${p.done?'done':''}">${p.done?'✓':i+1}</span><div><b>${MODS[m].emoji} ${MODS[m].title}</b><span class="small muted">${MODS[m].desc}</span><span class="small" style="font-weight:800">${p.done?'Selesai ✓':p.li>0?`Lanjut layar ${p.li+1} dari ${n}`:'Mulai'}</span></div><span class="go">↗</span></button>`; }).join('');
  return topbar('Hutan Pengetahuan')+`<main class="has-nav"><div class="wrap">
    <div class="scene-card">${SCENE()}<div class="scene-kaka">${MASCOT('float')}</div>
      <div class="scene-text"><span class="tag">4 pos materi</span><h2>Hutan <mark>Pengetahuan</mark></h2></div></div>
    <div class="say">${MASCOT('')}<p class="bubble">Setiap pos berisi cerita pendek, gambar, dan contoh yang bisa kamu coba sendiri. Mulai dari pos 1, ya!</p></div>
    <div class="trail">${st}</div>
    <button class="world t-kun" data-act="nav" data-to="komik"><span class="wico gem">📖</span><div><b>Komik Matematika</b><span>Belajar lewat cerita bergambar KAKA</span></div><span class="wbadge">${Object.keys(u.komik||{}).length}/${COMICS.length}</span></button>
  </div></main>${bnav()}`;
}

/* ================= Tantangan KAKA (mini games) ================= */
let raceTimer=null;
function stopRace(){ if(raceTimer){ clearInterval(raceTimer); raceTimer=null; } }
/** Gambar kecil di kartu menu game. */
function GAME_ART(id){
  const w=(inner,bg)=>`<svg viewBox="0 0 120 80" aria-hidden="true"><rect width="120" height="80" rx="14" fill="${bg}"/>${inner}</svg>`;
  if(id==='tebak') return w(`${[22,60,98].map((x,i)=>`<path d="M${x} 0v${[30,44,26][i]}" stroke="#5FAE63" stroke-width="3"/><g class="swing" style="animation-delay:${-i*.6}s;transform-origin:${x}px 0"><circle cx="${x}" cy="${[38,52,34][i]}" r="12" fill="#2DD4BF" fill-opacity=".35" stroke="#A7F3D0" stroke-width="2"/><text x="${x}" y="${[42,56,38][i]}" font-size="12" font-weight="900" text-anchor="middle" fill="#fff">${[4,6,8][i]}</text></g>`).join('')}<circle cx="14" cy="66" r="2" fill="#FDE68A" class="ff"/><circle cx="104" cy="70" r="2" fill="#FDE68A" class="ff"/>`,'#134E4A');
  if(id==='puzzle') return w(`<g class="wob"><rect x="18" y="16" width="40" height="26" rx="4" fill="#8BC5F5"/><circle cx="58" cy="29" r="6" fill="#8BC5F5"/></g><g class="wob" style="animation-delay:-.8s"><rect x="62" y="16" width="40" height="26" rx="4" fill="#FFE18A"/><circle cx="62" cy="29" r="6" fill="#E4F2FE"/></g><g class="wob" style="animation-delay:-1.4s"><rect x="40" y="46" width="40" height="24" rx="4" fill="#F5A3C7"/><circle cx="60" cy="46" r="6" fill="#F5A3C7"/></g><text x="38" y="34" font-size="11" font-weight="900" text-anchor="middle" fill="#1F1A2E">√64</text><text x="82" y="34" font-size="11" font-weight="900" text-anchor="middle" fill="#1F1A2E">= 8</text>`,'#E4F2FE');
  if(id==='pintu') return w(`<path d="M44 74V28a16 16 0 0 1 32 0v46z" fill="#5B3FA3"/><path d="M48 74V30a12 12 0 0 1 24 0v44z" fill="#F472B6" class="glowdoor"/><path d="M48 74V30a12 12 0 0 1 12-12v56z" fill="#8061C9"/><circle cx="56" cy="50" r="2.5" fill="#FFE18A"/><circle cx="18" cy="66" r="9" fill="#F472B6"/><rect x="16" y="66" width="4" height="10" fill="#fff"/><circle cx="102" cy="64" r="10" fill="#2DD4BF"/><rect x="100" y="64" width="4" height="12" fill="#fff"/><g class="keyfly"><circle cx="92" cy="22" r="6" fill="none" stroke="#FFE18A" stroke-width="3"/><path d="M86 22h-14v5" stroke="#FFE18A" stroke-width="3" fill="none"/></g>`,'#3B1F6E');
  if(id==='cepat') return w(`<circle cx="60" cy="44" r="26" fill="#FFE18A" stroke="#F59E0B" stroke-width="5"/><rect x="54" y="12" width="12" height="6" rx="2" fill="#4A90C8"/><path d="M60 44V30" stroke="#E5484D" stroke-width="2.5" stroke-linecap="round" class="hand" style="transform-origin:60px 44px"/><circle cx="60" cy="44" r="2.5" fill="#E5484D"/><circle cx="51" cy="40" r="4" fill="#1F1A2E"/><circle cx="69" cy="40" r="4" fill="#1F1A2E"/><path d="M53 54q7 6 14 0" stroke="#1F1A2E" stroke-width="2.5" fill="none" stroke-linecap="round"/><text x="16" y="30" font-size="16">⭐</text><text x="92" y="70" font-size="14">🏆</text>`,'#FFF5D1');
  if(id==='cocok') return w(`<g class="wob"><rect x="14" y="16" width="38" height="48" rx="8" fill="#BCA5F5"/><text x="33" y="45" font-size="12" font-weight="900" text-anchor="middle" fill="#fff">√12</text></g><g class="wob" style="animation-delay:-1s"><rect x="68" y="16" width="38" height="48" rx="8" fill="#FFE18A"/><text x="87" y="45" font-size="12" font-weight="900" text-anchor="middle" fill="#5B3FA3">2√3</text></g><path d="M52 40h16" stroke="#8061C9" stroke-width="3" stroke-dasharray="4 3" class="dash"/>`,'#EFE8FF');
  return w(`<path d="M60 18v46M30 30h60" stroke="#8061C9" stroke-width="4" stroke-linecap="round"/><g class="tilt" style="transform-origin:60px 30px"><path d="M30 30l-10 22h20z" fill="#9AD69D"/><path d="M90 30l-10 22h20z" fill="#F5A3C7"/><text x="30" y="49" font-size="12" font-weight="900" text-anchor="middle" fill="#fff">✓</text><text x="90" y="49" font-size="12" font-weight="900" text-anchor="middle" fill="#fff">✗</text></g><rect x="48" y="62" width="24" height="6" rx="3" fill="#8061C9"/>`,'#FFF9F0');
}
const DOOR=(open)=>`<svg class="door-svg" viewBox="0 0 160 200" aria-hidden="true"><path d="M20 196V70a60 60 0 0 1 120 0v126z" fill="#3B1F6E"/><path d="M30 196V72a50 50 0 0 1 100 0v124z" fill="url(#dg)"/><defs><radialGradient id="dg" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#FFF5D1"/><stop offset=".45" stop-color="#F472B6"/><stop offset="1" stop-color="#7C2D6B"/></radialGradient></defs>${open?'<g class="door-burst"><text x="80" y="130" font-size="34" text-anchor="middle">⭐</text></g>':''}<g class="door-leaf"><path d="M30 196V72a50 50 0 0 1 100 0v124z" fill="#8061C9"/><path d="M42 186V80a38 38 0 0 1 76 0v106z" fill="none" stroke="#BCA5F5" stroke-width="4"/><circle cx="112" cy="132" r="7" fill="#FFE18A"/><circle cx="80" cy="96" r="13" fill="#F59E0B"/><path d="M80 90v12" stroke="#3B1F6E" stroke-width="4" stroke-linecap="round"/></g></svg>`;
const KEYSVG='<svg class="keyico" viewBox="0 0 40 20" aria-hidden="true"><circle cx="9" cy="10" r="6.5" fill="none" stroke="#B7791F" stroke-width="3.5"/><path d="M15 10h22M31 10v6M26 10v4" stroke="#B7791F" stroke-width="3.5" stroke-linecap="round" fill="none"/></svg>';
const FIREFLIES='<div class="fireflies" aria-hidden="true">'+Array.from({length:7},(_,i)=>`<i style="--x:${8+i*13}%;--y:${20+((i*37)%60)}%;--dl:${-i*.7}s"></i>`).join('')+'</div>';

function newGame(id){
  stopRace();
  const g={id,i:0,score:0,done:false,picked:null,total:GAMES[id].total,wrong:0,streak:0,best:0};
  if(id==='tebak') g.q=TEBAK_GEN(0);
  if(id==='bs') g.items=shuffle(TF_BANK).slice(0,g.total);
  if(id==='cocok'){ const seen=new Set(),pairs=[]; let t=0; while(pairs.length<5&&t++<300){ const q=gen(pairs.length<3?'mudah':'sedang'); const key=q.c+'-'+q.n; if(seen.has(key)) continue; seen.add(key); pairs.push({l:problemHTML(q),r:CR(q.coef,q.m),plain:problemPlain(q)}); } g.pairs=pairs; g.right=shuffle(pairs.map((p,i)=>i)); g.sel=null; g.matched=[]; g.flash=null; }
  if(id==='puzzle'){ const a=pzSimp('mudah'); const b=pzSimp('sedang',a.n); b.story=storyOf(mk(1,b.k,b.m)); g.probs=[a,b,pzAdd(),pzRat()].map(p=>Object.assign(p,{tiles:shuffle([0,1,2,3]),rot:shuffle([-5,4,-3,6])})); g.ans=[]; g.checked=null; }
  if(id==='pintu'){ g.q=three(DOORS[0].gen()); g.tried=[]; g.open=false; }
  if(id==='cepat'){ g.qs=CEPAT_GEN.map(f=>f()); g.answers=[]; g.start=Date.now(); g.end=g.start+CEPAT_SEC*1000; g.flash=null; }
  S.game=g;
}
function gameFinish(){
  const g=S.game, u=U(); if(g.done) return; g.done=true; stopRace();
  if(g.id==='cepat') g.used=Math.min(CEPAT_SEC,Math.round((Date.now()-g.start)/1000));
  u.games=u.games||{}; const prev=u.games[g.id]||{best:0,plays:0};
  const rec={best:Math.max(prev.best,g.score),plays:prev.plays+1};
  if(g.id==='cepat'){ rec.time=prev.time||null; if(g.score===g.total&&(!prev.time||g.used<prev.time)){ rec.time=g.used; g.newRecord=true; } }
  u.games[g.id]=rec;
  logEv('game',`${GAMES[g.id].name} selesai`,`${g.score}/${g.total}`,null);
  save(); checkBadges();
  if(g.score>=Math.ceil(g.total*0.7)){ setTimeout(celebrate,60); sfx('win'); }
}
function gameRight(qtext,ans){ const g=S.game; g.score++; g.streak++; g.best=Math.max(g.best,g.streak); addStars(1); starPop(); sfx('ok'); logEv('game',`${GAMES[g.id].name}: ${qtext}`,ans,true); }
function gameWrong(qtext,ans){ const g=S.game; g.wrong++; g.streak=0; sfx('no'); logEv('game',`${GAMES[g.id].name}: ${qtext}`,ans,false); }
const hud=(g,extra='')=>`<div class="hud"><span class="hpill">⭐ ${g.score}</span>${g.streak>=2?`<span class="hpill fire">🔥 ${g.streak} beruntun</span>`:''}${extra}<span class="hpill">${Math.min(g.i+1,g.total)}/${g.total}</span></div>`;
const nextLbl=(g,a,b)=>g.i<g.total-1?a:(b||'Lihat hasil 🏆');

function viewTantangan(){
  const u=U(), g=S.game;
  if(!g){
    const cards=GAME_ORDER.map((id,i)=>{ const G=GAMES[id], r=(u.games||{})[id];
      return `<button class="gcard ${G.tone}" data-act="gameStart" data-g="${id}" style="--d:${i*0.07}s"><span class="gart">${GAME_ART(id)}</span><b>${G.em} ${G.name}</b><span class="gdesc">${G.desc}</span><span class="gfoot"><span class="grec">${r?`🏅 ${r.best}/${G.total}`:'Baru!'}</span><span class="gplay">Main ▶</span></span></button>`; }).join('');
    return topbar('Tantangan KAKA')+`<main class="has-nav"><div class="wrap">
      <div class="say">${KAKA_DRESS('float')}<p class="bubble">Ayo main! Setiap jawaban benar = <b>1 bintang ⭐</b>. Kamu punya <b>${u.stars||0} bintang</b>. Nyalakan 🔊 untuk musik game!</p></div>
      <div class="gcards">${cards}</div>
    </div></main>${bnav()}`;
  }
  const G=GAMES[g.id];
  if(g.done){
    const pct=g.score/g.total, title=pct===1?'Sempurna!':pct>=.7?'Hebat sekali!':pct>=.4?'Bagus, terus berlatih!':'Ayo coba lagi!';
    const starsRow=[1,2,3].map(k=>`<span class="bigstar ${pct>=[.01,.5,.9][k-1]?'on':''}" style="--d:${k*.18}s">⭐</span>`).join('');
    const review=g.id==='cepat'?`<div class="card"><h3>Pembahasan</h3>${g.qs.map((q,k)=>{ const a=g.answers[k]; const ok=a!=null&&a===q.correct;
        return `<div class="rv ${ok?'ok':'no'}"><span class="rvno">${ok?'✓':'✗'}</span><div>${q.story?`<p class="small">${q.story.em} ${q.story.text} ${q.story.ask}</p>`:''}<div class="mx">${q.q}</div><p class="small">Jawabanmu: <b>${a==null?'(tidak sempat)':q.options[a]}</b>${ok?'':` · Benar: <b>${q.options[q.correct]}</b>`}</p><p class="small muted">${q.why}</p></div></div>`; }).join('')}</div>`:'';
    const extra=g.id==='cepat'?`<p class="small">⏱️ Waktu: <b>${g.used} detik</b>${g.newRecord?' · 🎉 Rekor baru!':(((u.games||{}).cepat||{}).time?` · Rekor: ${((u.games||{}).cepat||{}).time} detik`:'')}</p>`:g.best>=3?`<p class="small">🔥 Jawaban benar beruntun terbaik: <b>${g.best}</b></p>`:'';
    return topbar(G.name)+`<main><div class="wrap">
      <div class="card result ${G.tone}" style="align-items:center;text-align:center"><div class="kaka-big">${KAKA_DRESS('jump')}</div>
        <div class="starsrow">${starsRow}</div><h2>${title}</h2>
        <div class="score">${g.score}/${g.total}</div><b>+${g.score} ⭐ bintang</b>${extra}
        <p class="small muted">Rekor terbaikmu: ${((u.games||{})[g.id]||{}).best||g.score}/${g.total}</p></div>
      ${review}
    </div></main>`+actions(`<div class="row"><button class="btn ghost" data-act="gameStart" data-g="${g.id}">↺ Main lagi</button><button class="btn primary" data-act="gameMenu">Game lain</button></div>`);
  }
  let body='', bar='';
  if(g.id==='tebak'){
    const q=g.q, answered=g.picked!==null, ok=g.picked===q.correct;
    const vines=q.options.map((o,oi)=>{ const cls=answered?(oi===q.correct?(ok?'caught':'right'):oi===g.picked?'wrong':'fade'):'';
      return `<div class="vine" style="--len:${[70,120,90][oi]}px;--dl:${-oi*.9}s;--tx:${[150,80,10][oi]}px"><i class="stem"></i><button class="berry b${oi} ${cls}" data-act="gPick" data-o="${oi}" ${answered?'disabled':''} aria-label="Jawaban ${strip(o)}">${o}</button></div>`; }).join('');
    body=`${hud(g)}${SQ(q)}<div class="jungle">
        <div class="canopy" aria-hidden="true"></div>${FIREFLIES}
        <div class="jg-q"><span class="petal">🌸</span><div class="mx">${q.q}</div></div>
        <div class="vines">${vines}</div>
        <div class="jg-kaka ${answered?(ok?'happy':'sad'):''}">${MASCOT('')}${answered&&ok?'<span class="plus">+1 ⭐</span>':''}</div>
      </div>
      ${answered?fbBox(ok,ok?q.why:`Jawaban yang benar: <b>${q.options[q.correct]}</b>. ${q.why}`,ok?'Tertangkap! +1 ⭐':'Ups, meleset!'):'<p class="small muted center">Ketuk gelembung yang berisi jawaban benar.</p>'}`;
    bar=answered?`<button class="btn primary" data-act="gNext">${nextLbl(g,'Gelembung berikutnya 🫧')}</button>`:'';
  } else if(g.id==='puzzle'){
    const p=g.probs[g.i], all=[...p.steps,p.extra], full=g.ans.length===3;
    const slots=[0,1,2].map(k=>{ const t=g.ans[k]; const st=g.checked?(g.checked==='ok'?'good':(t===k?'good':'bad')):'';
      return t==null?`<div class="pz slot c${k+1}" aria-label="Tempat keping ${k+1}"><span>${k+1}</span></div>`:`<button class="pz in c${k+1} ${st}" data-act="sOut" data-k="${k}" ${g.checked?'disabled':''}><span class="mx">${all[t]}</span></button>`; }).join('');
    const pool=p.tiles.filter(t=>!g.ans.includes(t)).map((t,k)=>`<button class="pz loose" style="--r:${p.rot[k]}deg;--d:${k*.06}s" data-act="sIn" data-t="${t}" ${g.checked||full?'disabled':''}><span class="mx">${all[t]}</span></button>`).join('');
    body=`${hud(g)}${SQ(p)}<div class="pz-board ${g.checked==='ok'?'solved':''}">
        <div class="pz top c0"><span class="small">Sederhanakan</span><span class="mx">${p.top}</span></div>${slots}
        ${g.checked==='ok'?'<span class="pz-owl" aria-hidden="true">🦉</span>':''}
      </div>
      ${g.checked?fbBox(g.checked==='ok',g.checked==='ok'?'Puzzle utuh! Semua langkah tersusun benar.':`Urutan yang benar: ${p.steps.join(' ')}`,g.checked==='ok'?'Klik! +1 ⭐':'Kepingannya belum pas'):`<p class="small muted center">Ketuk kepingan untuk memasangnya. Ada <b>1 keping pengecoh</b>!</p><div class="pz-pool">${pool}</div>`}`;
    bar=g.checked?`<button class="btn primary" data-act="gNext">${nextLbl(g,'Puzzle berikutnya 🧩')}</button>`:'';
  } else if(g.id==='pintu'){
    const q=g.q, D=DOORS[g.i];
    const path=DOORS.map((d,k)=>`<span class="dstep ${k<g.i||(k===g.i&&g.open)?'done':k===g.i?'cur':''}">${k<g.i||(k===g.i&&g.open)?'✓':k+1}</span>`).join('<i></i>');
    const keys=q.options.map((o,oi)=>{ const st=g.open?(oi===q.correct?'right':'fade'):g.tried.includes(oi)?'wrong':''; return `<button class="keybtn ${st}" data-act="kPick" data-o="${oi}" ${g.open||g.tried.includes(oi)?'disabled':''}>${KEYSVG}<span>${o}</span></button>`; }).join('');
    body=`${hud(g)}${SQ(q)}<div class="mforest">
        <div class="mf-bg" aria-hidden="true"><span class="mush m1"></span><span class="mush m2"></span><span class="mush m3"></span></div>${FIREFLIES}
        <div class="dpath">${path}</div>
        <div class="door-wrap ${g.open?'open':''} ${g.flash==='no'?'shake':''}">${DOOR(g.open)}</div>
        <div class="door-q"><span class="tag">Pintu ${g.i+1} · ${D.lv}</span><div class="mx">${q.q}</div></div>
      </div>
      <div class="keys">${keys}</div>
      ${g.open?fbBox(true,q.why,g.tried.length?'Pintu terbuka!':'Pintu terbuka! +1 ⭐'):g.tried.length?`<p class="small err center">Kunci itu tidak cocok. Coba kunci lain! ${g.tried.length>=1?'Petunjuk: hitung pelan-pelan, langkah demi langkah.':''}</p>`:'<p class="small muted center">Pilih kunci berisi jawaban yang benar.</p>'}`;
    bar=g.open?`<button class="btn primary" data-act="gNext">${nextLbl(g,'Masuk pintu berikutnya 🚪','Lihat hasil 🏆')}</button>`:'';
  } else if(g.id==='cepat'){
    const q=g.qs[g.i], left=Math.max(0,g.end-Date.now()), frac=left/(CEPAT_SEC*1000), C=2*Math.PI*44;
    body=`<div class="cepat">
        <div class="clockrow"><div class="clock ${frac<.25?'hurry':''}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#FFE18A" stroke="#F3E3C7" stroke-width="9"/><circle id="cRing" cx="50" cy="50" r="44" fill="none" stroke="#F59E0B" stroke-width="9" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-frac)}" transform="rotate(-90 50 50)"/><circle cx="38" cy="44" r="5" fill="#1F1A2E"/><circle cx="62" cy="44" r="5" fill="#1F1A2E"/><path d="M40 60q10 8 20 0" stroke="#1F1A2E" stroke-width="3" fill="none" stroke-linecap="round"/></svg><b id="cSec">${Math.ceil(left/1000)}</b></div>
          <div class="lanes"><div class="lane"><span class="lname">KAKA</span><div class="ltrack"><span class="runner2" style="left:${g.i/g.total*82}%">${MASCOT('')}</span><span class="flag">🏁</span></div></div>
            <div class="lane"><span class="lname">Jam</span><div class="ltrack"><span id="cJam" class="runner2 jam" style="left:${(1-frac)*82}%">⏳</span><span class="flag">🏁</span></div></div></div></div>
        ${hud(g)}
        ${SQ(q)}<div class="gq t-biru ${g.flash==='no'?'shake':g.flash==='ok'?'pop':''}"><span class="tag">Soal ${g.i+1} dari ${g.total} · cepat!</span><div class="mx center">${q.q}</div></div>
        <div class="opts grid2 fastopts">${q.options.map((o,oi)=>`<button class="opt fo${oi}" data-act="cPick" data-o="${oi}">${o}</button>`).join('')}</div>
      </div>`;
  } else if(g.id==='bs'){
    const it=g.items[g.i], answered=g.picked!==null, ok=g.picked===it.a;
    body=`${hud(g)}<div class="bs-stage">
        <div class="bs-kaka ${answered?(ok?'happy':'sad'):''}">${MASCOT('')}</div>
        <div class="bs-card ${answered?'flip':''}"><span class="tag">KAKA berkata…</span><div class="mx center">${it.s}</div></div>
      </div>
      <div class="bsrow"><button class="bsbtn yes ${answered?(it.a?'right':g.picked===true?'wrong':'fade'):''}" data-act="tfPick" data-v="1" ${answered?'disabled':''}><span>👍</span>Benar</button><button class="bsbtn nope ${answered?(!it.a?'right':g.picked===false?'wrong':'fade'):''}" data-act="tfPick" data-v="0" ${answered?'disabled':''}><span>👎</span>Salah</button></div>
      ${answered?fbBox(ok,it.why,ok?'Tepat! +1 ⭐':'Belum tepat'):''}`;
    bar=answered?`<button class="btn primary" data-act="gNext">${nextLbl(g,'Berikutnya →')}</button>`:'';
  } else if(g.id==='cocok'){
    const left=g.pairs.map((p,i)=>`<button class="mtile ml ${g.matched.includes(i)?'done':g.sel===i?'sel':''} ${g.flash&&g.flash.l===i?'shake':''}" data-act="mL" data-i="${i}" ${g.matched.includes(i)?'disabled':''} style="--d:${i*.06}s">${p.l}</button>`).join('');
    const right=g.right.map((i,k)=>`<button class="mtile mr ${g.matched.includes(i)?'done':''} ${g.flash&&g.flash.r===i?'shake':''}" data-act="mR" data-i="${i}" ${g.matched.includes(i)?'disabled':''} style="--d:${k*.06+.1}s">${g.pairs[i].r}</button>`).join('');
    body=`<div class="hud"><span class="hpill">⭐ ${g.score}</span>${g.streak>=2?`<span class="hpill fire">🔥 ${g.streak} beruntun</span>`:''}<span class="hpill">${g.matched.length}/5 cocok</span></div>
      <p class="small muted center">Ketuk kartu soal (ungu), lalu kartu jawabannya (kuning).</p>
      <div class="match"><div class="mcol">${left}</div><div class="mcol">${right}</div></div>
      ${g.flash&&g.flash.msg?`<p class="small ${g.flash.ok?'':'err'} center">${g.flash.msg}</p>`:''}`;
  }
  return topbar(G.name)+`<main><div class="wrap gstage">${body}</div></main>`+(bar?actions(bar):'');
}
function cepatTimer(){
  stopRace();
  raceTimer=setInterval(()=>{ const g=S.game; if(!g||g.id!=='cepat'||g.done){ stopRace(); return; }
    const left=g.end-Date.now(), frac=Math.max(0,left/(CEPAT_SEC*1000)), C=2*Math.PI*44;
    const ring=document.getElementById('cRing'), sec=document.getElementById('cSec'), jam=document.getElementById('cJam');
    if(ring) ring.setAttribute('stroke-dashoffset',String(C*(1-frac)));
    const s=Math.max(0,Math.ceil(left/1000)); if(sec&&sec.textContent!==String(s)){ sec.textContent=String(s); if(s<=10&&s>0) sfx('tick'); }
    if(jam) jam.style.left=((1-frac)*82)+'%';
    if(left<=0){ gameFinish(); render(); window.scrollTo(0,0); } },250);
}

/* ================= Komik Matematika ================= */
function viewKomik(){
  const u=U(), k=S.komik;
  if(!k){
    const list=COMICS.map((c,i)=>`<button class="world ${c.tone}" data-act="comic" data-id="${c.id}" style="--d:${i*.08}s"><span class="wico gem">${c.em}</span><div><b>${c.title}</b><span>Bersama ${CAST_NAME[c.hero]} · ${c.panels.length} panel</span></div><span class="wbadge">${(u.komik||{})[c.id]?'✓ Dibaca':'Baca'}</span></button>`).join('');
    return topbar('Komik Matematika')+`<main class="has-nav"><div class="wrap">
      <div class="say">${KAKA_DRESS('float')}<p class="bubble">Ayo baca komik bersama Rani, Dimas, dan aku! Panel muncul satu per satu saat kamu menekan <b>Lanjut</b>.</p></div>
      <div class="worlds">${list}</div></div></main>${bnav()}`;
  }
  const c=COMICS.find(x=>x.id===k.id), last=k.p>=c.panels.length-1;
  const panels=c.panels.slice(0,k.p+1).map((p,i)=>panelHTML(c,p,i,i===k.p&&k.p>0)).join('');
  return topbar(c.title,[k.p+1,c.panels.length])+`<main><div class="wrap wide-comic">
    <div class="comic-page">${panels}</div>
    ${last?'':`<button class="linkbtn small" data-act="cAll">Tampilkan semua panel sekaligus</button>`}
  </div></main>`+actions(`<div class="row"><button class="btn ghost" data-act="cPrev" ${k.p===0?'disabled':''}>← Kembali</button><button class="btn primary" data-act="${last?'cDone':'cNext'}">${last?'Selesai ✓':'Lanjut →'}</button></div>`);
}
/** Gulir ke panel terbaru setelah tampil. */
function comicScroll(){ requestAnimationFrame(()=>{ if(!S.komik) return; const el=document.getElementById('cp'+S.komik.p); if(el) el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'}); }); }

/* ================= Misi Rahasia KAKA ================= */
function viewMisi(){
  const u=U(), m=S.misi, opened=u.chests||0;
  if(!m){
    const nodes=CHESTS.map((c,i)=>{ const st=i<opened?'open':i===opened?'ready':'locked';
      return `<button class="chest-node n${i} ${st}" data-act="${st==='ready'?'misiStart':st==='open'?'misiReplay':'misiLocked'}" data-c="${i}" aria-label="${c.name}: ${st==='open'?'sudah dibuka':st==='ready'?'siap dibuka':'terkunci'}">${CHEST(st)}<span>${i+1}. ${c.name}</span></button>`; }).join('');
    return topbar('Misi Rahasia KAKA')+`<main class="has-nav"><div class="wrap">
      <div class="say">${MASCOT('float')}<p class="bubble">Ada 5 peti harta tersembunyi! Jawab benar minimal <b>2 dari 3</b> soal untuk membuka peti. Peti berikutnya makin menantang.</p></div>
      <div class="map">${nodes}</div>
      <p class="small muted" style="text-align:center">${opened}/5 peti terbuka${opened>=5?' · Semua harta sudah kamu temukan! 🎉':''}</p>
    </div></main>${bnav()}`;
  }
  const c=CHESTS[m.c];
  if(m.phase==='open'||m.phase==='fail'){
    const ok=m.phase==='open';
    return topbar(c.name)+`<main><div class="wrap">
      <div class="card ${ok?'t-kun':'t-lav'}" style="align-items:center;text-align:center">
        <div class="chest-big ${ok?'opening':''}">${CHEST(ok?'open':'ready')}</div>
        <h2>${ok?'Peti terbuka!':'Peti belum terbuka'}</h2>
        <p><b>${m.score} dari 3</b> jawaban benar${ok&&!m.replay?' · +5 ⭐ bonus':''}</p>
        <p class="small muted">${ok?(m.c<4?'Peti berikutnya sudah terbuka kuncinya. Ayo lanjutkan misi!':'Kamu menemukan semua harta KAKA!'):'Butuh minimal 2 jawaban benar. Coba lagi, ya!'}</p></div>
    </div></main>`+actions(`<div class="row"><button class="btn ghost" data-act="misiStart" data-c="${m.c}">↺ Coba lagi</button><button class="btn primary" data-act="misiMap">Kembali ke peta</button></div>`);
  }
  const q=m.q, answered=m.picked!==null;
  return topbar(c.name,[m.i+1,3])+`<main><div class="wrap">
    <div class="misi-head">${CHEST('ready')}<div><span class="tag">Misi peti ${m.c+1}</span><p class="small">Soal ${m.i+1} dari 3 · benar ${m.score}</p></div></div>
    <div class="card">${SQ(q)}<div class="mx center">${q.q}</div><div class="opts">${q.options.map((o,oi)=>`<button class="opt ${answered?(oi===q.correct?'sel-ok':oi===m.picked?'sel-no':''):''}" data-act="mPick" data-o="${oi}" ${answered?'disabled':''}>${String.fromCharCode(65+oi)}. ${o}</button>`).join('')}</div>
      ${answered?fbBox(m.picked===q.correct,q.why,m.picked===q.correct?'Benar!':'Belum tepat'):''}</div>
  </div></main>`+actions(answered?`<button class="btn primary" data-act="mNext">${m.i<2?'Soal berikutnya →':'Buka peti →'}</button>`:'');
}

/* ================= Galeri Prestasi ================= */
function viewPrestasi(){
  const u=U(); u.badges=u.badges||[];
  const cards=BADGES.map((b,i)=>{ const [v,t]=b.prog(u), got=u.badges.includes(b.id)||v>=t, pct=Math.min(100,Math.round(v/t*100));
    return `<div class="badge ${got?'got':''}" style="--d:${i*0.07}s"><span class="bem">${b.em}</span><b>${b.name}</b><span class="small muted">${b.desc}</span>
      <div class="ptrack"><i style="width:${pct}%;background:${got?'#E6B93A':'#BCA5F5'}"></i></div><span class="small" style="font-weight:800">${got?'Diraih! 🎉':`${Math.min(v,t)}/${t}`}</span></div>`; }).join('');
  const mods=MOD_ORDER.filter(m=>modProg(u,m).done).length;
  const board=[['🌳','Pos materi selesai',`${mods}/4`],['📖','Komik dibaca',`${Object.keys(u.komik||{}).length}/${COMICS.length}`],['🎮','Game dimainkan',`${GAME_ORDER.filter(id=>(u.games||{})[id]).length}/${GAME_ORDER.length}`],['💰','Peti harta terbuka',`${u.chests||0}/5`],['🌏','Cerita literasi selesai',`${Object.keys(u.lit||{}).length}/${STORIES.length}`],['🎯','Soal Hari Ini dijawab',`${u.dDays||0} hari`]]
    .map(([e,l,v])=>`<span>${e}</span><span class="small" style="font-weight:800">${l}</span><span class="pv">${v}</span>`).join('');
  const games=GAME_ORDER.map(id=>{ const r=(u.games||{})[id]; return `<span>${GAMES[id].em}</span><span class="small" style="font-weight:800">${GAMES[id].name}</span><span class="pv">${r?r.best+'/'+GAMES[id].total+(id==='cepat'&&r.time?` · ${r.time} dtk`:''):'–'}</span>`; }).join('');
  const cur=u.costume||'asli';
  const cos=COSTUMES.map(c=>{ const open=(u.stars||0)>=c.need; return `<button class="cos ${cur===c.id?'on':''} ${open?'':'locked'}" data-act="costume" data-id="${c.id}" aria-pressed="${cur===c.id}"><span class="cprev">${open?KAKA_DRESS('',c.id):'<span class="lock">🔒</span>'}</span><b>${c.em} ${c.name}</b><span class="small muted">${cur===c.id?'Dipakai ✓':open?'Ketuk untuk pakai':`${c.need} ⭐`}</span></button>`; }).join('');
  const tree=Math.min(4,mods);
  return topbar('Galeri Prestasi')+`<main class="has-nav"><div class="wrap">
    <div class="card t-kun" style="align-items:center;text-align:center"><div class="kaka-big">${KAKA_DRESS('float')}</div><span class="tag">Bintang terkumpul</span><div class="score twinkle">⭐ ${u.stars||0}</div><p class="small">${u.badges.length} dari ${BADGES.length} lencana diraih</p></div>
    <div class="sec"><h3>🎨 Kostum KAKA</h3></div>
    <div class="cosgrid">${cos}</div>
    <div class="sec"><h3>🎖️ Lencana</h3></div>
    <div class="badges">${cards}</div>
    <div class="card"><h3>🏆 Papan Prestasi</h3><div class="pboard">${board}</div></div>
    <div class="card tree-card t-cream"><div class="treebox">${TREE(tree)}</div><div><span class="tag">🌱 Benih Pengetahuan</span><b>${TREE_NAME[tree]}</b><span class="small muted">Pohon KAKA tumbuh setiap kamu menyelesaikan pos materi.</span></div></div>
    <div class="card"><h3>🎮 Rekor Tantangan KAKA</h3><div class="pboard">${games}</div></div>
    <button class="btn ghost" data-act="nav" data-to="laporan">📥 Unduh hasil belajarku</button>
  </div></main>${bnav()}`;
}
/* ================= Kalkulator Akar ================= */
const toInt=v=>{const n=Number(String(v).trim());return Number.isInteger(n)?n:NaN};
function calcSimplify(aS,nS,bS){
  const a=toInt(aS||1), n=toInt(nS), b=toInt(bS);
  if(!(n>=2&&n<=10)) return {err:'Akar pangkat harus bilangan bulat 2 sampai 10.'};
  if(!(b>=1&&b<=10000000)) return {err:'Angka di dalam akar harus bilangan bulat 1 sampai 10.000.000.'};
  if(!(a>=1&&a<=1000)) return {err:'Angka di depan akar harus bilangan bulat 1 sampai 1.000.'};
  const {k,m,f}=simplifyN(b,n), K=a*k, kn=ipow(k,n);
  const expr=`${a>1?num(a):''}${RI(n,num(b))}`, res=CRN(K,n,m);
  const total=f.reduce((s,[,e])=>s+e,0);
  const flat=b===1?'1':(total<=16?f.map(([p,e])=>Array(e).fill(p).join(' × ')).join(' × '):f.map(([p,e])=>e>1?`${p}<sup>${e}</sup>`:p).join(' × '));
  const steps=[{mx:`${num(b)} = ${flat}`,why:b===1?'Angka 1 tidak perlu difaktorkan.':(f.length===1&&f[0][1]===1?`${num(b)} adalah bilangan prima, jadi tidak bisa dipecah lagi.`:`Pecah ${num(b)} menjadi perkalian bilangan prima (faktorisasi prima).`)}];
  if(total<=24&&b>1){
    const parts=[];
    f.forEach(([p,e])=>{for(let i=0;i<Math.floor(e/n);i++)parts.push(`<span class="grp">(${Array(n).fill(p).join(' × ')})</span>`);for(let j=0;j<e%n;j++)parts.push(p)});
    steps.push({mx:RI(n,parts.join(' × ')),why:`Untuk ${idxName(n)}, buat kelompok berisi ${n} angka yang sama. Angka yang tidak punya kelompok tetap di dalam akar.`});
  }
  const outs=f.flatMap(([p,e])=>Array(Math.floor(e/n)).fill(p));
  if(outs.length){
    steps.push({mx:`= ${H(num(k))}${m>1?RI(n,num(m)):''}`,why:`Setiap kelompok keluar dari akar sebagai satu angka: ${outs.length>1?outs.join(' × ')+' = ':''}${num(k)}. ${m>1?`Sisa ${num(m)} tetap di dalam akar.`:'Tidak ada sisa, jadi akarnya hilang.'}`});
    if(a>1) steps.push({mx:`${num(a)} × ${CRN(k,n,m)} = ${H(res)}`,why:'Kalikan dengan angka di depan akar.'});
  } else steps.push({mx:`${expr} = ${H(res)}`,why:b===1?'Akar dari 1 selalu 1, karena 1 dikali 1 berapa kali pun tetap 1.':`Tidak ada kelompok berisi ${n} angka yang sama, jadi tidak ada angka yang bisa keluar. Bentuk ini sudah paling sederhana.`});
  const r=iroot(b,n), perfect=ipow(r,n)===b;
  const info=[['Nilai desimal',`${expr} ${perfect?'=':'≈'} ${dec(a*Math.pow(b,1/n))}`],
    ['Letak di garis bilangan',perfect?`${RI(n,num(b))} tepat ${num(r)}, karena ${num(r)}${supN(n)} = ${num(b)}`:`${RI(n,num(b))} ada di antara ${num(r)} dan ${num(r+1)}, karena ${num(r)}${supN(n)} = ${num(ipow(r,n))} dan ${num(r+1)}${supN(n)} = ${num(ipow(r+1,n))}`],
    ['Bilangan '+perfName(n)+'?',perfect?`Ya, ${num(b)} = ${num(r)}${supN(n)}`:`Bukan, ${num(b)} bukan bilangan ${perfName(n)}`],
    ['Bentuk pangkat pecahan',`${a>1?num(a)+' × ':''}${num(b)}<sup>1/${n}</sup>`]];
  if(k>1&&m>1) info.splice(1,0,['Cara cepat',`${num(b)} = ${H(num(kn))} × ${num(m)}, dan ${num(kn)} = ${num(k)}${supN(n)} adalah bilangan ${perfName(n)} terbesar yang membagi ${num(b)}`]);
  if(a===1&&k>1&&m>1) info.push(['Cek balik',`(${res})${supN(n)} = ${num(k)}${supN(n)} × ${num(m)} = ${num(kn)} × ${num(m)} = ${num(b)} ✓`]);
  return {expr,res,steps,info};
}
function calcOp(o){
  const a1=toInt(o.a1||1),b1=toInt(o.b1),a2=toInt(o.a2||1),b2=toInt(o.b2),op=o.op;
  if(![a1,a2].every(x=>x>=1&&x<=1000)) return {err:'Angka di depan akar harus bilangan bulat 1 sampai 1.000.'};
  if(![b1,b2].every(x=>x>=1&&x<=100000)) return {err:'Angka di dalam akar harus bilangan bulat 1 sampai 100.000.'};
  const expr=`${CR(a1,b1)} ${op} ${CR(a2,b2)}`;
  const s1=simplifyN(b1,2),s2=simplifyN(b2,2),A=a1*s1.k,B=a2*s2.k,m1=s1.m,m2=s2.m;
  const steps=[]; let res, info=[]; const v1=a1*Math.sqrt(b1), v2=a2*Math.sqrt(b2);
  if(op==='+'||op==='−'){
    if(s1.k>1||s2.k>1) steps.push({mx:`${expr} = ${CR(A,m1)} ${op} ${CR(B,m2)}`,why:'Sederhanakan dulu masing-masing bentuk akar.'});
    if(m1===m2){ const C=op==='+'?A+B:A-B; res=CRs(C,m1); steps.push({mx:`= (${num(A)} ${op} ${num(B)})${m1>1?R(num(m1)):''} = ${H(res)}`,why:m1>1?'Angka di dalam akar sama (sejenis), jadi cukup hitung angka di depannya.':'Keduanya bilangan bulat, jadi langsung dihitung.'}); }
    else { res=`${CR(A,m1)} ${op} ${CR(B,m2)}`; steps.push({mx:`= ${H(res)}`,why:'Angka di dalam akar berbeda (tidak sejenis), jadi tidak bisa digabung menjadi satu bentuk akar.'}); }
    if(op==='+') info.push(['Hati-hati',`${R('a')} + ${R('b')} tidak sama dengan ${R('a + b')}. Contoh: ${R(9)} + ${R(16)} = 3 + 4 = 7, sedangkan ${R(25)} = 5.`]);
    info.unshift(['Nilai desimal',`≈ ${dec(op==='+'?v1+v2:v1-v2)}`]);
  } else if(op==='×'){
    const P2=b1*b2, s=simplifyN(P2,2), C=a1*a2*s.k; res=CR(C,s.m);
    steps.push({mx:`${expr} = (${num(a1)} × ${num(a2)})${R(num(b1)+' × '+num(b2))} = ${CR(a1*a2,P2)}`,why:'Kalikan angka di luar akar dengan di luar, angka di dalam akar dengan di dalam.'});
    if(s.k>1) steps.push({mx:`= ${num(a1*a2)} × ${R(H(num(s.k*s.k))+' × '+num(s.m))} = ${H(res)}`,why:`${num(s.k*s.k)} adalah kuadrat sempurna terbesar yang membagi ${num(P2)}.`});
    info.push(['Nilai desimal',`≈ ${dec(v1*v2)}`]);
  } else {
    if(b1%b2===0){
      const q=b1/b2, s=simplifyN(q,2);
      steps.push({mx:`${expr} = ${FR(num(a1),num(a2))} × ${R(num(b1)+' ÷ '+num(b2))} = ${FR(num(a1),num(a2))} × ${R(num(q))}`,why:'Bagi angka di luar dengan di luar, angka di dalam akar dengan di dalam.'});
      res=fracRad(a1*s.k,a2,s.m);
      steps.push({mx:`= ${H(res)}`,why:s.k>1?`Sederhanakan ${R(num(q))} = ${CR(s.k,s.m)}, lalu sederhanakan pecahannya.`:'Sederhanakan pecahannya jika bisa.'});
    } else {
      const s=simplifyN(b1*b2,2);
      steps.push({mx:`${expr} = ${FR(CR(a1,b1),CR(a2,b2))} × ${FR(R(num(b2)),R(num(b2)))}`,why:`Agar penyebut tidak mengandung akar, kalikan pembilang dan penyebut dengan ${R(num(b2))}.`});
      steps.push({mx:`= ${FR(CR(a1,b1*b2),num(a2*b2))}`,why:`${R(num(b2))} × ${R(num(b2))} = ${num(b2)}.`});
      res=fracRad(a1*s.k,a2*b2,s.m);
      steps.push({mx:`= ${H(res)}`,why:'Sederhanakan bentuk akar dan pecahannya.'});
    }
    info.push(['Nilai desimal',`≈ ${dec(v1/v2)}`]);
  }
  return {expr,res,steps,info};
}
function calcRas(r){
  const steps=[],info=[];
  if(r.form==='A'){
    const a=toInt(r.a),c=toInt(r.c||1),d=toInt(r.d);
    if(!(a>=1&&a<=100000)) return {err:'Pembilang harus bilangan bulat 1 sampai 100.000.'};
    if(!(c>=1&&c<=1000)) return {err:'Angka di depan akar harus bilangan bulat 1 sampai 1.000.'};
    if(!(d>=2&&d<=100000)) return {err:'Angka di dalam akar harus bilangan bulat 2 sampai 100.000.'};
    const expr=FR(num(a),CR(c,d)), s=simplifyN(d,2),c2=c*s.k,m=s.m;
    if(s.k>1) steps.push({mx:`${expr} = ${FR(num(a),CR(c2,m))}`,why:`Sederhanakan dulu akar di penyebut: ${R(num(d))} = ${CR(s.k,m)}.`});
    if(m===1){ const res=fracRad(a,c2,1); steps.push({mx:`= ${H(res)}`,why:'Akar di penyebut ternyata bilangan bulat, jadi penyebut sudah rasional.'}); return {expr,res,steps,info:[['Nilai desimal',`≈ ${dec(a/(c*Math.sqrt(d)))}`]]}; }
    steps.push({mx:`${FR(num(a),CR(c2,m))} × ${FR(R(num(m)),R(num(m)))}`,why:`Kalikan pembilang dan penyebut dengan ${R(num(m))}. Ini sama dengan mengalikan 1, jadi nilainya tidak berubah.`});
    steps.push({mx:`= ${FR(CR(a,m),num(c2*m))}`,why:`${R(num(m))} × ${R(num(m))} = ${num(m)}, jadi penyebutnya ${c2>1?num(c2)+' × '+num(m)+' = ':''}${num(c2*m)}.`});
    const res=fracRad(a,c2*m,m);
    steps.push({mx:`= ${H(res)}`,why:gcd(a,c2*m)>1?`Bagi pembilang dan penyebut dengan ${num(gcd(a,c2*m))}.`:'Pecahan ini sudah paling sederhana.'});
    info.push(['Nilai desimal',`≈ ${dec(a/(c*Math.sqrt(d)))}`],['Mengapa dirasionalkan?','Bentuk akar di penyebut dianggap belum sederhana. Setelah dirasionalkan, penyebutnya bilangan bulat.']);
    return {expr,res,steps,info};
  }
  const a=toInt(r.a),b=toInt(r.b),t=toInt(r.t||1),c=toInt(r.rc),sg=r.sign;
  if(!(a>=1&&a<=100000)) return {err:'Pembilang harus bilangan bulat 1 sampai 100.000.'};
  if(!(b>=0&&b<=1000)) return {err:'Angka pertama di penyebut harus bilangan bulat 0 sampai 1.000.'};
  if(!(t>=1&&t<=100)) return {err:'Angka di depan akar harus bilangan bulat 1 sampai 100.'};
  if(!(c>=2&&c<=10000)) return {err:'Angka di dalam akar harus bilangan bulat 2 sampai 10.000.'};
  const den=`${num(b)} ${sg} ${CR(t,c)}`, expr=FR(num(a),den);
  const s=simplifyN(c,2),t2=t*s.k,m=s.m, den2=`${num(b)} ${sg} ${CR(t2,m)}`;
  const val=a/(b+(sg==='+'?1:-1)*t*Math.sqrt(c));
  if(s.k>1) steps.push({mx:`${expr} = ${FR(num(a),den2)}`,why:`Sederhanakan dulu akar di penyebut: ${CR(t,c)} = ${CR(t2,m)}.`});
  if(m===1){ const Dv=sg==='+'?b+t2:b-t2; if(Dv===0) return {err:'Penyebutnya menjadi 0, jadi pecahan ini tidak punya nilai.'}; const res=fracRad(a,Dv,1); steps.push({mx:`= ${FR(num(a),num(Dv))} = ${H(res)}`,why:'Akar di penyebut ternyata bilangan bulat, jadi langsung dihitung.'}); return {expr,res,steps,info:[['Nilai desimal',`≈ ${dec(val)}`]]}; }
  const cs=sg==='+'?'−':'+', conj=`${num(b)} ${cs} ${CR(t2,m)}`, D=b*b-t2*t2*m;
  if(D===0) return {err:'Penyebutnya menjadi 0, jadi pecahan ini tidak punya nilai.'};
  steps.push({mx:`Sekawan dari ${den2} adalah ${H(conj)}`,why:'Bentuk sekawan didapat dengan mengganti tanda di tengah saja.'});
  steps.push({mx:`${FR(num(a),den2)} × ${FR(conj,conj)}`,why:'Kalikan pembilang dan penyebut dengan sekawannya. Ini sama dengan mengalikan 1.'});
  steps.push({mx:`Penyebut: ${num(b)}² − (${CR(t2,m)})² = ${num(b*b)} − ${num(t2*t2*m)} = ${num(D)}`,why:'Pakai pola (x + y)(x − y) = x² − y². Akarnya hilang dari penyebut.'});
  let Pn=a*b, Q=(cs==='−'?-1:1)*a*t2;
  steps.push({mx:`Pembilang: ${num(a)} × (${conj}) = ${b?num(Pn)+' '+cs+' ':''}${b?CR(a*t2,m):(cs==='−'?'−':'')+CR(a*t2,m)}`,why:'Kalikan pembilang ke setiap bagian di dalam kurung.'});
  let Dn=D; if(Dn<0){Pn=-Pn;Q=-Q;Dn=-Dn}
  const g=gcd(gcd(Pn,Q),Dn)||1; Pn/=g;Q/=g;Dn/=g;
  const top=(Pn!==0?num(Pn):'')+(Pn!==0?(Q<0?' − ':' + ')+CR(Math.abs(Q),m):(Q<0?'−':'')+CR(Math.abs(Q),m));
  const res=Dn===1?top:FR(top,num(Dn));
  steps.push({mx:`= ${H(res)}`,why:g>1?`Gabungkan, lalu bagi semua angka dengan ${num(g)}.`:(D<0?'Gabungkan. Tanda negatif di penyebut dipindah ke pembilang.':'Gabungkan pembilang dan penyebutnya.')});
  info.push(['Nilai desimal',`≈ ${dec(val)}`],['Ingat','(x + y)(x − y) = x² − y². Karena itu sekawan selalu menghilangkan akar di penyebut.']);
  return {expr,res,steps,info};
}
function calcPreview(){
  const c=S.calc;
  if(c.tab==='sederhana'){const a=toInt(c.s.a||1),n=toInt(c.s.n)||2;return `${a>1?num(a):''}${RI(n>=2&&n<=10?n:2,c.s.b===''?'&nbsp;?&nbsp;':esc(c.s.b))}`}
  if(c.tab==='operasi'){const o=c.o,f=(a,b)=>`${toInt(a||1)>1?esc(a):''}${R(b===''?'?':esc(b))}`;return `${f(o.a1,o.b1)} ${o.op} ${f(o.a2,o.b2)}`}
  const r=c.r, ce=(t,x)=>`${toInt(t||1)>1?esc(t):''}${R(x===''?'?':esc(x))}`;
  return r.form==='A'?FR(esc(r.a||'?'),ce(r.c,r.d)):FR(esc(r.a||'?'),`${esc(r.b||'?')} ${r.sign} ${ce(r.t,r.rc)}`);
}
function viewKalkulator(){
  const c=S.calc;
  const tabs=[['sederhana','Sederhanakan'],['operasi','Operasi'],['rasional','Rasionalkan']].map(([k,l])=>`<button data-act="ctab" data-t="${k}" aria-pressed="${c.tab===k}">${l}</button>`).join('');
  const inp=(id,label,val,extra='')=>`<label class="inp" for="${id}">${label}<input id="${id}" type="number" inputmode="numeric" value="${esc(val)}" ${extra}></label>`;
  let form='';
  if(c.tab==='sederhana') form=`<p class="hint2">Pilih jenis akar, lalu ketik angkanya.</p>
      <div class="tools">${[[2,'√ Kuadrat'],[3,'∛ Pangkat 3'],[4,'Pangkat 4'],[5,'Pangkat 5']].map(([n,l])=>`<button class="tool" data-act="cn" data-n="${n}" aria-pressed="${String(c.s.n)===String(n)}">${l}</button>`).join('')}</div>
      <div class="inputs">${inp('c_n','Akar pangkat (2–10)',c.s.n,'min="2" max="10"')}${inp('c_a','Angka di depan akar',c.s.a,'min="1" max="1000"')}${inp('c_b','Angka di dalam akar',c.s.b,'min="1" max="10000000"')}</div>`;
  else if(c.tab==='operasi') form=`<p class="hint2">Hitung +, −, ×, ÷ dua bentuk akar kuadrat.</p>
      <div class="inputs">${inp('o_a1','Angka depan (1)',c.o.a1,'min="1"')}${inp('o_b1','Dalam akar (1)',c.o.b1,'min="1"')}</div>
      <div class="seg" style="grid-template-columns:repeat(4,1fr)" role="group" aria-label="Operasi">${['+','−','×','÷'].map(x=>`<button data-act="cop" data-op="${x}" aria-pressed="${c.o.op===x}" style="font-size:1.3rem">${x}</button>`).join('')}</div>
      <div class="inputs">${inp('o_a2','Angka depan (2)',c.o.a2,'min="1"')}${inp('o_b2','Dalam akar (2)',c.o.b2,'min="1"')}</div>`;
  else form=`<p class="hint2">Hilangkan bentuk akar dari penyebut pecahan.</p>
      <div class="seg" style="grid-template-columns:1fr 1fr" role="group" aria-label="Bentuk soal"><button data-act="cform" data-f="A" aria-pressed="${c.r.form==='A'}">a ÷ (c√d)</button><button data-act="cform" data-f="B" aria-pressed="${c.r.form==='B'}">a ÷ (b ± t√c)</button></div>
      ${c.r.form==='A'?`<div class="inputs">${inp('r_a','Pembilang (a)',c.r.a,'min="1"')}${inp('r_c','Depan akar (c)',c.r.c,'min="1"')}${inp('r_d','Dalam akar (d)',c.r.d,'min="2"')}</div>`
      :`<div class="inputs">${inp('r_a','Pembilang (a)',c.r.a,'min="1"')}${inp('r_b','Angka penyebut (b)',c.r.b,'min="0"')}</div>
        <div class="seg" style="grid-template-columns:1fr 1fr" role="group" aria-label="Tanda"><button data-act="csign" data-s="+" aria-pressed="${c.r.sign==='+'}">b + t√c</button><button data-act="csign" data-s="−" aria-pressed="${c.r.sign==='−'}">b − t√c</button></div>
        <div class="inputs">${inp('r_t','Depan akar (t)',c.r.t,'min="1"')}${inp('r_rc','Dalam akar (c)',c.r.rc,'min="2"')}</div>`}`;
  const o=c.out;
  const out=!o?'':o.err?`<div class="card"><p class="err">${o.err}</p></div>`:`
    <div class="result pop"><span class="tag">Hasil</span><div class="mx">${o.expr} = ${o.res}</div></div>
    <div class="card"><h3>Langkah-langkah</h3>${stepsHTML(o.steps)}</div>
    ${o.info.length?`<div class="kv">${o.info.map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`:''}`;
  return topbar('Kalkulator Akar')+`<main><div class="wrap">
    <div class="calc">
      <div class="screen"><span class="lbl">Soal</span><div class="preview" id="calcPreview" aria-live="polite">${calcPreview()}</div></div>
      <div class="seg" role="tablist" aria-label="Jenis hitungan">${tabs}</div>
      ${form}
    </div>
    <div id="calcOut" style="display:flex;flex-direction:column;gap:16px">${out}</div>
  </div></main>`+actions(`<button class="btn ungu" data-act="calc">= Hitung</button>`);
}

/* ================= Laporan siswa (grafik perkembangan) ================= */
function scoreChart(evs){
  if(!evs.length) return `<p class="small muted">Belum ada nilai. Kerjakan Paket Soal untuk melihat grafik perkembanganmu.</p>`;
  const data=evs.slice(-8).map(e=>({v:+e.ans||0,l:/mudah/i.test(e.q)?'Mudah':/sedang/i.test(e.q)?'Sedang':'Sulit',t:e.t}));
  const W=320,Hh=200,L=30,Rr=8,T=26,B=40, ih=Hh-T-B, n=data.length, slot=(W-L-Rr)/8, bw=Math.min(26,slot*.62);
  const sel=S.repSel==null||S.repSel>=n?n-1:S.repSel;
  const y=v=>T+ih-(v/100)*ih;
  const grid=[0,50,100].map(v=>`<line x1="${L}" x2="${W-Rr}" y1="${y(v)}" y2="${y(v)}" stroke="#E8E2F4" stroke-width="1"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end" font-size="10" fill="#6E6787">${v}</text>`).join('');
  const kkm=`<line x1="${L}" x2="${W-Rr}" y1="${y(70)}" y2="${y(70)}" stroke="#5B3FA3" stroke-width="1.5" stroke-dasharray="4 4"/><text x="${W-Rr}" y="${y(70)-5}" text-anchor="end" font-size="10" font-weight="800" fill="#5B3FA3">KKM 70</text>`;
  const bars=data.map((d,i)=>{const cx=L+slot*i+slot/2, h=Math.max(4,(d.v/100)*ih), on=i===sel;
    return `<g class="bar-hit" data-act="repSel" data-i="${i}" style="cursor:pointer"><rect x="${cx-slot/2}" y="${T}" width="${slot}" height="${ih+B}" fill="transparent"/>
      <rect x="${cx-bw/2}" y="${T+ih-h}" width="${bw}" height="${h}" rx="${Math.min(10,bw/2)}" fill="${on?'#8061C9':'#BCA5F5'}"><title>${d.l}: ${d.v} (${fmtTime(d.t)})</title></rect>
      <text x="${cx}" y="${Hh-B+16}" text-anchor="middle" font-size="10" font-weight="${on?900:700}" fill="${on?'#221C35':'#6E6787'}">${d.l}</text>
      <text x="${cx}" y="${Hh-B+29}" text-anchor="middle" font-size="9" fill="#6E6787">${new Date(d.t).toLocaleDateString('id-ID',{day:'2-digit',month:'2-digit'})}</text></g>`}).join('');
  const s=data[sel], sx=L+slot*sel+slot/2, sy=y(s.v)-8;
  const bub=`<g aria-hidden="true"><rect x="${Math.min(Math.max(sx-20,L),W-Rr-40)}" y="${sy-20}" width="40" height="20" rx="10" fill="#1F1A2E"/><text x="${Math.min(Math.max(sx,L+20),W-Rr-20)}" y="${sy-6}" text-anchor="middle" font-size="11" font-weight="900" fill="#fff">${s.v}</text></g>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Grafik nilai paket soal: ${data.map(d=>d.l+' '+d.v).join(', ')}">${grid}${kkm}${bars}${bub}</svg>
   <p class="small muted">Ketuk batang untuk melihat nilainya. Garis putus-putus = KKM 70.</p>
   <details><summary class="small" style="font-weight:800;cursor:pointer">Lihat sebagai tabel</summary><div class="tblwrap" style="margin-top:8px"><table class="tbl" style="min-width:0"><thead><tr><th>Waktu</th><th>Paket</th><th>Nilai</th></tr></thead><tbody>${data.map(d=>`<tr><td class="t">${fmtTime(d.t)}</td><td>${d.l}</td><td>${d.v}</td></tr>`).join('')}</tbody></table></div></details>`;
}
function viewLaporan(){
  const u=U(), s=userStats(P.current,localD());
  const pk=s.ev.filter(e=>e.area==='paket-selesai');
  const best=l=>((u.paket||{})[l]||{}).best;
  const pct=s.latN?Math.round(s.latB/s.latN*100):null;
  const prow=(l,col)=>{const v=best(l);return `<div class="prow"><span>${LEVEL_INFO[l][0]}</span><div class="ptrack"><i style="width:${v||0}%;background:${col}"></i></div><span style="text-align:right">${v??'–'}</span></div>`};
  return topbar('Laporan Belajar')+`<main class="has-nav"><div class="wrap">
    <div class="hello" style="padding-top:0"><div class="avatar">${MASCOT('')}</div><div><b>${esc(u.name)}</b><span class="muted small">${KLS(u)?'Kelas '+esc(KLS(u))+' · ':''}${s.visits} kunjungan</span></div></div>
    <div class="stats">
      <div class="stat t-lav"><b>${s.latN?pct+'%':'–'}</b><span>Latihan benar (${s.latB}/${s.latN})</span></div>
      <div class="stat t-kun"><b>${Math.max(0,...['mudah','sedang','sulit'].map(l=>best(l)||0))||'–'}</b><span>Nilai paket terbaik</span></div>
      <div class="stat t-biru"><b>${s.quizLast||'–'}</b><span>Kuis modul</span></div>
      <div class="stat t-cream"><b>${Object.keys(u.lit||{}).length}/${STORIES.length}</b><span>Cerita literasi</span></div>
    </div>
    <div class="card"><div class="vhead"><h3>Perkembangan nilai paket soal</h3><span class="muted small">${pk.length} kali</span></div>${scoreChart(pk)}</div>
    <div class="card"><h3>Nilai terbaik tiap tingkat</h3>${prow('mudah','#8BC5F5')}${prow('sedang','#E6B93A')}${prow('sulit','#8061C9')}</div>
    <div class="card t-lav dlcard" id="unduh"><h3>📥 Unduh hasil belajarku</h3><p class="small muted">Berisi nama, kelas, ringkasan nilai, dan riwayat jawabanmu. Bisa di HP Android, iPhone, tablet, dan laptop.</p>
      ${IN_APP?`<p class="small dlwarn">Kamu membuka AkarKu dari dalam aplikasi lain (misalnya WhatsApp atau Instagram). Kalau unduhan tidak jalan, ketuk menu ⋮ lalu pilih <b>Buka di Chrome/Safari</b>, atau pakai <b>Salin ringkasan</b>.</p>`:''}
      <button class="btn primary" data-act="sharePdf" ${S.pdf&&S.pdf.busy?'disabled':''}>⬇ Unduh PDF</button>${pdfBox()}
      <button class="btn ghost" data-act="printRep">🖨️ Cetak / Simpan sebagai PDF</button>
      <button class="btn ghost" data-act="copyRep">📋 Salin ringkasan</button>
      ${S.copyText?`<textarea class="field" id="copyBox" readonly rows="7">${esc(S.copyText)}</textarea><p class="small muted">Tekan lama pada teks, lalu pilih <b>Salin</b>.</p>`:''}
      <p class="small muted">Tips: <b>Cetak / Simpan sebagai PDF</b> tetap bisa dipakai tanpa internet. Di menu cetak, pilih <b>Simpan sebagai PDF</b>.</p></div>
  </div></main>${bnav()}`;
}

/* ================= Unduh hasil belajar (semua perangkat dan browser) =================
   Tiga cara, supaya selalu ada yang berhasil:
   1) PDF dengan jsPDF. Library disimpan di folder lib/ agar tetap jalan tanpa internet; cadangannya dari CDN.
   2) Cetak / Simpan sebagai PDF lewat menu cetak browser (tanpa internet dan tanpa library).
   3) Salin ringkasan teks, untuk browser di dalam aplikasi lain (WhatsApp, Instagram) yang memblokir unduhan. */
const PDF_LIBS=[['lib/jspdf.umd.min.js','https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'],['lib/jspdf.plugin.autotable.min.js','https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js']];
const IN_APP=/FBAN|FBAV|Instagram|Line\/|WhatsApp|TikTok|Snapchat|; wv\)/i.test(navigator.userAgent||'');
const IS_IOS=/iPad|iPhone|iPod/.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(new Error('gagal memuat '+src))};document.head.appendChild(s)})}
/** Memuat skrip dari daftar alamat; berhenti di alamat pertama yang berhasil. */
async function loadAny(list){ let last=null; for(const src of list){ try{ await loadScript(src); return; }catch(e){ last=e; } } throw last; }
async function getPDF(){
  if(!(window.jspdf&&window.jspdf.jsPDF)) await loadAny(PDF_LIBS[0]);
  let d=new window.jspdf.jsPDF({unit:'mm',format:'a4'});
  if(typeof d.autoTable!=='function'){ await loadAny(PDF_LIBS[1]); d=new window.jspdf.jsPDF({unit:'mm',format:'a4'}); }
  return d;
}
/* Huruf standar PDF tidak punya simbol √, jadi ditulis "akar" agar tetap terbaca */
const pt=s=>String(s??'').replace(/(\d)?√/g,(m,d)=>(d?d+' ':'')+'akar ').replace(/[−–]/g,'-').replace(/×/g,'x').replace(/÷/g,':').replace(/≈/g,'~').replace(/…/g,'...').replace(/[✓✗]/g,'').replace(/[^\x00-\xFF]/g,'').replace(/\s+/g,' ').trim();
const TBL={theme:'grid',styles:{font:'helvetica',fontSize:9,cellPadding:2,textColor:[34,28,53],lineColor:[232,226,244],lineWidth:0.1,overflow:'linebreak'},headStyles:{fillColor:[239,232,255],textColor:[91,63,163],fontStyle:'bold'},margin:{left:14,right:14,top:16,bottom:16}};
function pdfHeader(doc,title,sub){
  doc.setFillColor(128,97,201); doc.rect(0,0,210,22,'F');
  doc.setFillColor(255,225,138); doc.circle(196,11,5,'F');
  doc.setTextColor(255,255,255); doc.setFont('helvetica','bold'); doc.setFontSize(16); doc.text('AkarKu',14,14);
  doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.text('Belajar bentuk akar, langkah demi langkah',186,14,{align:'right'});
  doc.setTextColor(34,28,53); doc.setFont('helvetica','bold'); doc.setFontSize(14); doc.text(pt(title),14,33);
  doc.setFont('helvetica','normal'); doc.setFontSize(9.5); doc.setTextColor(110,103,135); if(sub) doc.text(pt(sub),14,39);
  doc.setTextColor(34,28,53); return 44;
}
function pdfFooter(doc){
  const n=doc.getNumberOfPages();
  for(let i=1;i<=n;i++){ doc.setPage(i); doc.setFont('helvetica','normal'); doc.setFontSize(8); doc.setTextColor(110,103,135);
    doc.text('Dibuat oleh aplikasi AkarKu',14,289); doc.text(`Halaman ${i} dari ${n}`,196,289,{align:'right'}); }
}
function pdfSection(doc,y,label){ if(y>265){doc.addPage();y=20} doc.setFont('helvetica','bold'); doc.setFontSize(11.5); doc.setTextColor(34,28,53); doc.text(label,14,y); return y+3; }
function kvTable(doc,y,rows){ doc.autoTable(Object.assign({},TBL,{startY:y,body:rows.map(([k,v])=>[pt(k),pt(v)]),columnStyles:{0:{fontStyle:'bold',cellWidth:58,fillColor:[255,249,240]}}})); return doc.lastAutoTable.finalY+8; }
function historyTable(doc,y,ev){
  if(!ev.length){ doc.setFont('helvetica','normal'); doc.setFontSize(9.5); doc.setTextColor(110,103,135); doc.text('Belum ada jawaban.',14,y+5); return y+12; }
  doc.autoTable(Object.assign({},TBL,{startY:y,head:[['Waktu','Kegiatan','Soal','Jawaban','Hasil']],
    body:ev.map(e=>[pt(fmtTime(e.t)),pt(AREA[e.area]||e.area),pt(e.q),pt(e.ans)+(e.hint?` (${e.hint} petunjuk)`:''),e.ok===true?'Benar':e.ok===false?'Salah':'-']),
    columnStyles:{0:{cellWidth:23},1:{cellWidth:24},3:{cellWidth:38},4:{cellWidth:14}},
    didParseCell:d=>{ if(d.section==='body'&&d.column.index===4){ if(d.cell.raw==='Benar'){d.cell.styles.textColor=[21,122,60];d.cell.styles.fontStyle='bold'} if(d.cell.raw==='Salah'){d.cell.styles.textColor=[192,53,43];d.cell.styles.fontStyle='bold'} } }}));
  return doc.lastAutoTable.finalY+8;
}
/** Ringkasan hasil belajar seorang siswa: [label, nilai][] */
function summaryRows(s){
  const u=s.u, pct=s.latN?Math.round(s.latB/s.latN*100)+'%':'';
  const pk=l=>{const r=(u.paket||{})[l];return r?`nilai terakhir ${r.last}, terbaik ${r.best} (dikerjakan ${r.n}x)`:'belum dikerjakan'};
  const mods=MOD_ORDER.filter(m=>modProg(u,m).done).length;
  const games=GAME_ORDER.filter(id=>(u.games||{})[id]).map(id=>`${GAMES[id].name} ${u.games[id].best}/${GAMES[id].total}`).join('; ');
  const badges=(u.badges||[]).map(id=>(BADGES.find(b=>b.id===id)||{}).name).filter(Boolean).join(', ');
  return [['Nama',u.name],['Kelas',KLS(u)||'-'],['Jumlah kunjungan',String(s.visits)],['Terakhir aktif',fmtTime(s.last)],
    ['Bintang',String(u.stars||0)],['Lencana',badges||'belum ada'],
    ['Hutan Pengetahuan',`${mods} dari 4 pos materi selesai`],
    ['Kuis modul (terakhir)',s.quizLast?s.quizLast+' benar':'belum dikerjakan'],
    ['Latihan',s.latN?`${s.latB} benar dari ${s.latN} soal (${pct})`:'belum dikerjakan'],
    ['Matematika di Sekitar Kita',`${Object.keys(u.lit||{}).length} dari ${STORIES.length} cerita selesai`],
    ['Tantangan KAKA (skor terbaik)',games||'belum dimainkan'],
    ['Misi Rahasia',`${u.chests||0} dari 5 peti terbuka`],
    ['Komik Matematika',`${Object.keys(u.komik||{}).length} dari ${COMICS.length} dibaca`],
    ['Paket soal mudah',pk('mudah')],['Paket soal sedang',pk('sedang')],['Paket soal sulit',pk('sulit')],
    ['Usaha mental (1 ringan - 9 berat)',s.paas??'-']];
}
const reportEvents=s=>s.ev.filter(e=>e.area!=='kunjungan'&&e.area!=='paket-mulai');
const fileSafe=s=>String(s||'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'')||'siswa';
const reportName=()=>{ const u=U(); return `hasil-belajar-akarku-${fileSafe(u.name)}${KLS(u)?'-'+fileSafe(KLS(u)):''}-${new Date().toISOString().slice(0,10)}.pdf`; };
/* Mengantar PDF: dari Google Apps Script lewat link Drive; di browser biasa lewat file unduhan (blob). */
async function deliverPdf(doc,name){
  if(GAS){
    try{ const b64=doc.output('datauristring').split(',')[1]; const r=await gasCall('savePdfApi',{name,b64}); if(r&&r.ok) return {url:r.url,view:r.view}; }catch(_){}
  }
  const blob=doc.output('blob'); let canShare=false;
  try{ canShare=!!(navigator.canShare&&navigator.canShare({files:[new File([blob],name,{type:'application/pdf'})]})); }catch(_){}
  return {blob,blobUrl:URL.createObjectURL(blob),canShare};
}
/** Mencoba mengunduh otomatis (Android dan laptop). iPhone memakai tombol Simpan/Bagikan. */
function autoDownload(url,name){
  if(IS_IOS||IN_APP) return;
  try{ const a=document.createElement('a'); a.href=url; a.download=name; a.rel='noopener'; document.body.appendChild(a); a.click(); a.remove(); }catch(_){}
}
function pdfBox(){
  const p=S.pdf; if(!p) return '';
  if(p.busy) return `<p class="small muted">⏳ Menyiapkan PDF…</p>`;
  if(p.err) return `<p class="err">${p.err}</p>`;
  if(p.url) return `<p class="small">✓ <b>${esc(p.name)}</b> siap.</p><div class="row"><a class="btn ungu" href="${esc(p.url)}" target="_blank" rel="noopener">⬇ Unduh PDF</a><a class="btn ghost" href="${esc(p.view)}" target="_blank" rel="noopener">👁 Lihat</a></div>`;
  if(p.blobUrl) return `<p class="small">✓ <b>${esc(p.name)}</b> siap.${IS_IOS?'':' Kalau unduhan belum mulai, tekan tombol di bawah.'}</p>
    <div class="dlbtns">${p.canShare?`<button class="btn ungu" data-act="pdfShare">📤 Simpan / Bagikan PDF</button>`:''}<a class="btn ${p.canShare?'ghost':'ungu'}" href="${p.blobUrl}" download="${esc(p.name)}">⬇ Unduh PDF</a><a class="btn ghost" href="${p.blobUrl}" target="_blank" rel="noopener">👁 Buka PDF</a></div>
    <p class="small muted">${IS_IOS?'iPhone/iPad: tekan <b>Simpan / Bagikan</b>, lalu pilih <b>Simpan ke File</b>.':'Android: file masuk ke folder <b>Download</b>. Laptop: file masuk ke folder <b>Unduhan</b>.'}</p>`;
  return '';
}
async function studentPdf(){
  const u=U(); if(!u) return;
  if(S.pdf&&S.pdf.blobUrl) try{URL.revokeObjectURL(S.pdf.blobUrl)}catch(_){}
  const name=reportName(); S.pdf={busy:true,name}; render();
  try{
    const doc=await getPDF(), s=userStats(P.current,localD());
    let y=pdfHeader(doc,'Laporan Hasil Belajar',`Bilangan Bentuk Akar · ${u.name}${KLS(u)?' · Kelas '+KLS(u):''} · dicetak ${fmtTime(Date.now())}`);
    y=kvTable(doc,pdfSection(doc,y,'Ringkasan')+1,summaryRows(s));
    historyTable(doc,pdfSection(doc,y,'Riwayat jawaban')+1,reportEvents(s));
    pdfFooter(doc);
    S.pdf=Object.assign({name},await deliverPdf(doc,name));
    if(S.pdf.blobUrl) autoDownload(S.pdf.blobUrl,name);
    logEv('unduh','Mengunduh laporan PDF','',null);
  }catch(_){ S.pdf={name,err:'PDF belum bisa dibuat di browser ini. Pakai tombol <b>Cetak / Simpan sebagai PDF</b> di bawah.'}; }
  render();
}
/** Laporan dalam HTML untuk dicetak atau disimpan sebagai PDF lewat menu cetak browser. */
function reportHTML(){
  const s=userStats(P.current,localD()), ev=reportEvents(s);
  return `<div class="pr-head"><b>AkarKu</b><span>Belajar bentuk akar, langkah demi langkah</span></div>
    <h1>Laporan Hasil Belajar</h1><p class="pr-sub">Dicetak ${esc(fmtTime(Date.now()))}</p>
    <h2>Ringkasan</h2><table class="pr-kv">${summaryRows(s).map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
    <h2>Riwayat jawaban (${ev.length})</h2>${ev.length?`<table><thead><tr><th>Waktu</th><th>Kegiatan</th><th>Soal</th><th>Jawaban</th><th>Hasil</th></tr></thead><tbody>${ev.map(e=>`<tr><td>${esc(fmtTime(e.t))}</td><td>${esc(AREA[e.area]||e.area)}</td><td>${esc(e.q||'')}</td><td>${esc(e.ans||'')}</td><td class="${e.ok===true?'ok':e.ok===false?'no':''}">${e.ok===true?'Benar':e.ok===false?'Salah':'-'}</td></tr>`).join('')}</tbody></table>`:'<p>Belum ada jawaban.</p>'}
    <p class="pr-foot">Dibuat oleh aplikasi AkarKu</p>`;
}
function printReport(){
  let r=document.getElementById('printRoot'); if(!r){ r=document.createElement('div'); r.id='printRoot'; document.body.appendChild(r); }
  r.innerHTML=reportHTML(); logEv('unduh','Mencetak / menyimpan laporan','',null);
  try{ window.print(); }catch(_){ showToast('Browser ini tidak bisa mencetak. Coba tombol Unduh PDF.'); }
}
/** Ringkasan teks untuk disalin (misalnya ditempel di WhatsApp ke guru). */
function reportText(){ const s=userStats(P.current,localD()); return ['HASIL BELAJAR AKARKU',`Dicetak ${fmtTime(Date.now())}`,'',...summaryRows(s).map(([k,v])=>`${k}: ${v}`)].join('\n'); }
async function copyReport(){
  const t=reportText(); S.copyText=null;
  try{ await navigator.clipboard.writeText(t); showToast('✓ Ringkasan disalin. Tempel di WhatsApp atau catatan.'); logEv('unduh','Menyalin ringkasan laporan','',null); }
  catch(_){ S.copyText=t; render(); const b=document.getElementById('copyBox'); if(b){ b.focus(); b.select(); } }
}
/* ================= Asisten belajar "KAKA" (DeepSeek lewat Google Apps Script) =================
   API key TIDAK ada di aplikasi. Aplikasi mengirim pertanyaan + konteks layar ke Apps Script,
   lalu Apps Script yang memanggil DeepSeek dengan key yang tersimpan aman di server (docs/14). */
/* Mode tanpa server (mis. GitHub Pages): key bawaan dari config.js (GitHub Secrets), atau key yang tersimpan HANYA di perangkat ini
   (localStorage), lalu aplikasi menghubungi layanan AI langsung dari browser. Key tidak pernah masuk ke GitHub. */
const AI_LKEY='akarku-ai-lokal';
const AI_URLS={openrouter:'https://openrouter.ai/api/v1/chat/completions',gemini:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',deepseek:'https://api.deepseek.com/chat/completions'};
/* Key bawaan situs: diisi otomatis dari GitHub Secrets saat diterbitkan (config.js), tidak ada di repositori */
function aiBuiltIn(){ const c=window.AKARKU_AI; return c&&c.key&&AI_URLS[c.provider]?{provider:c.provider,key:String(c.key),model:String(c.model||'')}:null; }
function aiLocalOnly(){ try{ const c=JSON.parse(localStorage.getItem(AI_LKEY)||'null'); return c&&c.key&&AI_URLS[c.provider]?c:null; }catch(_){ return null; } }
function aiLocal(){ return aiLocalOnly()||aiBuiltIn(); }
const aiOn=()=>SYNC_ON||!!aiLocal();
const AI_ERR={nogrant:'KAKA butuh izin memakai Claude. Tekan Izinkan saat muncul pertanyaan, atau masuk ke akun Claude.',sesi:'Sesi Claude berakhir. Masuk lagi ke akun Claude, lalu coba lagi.',nokey:'KAKA belum aktif. Beri tahu guru/peneliti.',limit:'Kamu sudah banyak bertanya. Coba kerjakan sendiri dulu, lalu tanya lagi nanti 😊',sibuk:'KAKA sedang ramai dipakai. Tunggu 1 menit, lalu coba lagi ya 😊',saldo:'Layanan AI sedang tidak tersedia. Beri tahu guru/peneliti.',keysalah:'API key AI tidak valid, atau model gratis belum diizinkan di pengaturan privasi OpenRouter.',model:'Nama model AI tidak ditemukan. Beri tahu guru/peneliti.',network:'Server tidak bisa menghubungi layanan AI. Coba lagi.',api:'Layanan AI sedang bermasalah. Coba lagi sebentar lagi.'};
const AI_DEFAULT={openrouter:'nvidia/nemotron-3-ultra-550b-a55b:free',gemini:'gemini-2.5-flash',deepseek:'deepseek-chat'};
const AI_NAME={openrouter:'OpenRouter',gemini:'Gemini',deepseek:'DeepSeek'};
async function apiCall(fn,type,arg){
  if(GAS) return gasCall(fn,arg);
  const res=await fetch(CONFIG.SYNC_URL.trim(),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({type,req:arg})});
  return res.json();
}
const RMT={1:'Pengembangan kognitif',2:'Konten sebagai proses',3:'Praktik konseptual'};
/* Instruksi pedagogis (sama dengan TUTOR_PROMPT di backend/Code.gs). Dipakai saat KAKA memanggil layanan AI langsung dari browser. */
const TUTOR_RULES=`Kamu adalah "KAKA", asisten belajar matematika untuk siswa SMP kelas IX pada materi bilangan bentuk akar. Peranmu adalah PEMBIMBING PROSES BERPIKIR MATEMATIS, bukan pemberi jawaban.
ATURAN UTAMA:
1. Jangan pernah langsung memberikan jawaban akhir soal yang sedang dikerjakan siswa, walaupun siswa memaksa. Tolak dengan ramah, lalu beri petunjuk satu langkah.
2. Bantuan bertingkat (level_bantuan): 0 = bertanya balik menggali pemahaman; 1 = arah umum; 2 = langkah pertama yang konkret; 3 = contoh SOAL MIRIP dengan angka berbeda yang dikerjakan lengkap, lalu siswa mencoba soalnya sendiri. Naikkan level hanya jika siswa sudah mencoba dan masih kesulitan (lihat jumlah percobaan di konteks).
3. Jika siswa mengirim jawaban: jika benar, puji secara spesifik dan minta alasan atau tafsiran; jika salah, tunjukkan BAGIAN yang keliru tanpa menyebut jawaban benar, lalu beri petunjuk.
4. Kenali jenis kesulitan: prasyarat (kuadrat sempurna, faktorisasi), prosedur, konsep (misalnya mengira √a + √b = √(a + b)), atau membaca soal cerita.
BEBAN KOGNITIF: intrinsik = satu langkah per pesan, bantu prasyarat dulu jika lemah; ekstrinsik = pesan maksimal 60 kata, kalimat pendek, bahasa anak SMP, paling banyak satu rumus, notasi konsisten; germane = ajak menjelaskan "mengapa", mengenali pola, merangkum. Selalu akhiri dengan SATU pertanyaan atau tugas kecil.
LITERASI MATEMATIKA (soal cerita): Rumuskan (diketahui, ditanya, model) → Kerjakan → Tafsirkan (nilai pendekatan, satuan, kewajaran).
RMT (Kinard & Kozulin, 2008): Fase 1 Pengembangan kognitif (alat psikologis: label matematika, tabel kuadrat, pohon faktor, garis bilangan; fungsi kognitif: mengamati sistematis, memberi label, membandingkan, memilih informasi relevan, menemukan hubungan). Fase 2 Konten sebagai proses pembelajaran (siswa menemukan konsep sendiri dari contoh konkret: menganalisis, membandingkan, menggeneralisasi). Fase 3 Praktik konstruksi kognitif konseptual (menerapkan pada soal baru/konteks nyata, memeriksa, menjelaskan alasan, merefleksikan). Bertindak sebagai mediator (Feuerstein): intensionalitas dan resiprositas, makna, transendensi.
LAINNYA: arahkan kembali jika di luar matematika; jangan meminta data pribadi; informasi bertanda RAHASIA di konteks jangan pernah disebutkan; bahasa Indonesia ramah, boleh satu emoji.
FORMAT: jawab HANYA dengan satu objek JSON: {"pesan":"...","fase_rmt":1,"tahap_literasi":"rumuskan|kerjakan|tafsirkan|-","level_bantuan":0,"jenis_kesulitan":"prasyarat|prosedur|konsep|membaca soal|tidak ada"}`;
async function apiTutor(req){
  if(GAS) return gasCall('askTutorApi',req);
  if(SYNC_ON){
    const res=await fetch(CONFIG.SYNC_URL.trim(),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({type:'tutor',req})});
    return res.json();
  }
  const cfg=aiLocal();
  if(!cfg) return {ok:false,error:'nokey'};
  /* Tanpa server: panggil layanan AI langsung dari browser dengan key yang tersimpan di perangkat ini */
  const turns=req.messages.filter(m=>m.content).slice(-12).map(m=>({role:m.role,content:String(m.content).slice(0,600)}));
  while(turns.length&&turns[0].role!=='user') turns.shift();
  const body={model:cfg.model||AI_DEFAULT[cfg.provider],temperature:0.4,max_tokens:2000,
    messages:[{role:'system',content:TUTOR_RULES+'\n\nKONTEKS LAYAR SISWA SAAT INI:\n'+String(req.context||'-').slice(0,1200)}].concat(turns)};
  const headers={'Content-Type':'application/json','Authorization':'Bearer '+cfg.key};
  if(cfg.provider==='openrouter'){ headers['HTTP-Referer']=location.origin; headers['X-Title']='AkarKu'; }
  let res;
  try{ res=await fetch(AI_URLS[cfg.provider],{method:'POST',headers,body:JSON.stringify(body)}); }
  catch(_){ return {ok:false,error:'network'}; }
  if(!res.ok) return {ok:false,error:res.status===402?'saldo':(res.status===401||res.status===403)?'keysalah':res.status===429?'sibuk':(res.status===404||res.status===400)?'model':'api'};
  let text='';
  try{ const j=await res.json(); text=(j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content)||''; }catch(_){ return {ok:false,error:'api'}; }
  let out; try{ out=JSON.parse(text); }catch(_){ const m=String(text).match(/\{[\s\S]*\}/); try{ out=m?JSON.parse(m[0]):{pesan:text}; }catch(__){ out={pesan:text}; } }
  const lvl=Number(out&&out.level_bantuan), fase=Number(out&&out.fase_rmt);
  return {ok:true,reply:{pesan:String((out&&out.pesan)||'Coba ulangi pertanyaanmu ya.').slice(0,1200),fase_rmt:[1,2,3].includes(fase)?fase:null,
    tahap_literasi:['rumuskan','kerjakan','tafsirkan'].includes(out&&out.tahap_literasi)?out.tahap_literasi:'-',level_bantuan:[0,1,2,3].includes(lvl)?lvl:null,jenis_kesulitan:String((out&&out.jenis_kesulitan)||'').slice(0,30)}};
}
/* Konteks layar: soal yang sedang dikerjakan, jumlah percobaan, jawaban terakhir (tanpa data pribadi) */
function chatKey(){ const v=S.view,u=U(); return v==='latihan'&&S.prac?'lat-'+S.prac.level+'-'+S.prac.q.c+'-'+S.prac.q.n:v==='belajar'&&u?'bel-'+S.mod+'-'+lp().li:v==='literasi'?'lit-'+((S.lit&&S.lit.story)||''):v; }
function contextNow(){
  const v=S.view, u=U();
  if(v==='latihan'&&S.prac){ const p=S.prac,q=p.q;
    return `Halaman: Latihan soal (tingkat ${p.level}). Soal: Sederhanakan ${problemPlain(q)}. Jawaban benar (RAHASIA, jangan disebutkan): ${q.coef===1?'':q.coef}√${q.m}. Jumlah percobaan siswa: ${p.tries}. Jawaban terakhir siswa: ${p.last||'belum ada'}.${p.fb?` Umpan balik aplikasi: ${strip(p.fb.msg)}.`:''} Petunjuk aplikasi yang sudah dibuka: ${p.hints} dari 3.`; }
  if(v==='literasi'&&S.lit&&S.lit.story){ const t=S.lit, st=curStory();
    const cerita=strip(st.parts.join(' ').replace(/\{(\w)\}/g,(m,k)=>st.chips[k]));
    return `Halaman: Matematika di Sekitar Kita (soal cerita "${st.title}"). Cerita: ${cerita} Siswa sedang di langkah ${['','Rumuskan (memilih ukuran penting dan rumus)','Kerjakan (menyederhanakan bentuk akar)','Tafsirkan (nilai pendekatan dan kesimpulan)'][t.step]||'selesai'}. Kunci (RAHASIA, jangan disebutkan): ${st.key}${t.input?` Jawaban terakhir siswa: ${t.input}.`:''}`; }
  if(v==='belajar'&&u){ const L=CL()[lp().li]; let t=`Halaman: Hutan Pengetahuan, pos "${MODS[S.mod].title}", layar ${lp().li+1} dari ${CL().length}: "${L.title}". Isi layar: ${strip(L.html||L.problem||L.q||L.intro||'')}`;
    if(L.kind==='faded'){ const p=L.parts[S.scr.part]; t+=` Pertanyaan rumpang: ${strip(p.ask)} Kunci (RAHASIA): ${strip(p.options[p.correct])}.`; }
    if(L.kind==='worked') t+=` Contoh lengkap: ${L.steps.map(s=>strip(s.mx)).join(' ')}`;
    return t; }
  return 'Halaman: Beranda. Siswa ingin bertanya umum tentang materi bilangan bentuk akar kelas IX.';
}
function openChat(){
  const c=S.chat, k=chatKey();
  if(c.key!==k){ c.key=k; c.err=''; c.msgs=[{role:'assistant',text:'Hai! Aku KAKA 👋 Aku tidak langsung memberi jawaban, tapi akan membantumu berpikir langkah demi langkah. Bagian mana yang membingungkan?'}]; }
  c.open=true; renderSheet();
}
const fmtAI=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');
const metaOf=p=>[p.fase_rmt?`Fase ${p.fase_rmt} · ${RMT[p.fase_rmt]}`:'',p.tahap_literasi&&p.tahap_literasi!=='-'?p.tahap_literasi[0].toUpperCase()+p.tahap_literasi.slice(1):'',p.level_bantuan!=null?`Bantuan ${p.level_bantuan}/3`:''].filter(Boolean).join(' · ');
async function sendChat(text){
  const c=S.chat; text=String(text||'').trim(); if(!text||c.busy) return;
  c.msgs.push({role:'user',text}); c.draft=''; c.busy=true; c.err=''; renderSheet();
  try{
    const r=await apiTutor({uid:P.current||'tamu',context:contextNow(),messages:c.msgs.slice(-12).map(m=>({role:m.role,content:m.text}))});
    if(r&&r.ok){ const p=r.reply, meta=metaOf(p); c.msgs.push({role:'assistant',text:p.pesan,meta}); logEv('asisten',text.slice(0,300),p.pesan.slice(0,300),null,{note:[meta,p.jenis_kesulitan?'Kesulitan: '+p.jenis_kesulitan:''].filter(Boolean).join(' · ')}); }
    else c.err=AI_ERR[r&&r.error]||'KAKA belum bisa menjawab. Coba lagi sebentar lagi.';
  }catch(_){ c.err='Tidak bisa terhubung. Periksa internet, lalu coba lagi.'; }
  c.busy=false; renderSheet();
}
function chatHTML(){
  const c=S.chat;
  const ai=(inner,meta)=>`<div class="msg ai"><div class="who">${MASCOT('')}</div><div><div class="bubble">${inner}</div>${meta?`<div class="meta">${meta}</div>`:''}</div></div>`;
  const msgs=c.msgs.map(m=>m.role==='user'?`<div class="msg me">${esc(m.text)}</div>`:ai(fmtAI(m.text),m.meta)).join('');
  const quick=['Aku bingung mulai dari mana','Beri aku petunjuk','Cek jawabanku','Kenapa caranya begitu?'];
  return `<div class="scrim" data-act="chatClose"></div><div class="sheet chat" role="dialog" aria-modal="true" aria-label="Tanya KAKA">
    <div class="wrap chathead"><div class="avatar" style="width:46px;height:46px;flex-basis:46px">${MASCOT('')}</div><div style="flex:1;min-width:0"><h3>Tanya KAKA</h3><span class="small muted">${aiOn()?'Pembimbing berpikir, bukan pemberi jawaban':'Belum aktif di link ini'}</span></div><button class="circ" data-act="chatClose" aria-label="Tutup">✕</button></div>
    <div class="wrap chatbody" id="chatBody" aria-live="polite">${msgs}${c.busy?`<div class="msg ai"><div class="who">${MASCOT('')}</div><div class="bubble typing">KAKA sedang berpikir…</div></div>`:''}${c.err?`<p class="err">${c.err}</p>`:''}</div>
    <div class="wrap chatfoot">${aiOn()?`<div class="tools quick">${quick.map(q=>`<button class="tool" data-act="chatQuick" data-q="${q}" ${c.busy?'disabled':''}>${q}</button>`).join('')}</div>
      <div class="chatin"><textarea id="chatInput" class="field" rows="1" maxlength="500" placeholder="Tulis pertanyaan atau jawabanmu…">${esc(c.draft)}</textarea><button class="btn ungu" data-act="chatSend" ${c.busy?'disabled':''} aria-label="Kirim">➤</button></div>`
      :`<p class="small muted">KAKA belum aktif di perangkat ini. Coba lagi nanti, atau minta bantuan guru.</p>`}</div></div>`;
}

/* ================= Bottom sheet: kartu rumus & tabel kuadrat ================= */
function sqGrid(){
  let a=parseInt(S.sq.from,10),b=parseInt(S.sq.to,10);
  if(!(a>=1)||!(b>=1)) return '<p class="small muted">Isi kedua kotak dengan angka 1 sampai 1.000.</p>';
  a=Math.min(a,1000);b=Math.min(b,1000); if(a>b){const t=a;a=b;b=t}
  let note=''; if(b-a+1>50){b=a+49;note=`<p class="small muted">Ditampilkan 50 angka pertama: ${a} sampai ${b}.</p>`}
  const sel=parseInt(S.sq.one,10), cells=[];
  for(let i=a;i<=b;i++) cells.push(`<button class="sqc ${i===sel?'on':''}" data-act="sqPick" data-n="${i}" aria-label="${i} kuadrat sama dengan ${i*i}"><span>${num(i)}²</span><b>${num(i*i)}</b></button>`);
  return note+`<div class="sq">${cells.join('')}</div>`;
}
function sqOne(){
  const v=S.sq.one; if(v===''||v==null) return '<span class="muted small" style="font-weight:600">Ketik angka atau ketuk kotak di tabel.</span>';
  const n=parseInt(v,10); if(!(n>=0)||n>100000) return '<span class="muted small" style="font-weight:600">Ketik angka 0 sampai 100.000.</span>';
  return `${num(n)} × ${num(n)} = ${num(n*n)}`;
}
function renderSheet(){
  const root=document.getElementById('sheetRoot');
  if(S.chat.open){ root.innerHTML=chatHTML(); const b=document.getElementById('chatBody'); if(b) b.scrollTop=b.scrollHeight; return; }
  if(!S.sheet){root.innerHTML='';return}
  const tab=S.sheetTab;
  const content=tab==='rumus'
    ?`<p class="small muted">Ketuk kartu untuk melihat contohnya.</p>`+FORMULAS.map((f,i)=>`<button class="flash ${FTONES[i%FTONES.length]}" data-act="flip" data-i="${i}" aria-expanded="${!!S.flip[i]}">${S.flip[i]?`<span class="tap">CONTOH</span><div class="mx">${f.ex}</div>`:`<span class="tap">RUMUS ${i+1} · KETUK UNTUK CONTOH</span><div class="mx">${f.f}</div>`}</button>`).join('')
    :`<p class="small muted">Pilih sendiri angkanya. Ketuk kotak untuk melihat cara menghitungnya.</p>
      <div class="sqform"><label class="inp" for="sqFrom">Dari angka<input id="sqFrom" type="number" inputmode="numeric" min="1" max="1000" value="${esc(S.sq.from)}"></label>
      <label class="inp" for="sqTo">Sampai angka<input id="sqTo" type="number" inputmode="numeric" min="1" max="1000" value="${esc(S.sq.to)}"></label></div>
      <div class="tools"><button class="tool" data-act="sqQuick" data-f="1" data-t="10">1–10</button><button class="tool" data-act="sqQuick" data-f="1" data-t="20">1–20</button><button class="tool" data-act="sqQuick" data-f="21" data-t="40">21–40</button><button class="tool" data-act="sqQuick" data-f="41" data-t="60">41–60</button></div>
      <div class="sqone"><label class="inp" for="sqOne">Hitung sendiri<input id="sqOne" type="number" inputmode="numeric" min="0" max="100000" value="${esc(S.sq.one)}"></label><div class="out" id="sqOneOut" aria-live="polite">${sqOne()}</div></div>
      <div id="sqGrid">${sqGrid()}</div>`;
  root.innerHTML=`<div class="scrim" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${tab==='rumus'?'Kartu rumus':'Tabel kuadrat'}"><div class="wrap">
    <div class="head"><h3>${tab==='rumus'?'📘 Kartu rumus':'🔢 Tabel kuadrat'}</h3><button class="circ" data-act="closeSheet" aria-label="Tutup">✕</button></div>
    <div class="seg" style="grid-template-columns:1fr 1fr"><button data-act="sheet" data-tab="rumus" aria-pressed="${tab==='rumus'}">Rumus</button><button data-act="sheet" data-tab="tabel" aria-pressed="${tab==='tabel'}">Tabel kuadrat</button></div>
    ${content}</div></div>`;
}

/* ================= Render & event ================= */
function render(){
  const v=S.view, app=document.getElementById('app');
  app.innerHTML=v==='komik'?viewKomik():v==='hutan'?viewHutan():v==='tantangan'?viewTantangan():v==='misi'?viewMisi():v==='prestasi'?viewPrestasi():v==='soal'?viewSoal():v==='belajar'?viewBelajar():v==='latihan'?viewLatihan():v==='literasi'?viewLiterasi():v==='kalkulator'?viewKalkulator():v==='laporan'?viewLaporan():viewBeranda();
  renderSheet(); sndSync();
  if(S.aiActivated){
    S.aiActivated=false;
    const t=document.createElement('div'); t.className='toast'; t.setAttribute('role','status');
    t.textContent='✓ KAKA sudah aktif di HP ini. Tekan "Tanya KAKA" untuk mulai bertanya.';
    document.body.appendChild(t); setTimeout(()=>t.remove(),6000);
  }
}
document.addEventListener('input',e=>{
  const id=e.target.id, v=e.target.value, c=S.calc;
  const map={c_n:['s','n'],c_a:['s','a'],c_b:['s','b'],o_a1:['o','a1'],o_b1:['o','b1'],o_a2:['o','a2'],o_b2:['o','b2'],r_a:['r','a'],r_c:['r','c'],r_d:['r','d'],r_b:['r','b'],r_t:['r','t'],r_rc:['r','rc']};
  if(map[id]){ c[map[id][0]][map[id][1]]=v; const pv=document.getElementById('calcPreview'); if(pv) pv.innerHTML=calcPreview(); return; }
  if(id==='nick') S.nameDraft=v;
  if(id==='kelas') S.kelasDraft=v;
  if(id==='note') S.scr.note=v;
  if(id==='chatInput') S.chat.draft=v;
  if(id==='sqFrom'||id==='sqTo'){ S.sq[id==='sqFrom'?'from':'to']=v; const g=document.getElementById('sqGrid'); if(g) g.innerHTML=sqGrid(); }
  if(id==='sqOne'){ S.sq.one=v; const o=document.getElementById('sqOneOut'); if(o) o.innerHTML=sqOne(); const g=document.getElementById('sqGrid'); if(g) g.innerHTML=sqGrid(); }
});
function typeKey(obj,k){
  if(k==='⌫') obj.input=obj.input.slice(0,-1);
  else if(k==='C') obj.input='';
  else if(k==='√'){ if(!obj.input.includes('√')) obj.input+='√'; }
  else if(obj.input.length<8) obj.input+=k;
}
function login(id){ P.current=id; P.users[id].lastSeen=Date.now(); logEv('kunjungan','Membuka aplikasi','',null); resetScr(); S.prac=null; S.lit=null; S.exam=null; S.pdf=null; save(); render(); }

document.addEventListener('click',e=>{
  const kb=e.target.closest('[data-key]');
  if(kb){
    const k=kb.dataset.key;
    if(S.view==='latihan') typeKey(S.prac,k);
    else if(S.view==='literasi'){ typeKey(S.lit,k); S.lit.fb=null; }
    else if(S.view==='belajar') typeKey(S.scr.quiz,k);
    else if(S.view==='soal'&&S.exam&&!S.exam.done){ const o={input:S.exam.answers[S.exam.i]||''}; typeKey(o,k); S.exam.answers[S.exam.i]=o.input; S.exam.confirm=false; }
    render(); return;
  }
  const el=e.target.closest('[data-act]'); if(!el) return;
  const a=el.dataset.act, u=U(), L=u?CL()[lp().li]:null, s=S.scr;
  switch(a){
    case 'home': save(); go('beranda'); break;
    case 'nav': go(el.dataset.to); break;
    case 'start': { const v=(S.nameDraft||'').trim(); if(!v){document.getElementById('nick').focus();return}
      const kelas=(S.kelasDraft||'').trim().replace(/\s+/g,' ').slice(0,12);
      if(!kelas){ const k=document.getElementById('kelas'); if(k) k.focus(); showToast('Isi kelasmu dulu, misalnya IX A.'); return; }
      const found=Object.keys(P.users).find(k=>P.users[k].name.toLowerCase()===v.toLowerCase()&&KLS(P.users[k]).toLowerCase()===kelas.toLowerCase());
      S.nameDraft='';S.kelasDraft=''; login(found||newUser(v.slice(0,20),kelas)); break; }
    case 'resume': login(el.dataset.id); break;
    case 'logout': P.current=null; save(); render(); break;
    case 'sheet': S.sheet=true; S.sheetTab=el.dataset.tab; renderSheet(); break;
    case 'closeSheet': S.sheet=null; renderSheet(); break;
    case 'chat': openChat(); break;
    case 'chatClose': S.chat.open=false; renderSheet(); break;
    case 'chatSend': { const ta=document.getElementById('chatInput'); sendChat(ta?ta.value:S.chat.draft); break; }
    case 'chatQuick': sendChat(el.dataset.q); break;
    case 'flip': { const i=+el.dataset.i; S.flip[i]=!S.flip[i]; renderSheet(); break; }
    case 'sqQuick': S.sq.from=el.dataset.f; S.sq.to=el.dataset.t; renderSheet(); break;
    case 'sqPick': S.sq.one=el.dataset.n; renderSheet(); break;
    case 'next': { const p=lp(); if(p.li<CL().length-1){p.li++;resetScr();save();render();window.scrollTo(0,0)} break; }
    case 'prev': { const p=lp(); if(p.li>0){p.li--;resetScr();save();render();window.scrollTo(0,0)} break; }
    case 'reveal': s.rev=Math.min(s.rev+1,L.steps.length); render(); break;
    case 'replay': s.rev=1; render(); break;
    case 'pick': { const pi=+el.dataset.p, oi=+el.dataset.o, p=L.parts[pi]; (s.picked[pi]=s.picked[pi]||[]).push(oi);
      logEv('contoh',`${L.title}: ${strip(p.ask)}`,strip(p.options[oi]),oi===p.correct);
      if(oi===p.correct){ if(pi<L.parts.length-1) s.part=pi+1; else s.done=true; } render(); break; }
    case 'pick1': { const oi=+el.dataset.o; s.picked[0]=oi; logEv('contoh',`${L.title}: ${strip(L.q)}`,strip(L.options[oi]),oi===L.correct);
      if(L.kind==='explain'||oi===L.correct) s.done=true; render(); break; }
    case 'quizCheck': { const z=s.quiz, q=QUIZ[z.i]; const r=check(z.input,q); if(r.invalid){z.input='';render();return}
      z.fb=r; if(r.ok) z.score++; logEv('kuis',problemPlain(q),z.input,r.ok,r.ok?null:{note:strip(r.msg)}); render(); break; }
    case 'quizNext': { const z=s.quiz; z.i++; z.input=''; z.fb=null;
      if(z.i>=QUIZ.length){ u.quizScore=z.score; u.quizBest=Math.max(u.quizBest??0,z.score); logEv('kuis-selesai','Kuis modul M2',`${z.score}/5`,z.score>=4); if(z.score>=4) setTimeout(celebrate,50); }
      save(); render(); window.scrollTo(0,0); break; }
    case 'quizRetry': s.quiz={i:0,input:'',fb:null,score:0}; render(); break;
    case 'paas': s.paas=+el.dataset.v; render(); break;
    case 'finish': { const p=lp(), first=!p.done; u.paas=s.paas; p.done=true; p.li=0; if(S.mod==='m2'){ u.lessonDone=true; u.li=0; }
      logEv('refleksi',`Usaha mental ${MODS[S.mod].title} (1 = ringan, 9 = berat)`,String(s.paas),null,s.note?{note:s.note}:null);
      resetScr(); save(); if(first) addStars(3); else checkBadges(); go('hutan'); setTimeout(celebrate,80); break; }
    case 'level': newPrac(el.dataset.l); render(); break;
    case 'hint': S.prac.hints=Math.min(3,S.prac.hints+1); render(); break;
    case 'pracCheck': { const p=S.prac; const r=check(p.input,p.q); if(r.invalid){p.input='';render();return}
      p.fb=r; p.tries++; p.last=p.input; logEv('latihan',`${p.q.story?'Cerita: ':''}${problemPlain(p.q)} (${p.level})`,p.input,r.ok,Object.assign({hint:p.hints||0},r.ok?{}:{note:strip(r.msg)})); render(); break; }
    case 'pracRetry': S.prac.fb=null; S.prac.input=''; render(); break;
    case 'pracNext': newPrac(S.prac.level,S.prac.q.n); render(); window.scrollTo(0,0); break;
    /* paket soal */
    case 'examStart': S.exam={level:el.dataset.l,i:0,answers:[],done:false,confirm:false}; logEv('paket-mulai',`Paket ${LEVEL_INFO[el.dataset.l][0]}`,'',null); render(); window.scrollTo(0,0); break;
    case 'examMenu': S.exam=null; render(); window.scrollTo(0,0); break;
    case 'examPick': S.exam.answers[S.exam.i]=+el.dataset.o; S.exam.confirm=false; render(); break;
    case 'examGo': S.exam.i=+el.dataset.i; S.exam.confirm=false; render(); window.scrollTo(0,0); break;
    case 'examPrev': if(S.exam.i>0){S.exam.i--;S.exam.confirm=false;render();window.scrollTo(0,0)} break;
    case 'examNext': if(S.exam.i<9){S.exam.i++;S.exam.confirm=false;render();window.scrollTo(0,0)} break;
    case 'examCancel': S.exam.confirm=false; render(); break;
    case 'examSubmit': { const ex=S.exam, qs=BANK[ex.level];
      const answered=qs.filter((q,i)=>q.type==='in'?!!ex.answers[i]:ex.answers[i]!==undefined).length;
      if(answered<10&&!el.dataset.force){ ex.confirm=true; render(); return; }
      ex.result=qs.map((q,i)=>examCorrect(q,ex.answers[i]));
      const name=LEVEL_INFO[ex.level][0];
      qs.forEach((q,i)=>{const a2=ex.answers[i]; logEv('paket',`${name} no. ${i+1}: ${examQText(q)}`,q.type==='in'?(a2||''):(a2===undefined?'':String.fromCharCode(65+a2)+'. '+strip(q.options[a2])),ex.result[i]);});
      const nilai=ex.result.filter(Boolean).length*10;
      u.paket=u.paket||{}; const prev=u.paket[ex.level]; u.paket[ex.level]={last:nilai,best:Math.max(prev?prev.best:0,nilai),n:(prev?prev.n:0)+1};
      logEv('paket-selesai',`Paket ${name}`,String(nilai),nilai>=70);
      ex.done=true; ex.confirm=false; save(); render(); window.scrollTo(0,0); if(nilai>=70) setTimeout(celebrate,50); break; }
    /* hutan pengetahuan */
    case 'mod': S.mod=el.dataset.m; go('belajar'); break;
    /* matematika di sekitar kita */
    case 'story': newLit(el.dataset.id); render(); window.scrollTo(0,0); break;
    case 'tap': { const id=el.dataset.id,t=S.lit; t.tapped=t.tapped.includes(id)?t.tapped.filter(x=>x!==id):[...t.tapped,id]; render(); break; }
    case 'model': { const st=curStory(), i=+el.dataset.o; S.lit.model=i; logEv('literasi',st.logQ[0],strip(st.models[i]),i===st.modelOk); render(); break; }
    case 'litNext': S.lit.step++; S.lit.fb=null; render(); window.scrollTo(0,0); break;
    case 'litCheck': { const st=curStory(), t=S.lit; const r=check(t.input,mk(...st.work)); if(r.invalid){t.input='';render();return}
      if(r.ok) r.msg=`Tepat! ${st.workOk}`; t.fb=r; logEv('literasi',st.logQ[1],t.input,r.ok); render(); break; }
    case 'approx': { const st=curStory(), i=+el.dataset.o; S.lit.approx=i; logEv('literasi',st.logQ[2],st.apx[i],i===st.apxOk); render(); break; }
    case 'concl': { const st=curStory(), i=+el.dataset.o; S.lit.concl=i; logEv('literasi',st.logQ[3],st.concl[i],i===st.conclOk); render(); break; }
    case 'litDone': { const st=curStory(); S.lit.step=4; u.lit=u.lit||{}; const first=!u.lit[st.id]; u.lit[st.id]=true; u.litDone=true; save(); if(first) addStars(3); else checkBadges(); render(); window.scrollTo(0,0); setTimeout(celebrate,50); break; }
    case 'litAgain': newLit(S.lit.story); render(); break;
    case 'litMenu': newLit(); render(); window.scrollTo(0,0); break;
    /* tantangan KAKA */
    case 'gameStart': { newGame(el.dataset.g); logEv('game',`Mulai ${GAMES[el.dataset.g].name}`,'',null);
      if(S.game.id==='cepat') cepatTimer();
      render(); window.scrollTo(0,0); break; }
    case 'gameMenu': stopRace(); S.game=null; render(); window.scrollTo(0,0); break;
    case 'gPick': { const g=S.game, q=g.q, oi=+el.dataset.o; if(g.picked!==null) return; g.picked=oi; sfx('pop'); oi===q.correct?gameRight(q.plain,strip(q.options[oi])):gameWrong(q.plain,strip(q.options[oi])); render(); break; }
    case 'tfPick': { const g=S.game, it=g.items[g.i], v=el.dataset.v==='1'; if(g.picked!==null) return; g.picked=v; v===it.a?gameRight(strip(it.s),v?'Benar':'Salah'):gameWrong(strip(it.s),v?'Benar':'Salah'); render(); break; }
    case 'gNext': { const g=S.game; g.i++; g.picked=null; g.checked=null; g.ans=[]; g.flash=null;
      if(g.i>=g.total) gameFinish();
      else if(g.id==='tebak') g.q=TEBAK_GEN(g.i);
      else if(g.id==='pintu'){ g.q=three(DOORS[g.i].gen()); g.tried=[]; g.open=false; }
      render(); window.scrollTo(0,0); break; }
    case 'mL': S.game.sel=+el.dataset.i; S.game.flash=null; sfx('tap'); render(); break;
    case 'mR': { const g=S.game, r=+el.dataset.i;
      if(g.sel==null){ g.flash={msg:'Ketuk kartu soal di kolom kiri dulu.',ok:false}; render(); return; }
      if(r===g.sel){ g.matched.push(r); gameRight(g.pairs[r].plain,strip(g.pairs[r].r)); g.flash={msg:'Cocok! +1 ⭐',ok:true}; g.sel=null; if(g.matched.length===g.pairs.length) gameFinish(); }
      else { gameWrong(g.pairs[g.sel].plain,strip(g.pairs[r].r)); g.flash={l:g.sel,r,msg:'Belum cocok, coba lagi.',ok:false}; }
      render(); break; }
    case 'sIn': { const g=S.game; if(g.checked||g.ans.length>=3) return; g.ans.push(+el.dataset.t); sfx('snap');
      if(g.ans.length===3){ const p=g.probs[g.i], ok=g.ans.join(',')==='0,1,2'; g.checked=ok?'ok':'no';
        ok?gameRight(`Puzzle ${p.plain}`,'urutan benar'):gameWrong(`Puzzle ${p.plain}`,'urutan salah'); }
      render(); break; }
    case 'sOut': if(!S.game.checked){ S.game.ans.splice(+el.dataset.k,1); sfx('tap'); render(); } break;
    case 'kPick': { const g=S.game, q=g.q, oi=+el.dataset.o; if(g.open) return;
      if(oi===q.correct){ g.open=true; g.flash=null; sfx('door');
        if(!g.tried.length) gameRight(q.plain,strip(q.options[oi])); else { logEv('game',`${GAMES.pintu.name}: ${q.plain}`,strip(q.options[oi]),true); } }
      else { g.tried.push(oi); g.flash='no'; if(g.tried.length===1) gameWrong(q.plain,strip(q.options[oi])); else sfx('no'); }
      render(); break; }
    case 'cPick': { const g=S.game; if(g.done) return; const q=g.qs[g.i], oi=+el.dataset.o; g.answers[g.i]=oi;
      if(oi===q.correct){ gameRight(q.plain,strip(q.options[oi])); g.flash='ok'; } else { gameWrong(q.plain,strip(q.options[oi])); g.flash='no'; }
      g.i++; if(g.i>=g.total){ gameFinish(); render(); window.scrollTo(0,0); return; }
      render(); break; }
    /* komik, soal hari ini, kostum, suara */
    case 'comic': S.komik={id:el.dataset.id,p:0}; logEv('komik',`Membaca komik: ${COMICS.find(c=>c.id===el.dataset.id).title}`,'',null); render(); window.scrollTo(0,0); break;
    case 'cNext': S.komik.p++; sfx('tap'); render(); comicScroll(); break;
    case 'cPrev': if(S.komik.p>0) S.komik.p--; render(); comicScroll(); break;
    case 'cAll': S.komik.p=COMICS.find(c=>c.id===S.komik.id).panels.length-1; render(); break;
    case 'cDone': { const id=S.komik.id; u.komik=u.komik||{}; if(!u.komik[id]){ u.komik[id]=Date.now(); addStars(2); showToast('📖 Komik selesai! +2 ⭐'); }
      logEv('komik',`Selesai komik: ${COMICS.find(c=>c.id===id).title}`,'',true); save(); S.komik=null; render(); window.scrollTo(0,0); break; }
    case 'dPick': { const q=dailyQ(), oi=+el.dataset.o, k=todayKey(); if(u.daily&&u.daily.key===k) return;
      const ok=oi===q.correct; u.daily={key:k,pick:oi,ok}; u.dDays=(u.dDays||0)+1;
      if(ok){ addStars(3); sfx('ok'); setTimeout(celebrate,60); } else sfx('no');
      logEv('harian',`Soal Hari Ini: ${q.plain}`,strip(q.options[oi]),ok); save(); render(); break; }
    case 'costume': { const c=COSTUMES.find(x=>x.id===el.dataset.id); if(!c) return;
      if((u.stars||0)<c.need){ showToast(`🔒 Butuh ${c.need} bintang untuk ${c.name}.`); return; }
      u.costume=c.id; save(); sfx('win'); logEv('kostum',`Memakai kostum ${c.name}`,'',null); render(); break; }
    case 'sound': toggleSound(); render(); break;
    /* misi rahasia KAKA */
    case 'misiStart': case 'misiReplay': { const c=+el.dataset.c; S.misi={c,i:0,score:0,q:CHESTS[c].gen(),picked:null,phase:'q',replay:c<(u.chests||0)}; render(); window.scrollTo(0,0); break; }
    case 'misiLocked': showToast('🔒 Buka peti sebelumnya dulu, ya!'); break;
    case 'misiMap': S.misi=null; render(); window.scrollTo(0,0); break;
    case 'mPick': { const m=S.misi, oi=+el.dataset.o, ok=oi===m.q.correct; m.picked=oi;
      if(ok){ m.score++; addStars(1); starPop(); } logEv('misi',`${CHESTS[m.c].name}: ${m.q.plain}`,strip(m.q.options[oi]),ok); render(); break; }
    case 'mNext': { const m=S.misi, name=CHESTS[m.c].name;
      if(m.i<2){ m.i++; m.q=CHESTS[m.c].gen(); m.picked=null; }
      else if(m.score>=2){ m.phase='open'; if(!m.replay&&m.c===(u.chests||0)){ u.chests=(u.chests||0)+1; addStars(5); } logEv('misi',`${name} dibuka`,`${m.score}/3`,true); save(); checkBadges(); setTimeout(celebrate,350); }
      else { m.phase='fail'; logEv('misi',`${name} belum terbuka`,`${m.score}/3`,false); }
      render(); window.scrollTo(0,0); break; }
    /* kalkulator */
    case 'ctab': S.calc.tab=el.dataset.t; S.calc.out=null; render(); break;
    case 'cn': S.calc.s.n=el.dataset.n; render(); break;
    case 'cop': S.calc.o.op=el.dataset.op; render(); break;
    case 'cform': S.calc.r.form=el.dataset.f; S.calc.out=null; render(); break;
    case 'csign': S.calc.r.sign=el.dataset.s; render(); break;
    case 'calc': { const c=S.calc; const out=c.tab==='sederhana'?calcSimplify(c.s.a,c.s.n,c.s.b):c.tab==='operasi'?calcOp(c.o):calcRas(c.r);
      c.out=out; if(!out.err) logEv('kalkulator',strip(out.expr),strip(out.res),null);
      render(); const co=document.getElementById('calcOut'); if(co&&co.scrollIntoView) co.scrollIntoView({behavior:'smooth',block:'start'}); break; }
    /* laporan */
    case 'repSel': S.repSel=+el.dataset.i; render(); break;
    case 'sharePdf': studentPdf(); break;
    case 'printRep': printReport(); break;
    case 'copyRep': copyReport(); break;
    case 'pdfShare': { const p=S.pdf; if(!p||!p.blob) return; try{ navigator.share({files:[new File([p.blob],p.name,{type:'application/pdf'})],title:p.name}).catch(()=>{}); }catch(_){} break; }
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='chatInput'&&!e.shiftKey){ e.preventDefault(); sendChat(e.target.value); return; }
  if(e.key==='Escape'&&S.chat.open){ S.chat.open=false; renderSheet(); return; }
  if(e.key==='Enter'){
    const id=e.target.id;
    if(id==='nick'||id==='kelas'){ e.preventDefault(); const b=document.querySelector('[data-act="start"]'); if(b) b.click(); }
    if(/^(c_|o_|r_)/.test(id)){ e.preventDefault(); const b=document.querySelector('[data-act="calc"]'); if(b) b.click(); }
  }
  if(e.key==='Escape'&&S.sheet){ S.sheet=null; renderSheet(); }
});

/* Mulai */
(function init(){
  /* Link aktivasi KAKA dari pemilik: ...#ai=<kode>. Kode disimpan di perangkat ini lalu dihapus dari alamat. */
  if(location.hash.startsWith('#ai=')){
    try{ const c=JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(4).replace(/-/g,'+').replace(/_/g,'/')))));
      if(c&&c.k&&AI_URLS[c.p]){ localStorage.setItem(AI_LKEY,JSON.stringify({provider:c.p,key:String(c.k),model:String(c.m||'')})); S.aiActivated=true; } }catch(_){}
    try{ history.replaceState(null,'',location.pathname+location.search+'#beranda'); }catch(_){ location.hash='beranda'; }
  }
  if(P.current&&!P.users[P.current]) P.current=null;
  if(P.current){ P.users[P.current].lastSeen=Date.now(); logEv('kunjungan','Membuka aplikasi','',null); }
  const v=location.hash.slice(1);
  S.view=VIEWS.includes(v)?v:'beranda';
  if(NEED_USER.includes(S.view)&&!P.current) S.view='beranda';
  if(S.view==='latihan') newPrac('mudah');
  if(S.view==='literasi') newLit();
  resetScr();
  render();
  flush();
})();
