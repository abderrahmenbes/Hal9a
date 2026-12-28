/* المصحف التفاعلي — ورش عن نافع
   النص: warsh.json ، الخط: warsh.ttf (خط مجمع الملك فهد، يُستعمل كما هو دون تعديل).
   البيانات في ملف الطالب (profiles[n].mus):
     cur : {f:[سورة,آية], t:[سورة,آية]}          آخر مقطع ملقَّن
     e   : {id:{s,a,w,x,t,d,k,ok?}}               الأخطاء. w = رقم الكلمة، و -1 = الآية كلها. ok = تاريخ التصحيح
   لا تعتمد هذه الوحدة على بقية التطبيق إلا عبر env = {get, save, day, key}، ليسهل نقلها إلى تطبيق المعلم وولي الأمر. */
(function(){
"use strict";
const TY={m:"خطأ إعراب",j:"خطأ أحكام",r:"تردد",h:"حفظ / نسيان",w:"كلمة أو حرف"};
const NEW=["m","j","r"],CLR={m:"#c0392b",j:"#2471c8",r:"#d48a00",h:"#8e44ad",w:"#8e44ad"},POS={};
let DATA=null,LOADING=null;
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const btn=(txt,cls,fn)=>{const b=el("button",cls||"btn",txt);b.type="button";if(fn)b.onclick=fn;return b};
const AR=v=>String(v).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
const dm=d=>d?d.split("-").reverse().join("/"):"";

/* محرك تشكيل HarfBuzz: آيفون يضع حركات هذا الخط في غير مواضعها، فنرسم كل كلمة بأنفسنا من الخط نفسه دون تعديله.
   وإن تعذّر تحميله تُكتب الكلمة نصًا كالسابق. */
const HBU="https://cdn.jsdelivr.net/npm/harfbuzzjs@0.3.6/";
let SHAPE=null;
function loadShaper(){
 const js=window.hbjs?Promise.resolve():new Promise((ok,no)=>{const x=document.createElement("script");x.src=HBU+"hbjs.js";x.onload=ok;x.onerror=no;document.head.appendChild(x)});
 const bin=u=>fetch(u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()});
 return js.then(()=>Promise.all([bin(HBU+"hb.wasm").then(b=>WebAssembly.instantiate(b)),bin("warsh.ttf")])).then(([w,ttf])=>{
  const hb=window.hbjs(w.instance),face=hb.createFace(hb.createBlob(ttf),0),font=hb.createFont(face),em=face.upem;
  const v=new DataView(ttf);let asc=em,desc=-em/2;
  for(let i=0,n=v.getUint16(4);i<n;i++){const o=12+i*16;if(v.getUint32(o)===0x68686561){const h=v.getUint32(o+8);asc=v.getInt16(h+4);desc=v.getInt16(h+6)}}
  const paths={},done={};
  SHAPE=t=>{if(done[t])return done[t];
   const b=hb.createBuffer();b.addText(t);b.guessSegmentProperties();hb.shape(font,b);let x=0,h="";
   b.json().forEach(g=>{const d=paths[g.g]!=null?paths[g.g]:(paths[g.g]=font.glyphToPath(g.g));if(d)h+='<path transform="translate('+(x+g.dx)+' '+(-g.dy)+') scale(1 -1)" d="'+d+'"/>';x+=g.ax});
   b.destroy();return done[t]={h,w:x,em,asc,desc}}})}
function glyphs(node,t){
 if(!SHAPE){node.textContent=t;return node}
 const r=SHAPE(t),v=document.createElementNS("http://www.w3.org/2000/svg","svg");
 v.setAttribute("viewBox","0 "+(-r.asc)+" "+r.w+" "+(r.asc-r.desc));v.setAttribute("role","img");v.setAttribute("aria-label",t);
 v.style.cssText="width:"+r.w/r.em+"em;height:"+(r.asc-r.desc)/r.em+"em;vertical-align:"+r.desc/r.em+"em;fill:currentColor;overflow:visible;display:inline-block";
 v.innerHTML=r.h;node.appendChild(v);return node}

function load(){
 if(DATA)return Promise.resolve(DATA);
 if(!LOADING)LOADING=Promise.all([
  fetch("warsh.json").then(r=>{if(!r.ok)throw 0;return r.json()}),
  new FontFace("KFWarsh","url(warsh.ttf)").load().then(f=>document.fonts.add(f)),
  loadShaper().catch(()=>{})
 ]).then(([d])=>{if(!d||!Array.isArray(d.a)||d.a.length!==114)throw 0;return DATA=d}).catch(e=>{LOADING=null;throw e});
 return LOADING}

/* كلمات الآية دون رقمها */
const words=(s,a)=>{const t=DATA.a[s-1][a-1].split(/[\s\u00a0]+/).filter(Boolean);if(/^[٠-٩]+$/.test(t[t.length-1]))t.pop();return t};
const sname=s=>DATA.n[s-1];
const rangeTxt=c=>c.f[0]===c.t[0]?"سورة "+sname(c.f[0])+"، من الآية "+c.f[1]+" إلى "+c.t[1]:"من "+sname(c.f[0])+" "+c.f[1]+" إلى "+sname(c.t[0])+" "+c.t[1];
const mus=env=>{const p=env.get();const m=p.mus||(p.mus={});if(!m.e)m.e={};return m};
const errs=env=>{const e=(env.get().mus||{}).e||{};return Object.keys(e).map(id=>Object.assign({id},e[id])).sort((a,b)=>a.s-b.s||a.a-b.a||a.w-b.w||(a.d<b.d?-1:1))};

function css(){
 if(document.getElementById("musCss"))return;
 const s=el("style");s.id="musCss";s.textContent=`
.mus-ov{position:fixed;inset:0;z-index:9000;background:var(--bg);color:var(--ink);display:flex;flex-direction:column}
.mus-top{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 8px;background:var(--card);border-bottom:2px solid var(--gold)}
.mus-top b{display:block;font-size:15px}.mus-top small{color:var(--mute);font-size:12.5px}
.mus-top .btn{padding:8px 16px;white-space:nowrap}
.mus-sc{flex:1;overflow:auto;padding:12px 12px calc(30px + env(safe-area-inset-bottom,0px))}
.mus-pg{max-width:760px;margin:0 auto;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;font-family:KFWarsh;font-size:var(--mfs,28px);line-height:2.3;text-align:justify}
.mus-h{font:700 15px/1.4 "IBM Plex Sans Arabic",sans-serif;text-align:center;border:1px solid var(--gold);border-radius:10px;padding:6px;margin:8px 0;color:var(--accent)}
.mus-bs{text-align:center}
.mus-w{cursor:pointer;border-radius:6px;padding:0 1px}
.mus-n{cursor:pointer;color:var(--gold);border-radius:8px;padding:0 3px}
.mus-t{color:#fff;border:0}
.mus-ty .mus-t,.mus-ty .btn{padding:14px 8px}
.mus-lg{display:flex;gap:14px;justify-content:center;font-size:12px;margin:6px 0}
.mus-lg span{border-bottom:3px solid}
.mus-bar{display:flex;gap:6px;align-items:center}
.mus-bar small{flex:1;color:var(--mute)}
.mus-bar .btn{padding:6px 9px;font-size:12.5px;min-width:0}
.mus-in{height:44vh;min-height:220px;overflow:auto;overscroll-behavior:contain;border-radius:14px}
.mus-sh{position:fixed;inset:0;z-index:9100;background:rgba(0,0,0,.4);display:flex;align-items:flex-end;justify-content:center}
.mus-bx{background:var(--card);width:100%;max-width:430px;max-height:80vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px))}
.mus-wd{font-family:KFWarsh;font-size:30px;text-align:center;line-height:2}
.mus-ty{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}
.mus-er{border-top:1px solid var(--line);padding:8px 0;font-size:14px}
.mus-er .acts{margin-top:6px}.mus-er .btn{min-width:0;padding:6px 10px;font-size:13px}
.mus-sel{display:grid;grid-template-columns:2fr 1fr;gap:8px;margin:4px 0 8px}
.mus-sel select{width:100%;min-width:0}
`;document.head.appendChild(s)}

/* نافذة اختيار نوع الخطأ لكلمة أو آية */
function sheet(env,s,a,w,done){
 const o=el("div","mus-sh"),bx=el("div","mus-bx");o.appendChild(bx);
 const close=()=>o.remove();o.onclick=e=>{if(e.target===o)close()};
 bx.appendChild(el("div","note",sname(s)+" · الآية "+a+(w<0?" · الآية كلها":"")));
 if(w>=0)bx.appendChild(glyphs(el("div","mus-wd"),words(s,a)[w]));
 const here=errs(env).filter(x=>x.s===s&&x.a===a&&x.w===w);
 here.forEach(x=>{const r=el("div","mus-er",(TY[x.t]||x.t)+" · "+dm(x.d)+(x.ok?" · صُحّح "+dm(x.ok):""));
  const ac=el("div","acts");
  if(!x.ok)ac.appendChild(btn("صُحّح","btn alt",()=>{const m=mus(env);if(m.e[x.id])m.e[x.id].ok=env.day();env.save();close();done()}));
  ac.appendChild(btn("حذف (سُجّل بالخطأ)","btn alt",()=>{delete mus(env).e[x.id];env.save();close();done()}));
  r.appendChild(ac);bx.appendChild(r)});
 bx.appendChild(el("div","note","نوع الخطأ:"));
 const g=el("div","mus-ty");
 NEW.forEach(t=>{const b=btn(TY[t],"btn mus-t",()=>{
  const id="e"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  mus(env).e[id]={s,a,w,x:w<0?"":words(s,a)[w],t,d:env.day(),k:env.key()};here.filter(x=>!x.ok).forEach(x=>delete mus(env).e[x.id]);env.save();close();done()});b.style.background=CLR[t];g.appendChild(b)});
 g.appendChild(btn("إلغاء","btn alt",close));
 bx.appendChild(g);document.body.appendChild(o)}

/* صفحة المقطع الملوّنة، تُستعمل في العرض الكامل وداخل بطاقة التسميع */
function page(env,c){
 const pg=el("div","mus-pg");
 const fs=()=>{let v=28;try{v=+localStorage.getItem("hq_mfs")||28}catch(e){}return v};
 pg.style.setProperty("--mfs",fs()+"px");
 pg.zoom=d=>{const v=Math.min(46,Math.max(20,fs()+d));pg.style.setProperty("--mfs",v+"px");try{localStorage.setItem("hq_mfs",v)}catch(e){}};
 /* البسملة بالرسم نفسه، مأخوذة من الآية 30 من سورة النمل */
 const n30=DATA.a[26][29],bs=n30.slice(n30.indexOf("بِسْمِ"),n30.lastIndexOf("\u00a0"));
 for(let s=c.f[0];s<=c.t[0];s++){
  const from=s===c.f[0]?c.f[1]:1,to=s===c.t[0]?c.t[1]:DATA.a[s-1].length;
  pg.appendChild(el("div","mus-h","سورة "+sname(s)));
  if(from===1&&s!==1&&s!==9){const b=el("div","mus-bs");bs.split(/[\s\u00a0]+/).filter(Boolean).forEach(t=>{glyphs(b,t);b.appendChild(document.createTextNode(" "))});pg.appendChild(b)};
  const block=el("div");
  for(let a=from;a<=to;a++){
   words(s,a).forEach((t,i)=>{const mark=t==="۞",sp=glyphs(el("span",mark?"mus-m":"mus-w"),t);if(!mark){sp.dataset.k=s+":"+a+":"+i}block.appendChild(sp);block.appendChild(document.createTextNode(" "))});
   const nm=glyphs(el("span","mus-n"),AR(a));nm.dataset.k=s+":"+a+":-1";block.appendChild(nm);block.appendChild(document.createTextNode(" "))}
  pg.appendChild(block)}
 pg.paint=()=>{const st={},old={};errs(env).forEach(x=>{const k=x.s+":"+x.a+":"+x.w;if(x.ok)old[k]=x.t;else st[k]=x.t});
  pg.querySelectorAll("[data-k]").forEach(e=>{const k=e.dataset.k,t=st[k];e.style.background=t?CLR[t]+"40":"";e.style.boxShadow=t||old[k]?"inset 0 -3px 0 "+CLR[t||old[k]]:""})};
 pg.onclick=e=>{const t=e.target.closest("[data-k]");if(!t)return;const [s,a,w]=t.dataset.k.split(":").map(Number);sheet(env,s,a,w,()=>document.querySelectorAll(".mus-pg").forEach(p=>p.paint()))};
 pg.paint();return pg}

function legend(){const d=el("div","mus-lg");NEW.forEach(t=>{const i=el("span",null,TY[t]);i.style.borderColor=CLR[t];d.appendChild(i)});return d}

/* عرض المقطع وحده */
function view(env,name,c,onClose){
 css();const ov=el("div","mus-ov"),top=el("div","mus-top"),sc=el("div","mus-sc"),pg=page(env,c);
 ov.setAttribute("role","dialog");ov.setAttribute("aria-modal","true");
 const ti=el("div");ti.style.minWidth="0";ti.appendChild(el("b",null,name));ti.appendChild(el("small",null,rangeTxt(c)+" · ورش"));
 const zoom=el("div");zoom.style.cssText="display:flex;gap:6px";
 zoom.appendChild(btn("أ−","btn alt",()=>pg.zoom(-3)));zoom.appendChild(btn("أ+","btn alt",()=>pg.zoom(3)));
 zoom.appendChild(btn("إغلاق","btn",()=>{ov.remove();document.body.style.overflow="";if(onClose)onClose()}));
 top.appendChild(ti);top.appendChild(zoom);
 const hint=el("p","note","المس موضع الخطأ فقط، وما لم تلمسه صواب. رقم الآية للآية كلها.");
 hint.style.cssText="max-width:760px;margin:0 auto 8px";
 sc.appendChild(hint);sc.appendChild(legend());sc.appendChild(pg);ov.appendChild(top);ov.appendChild(sc);document.body.appendChild(ov);document.body.style.overflow="hidden"}

/* رسم مبسط للكلمة في رسائل الواتساب، لأن خطوط الهاتف لا تعرض كل علامات رسم ورش */
const plain=t=>t.replace(/\u06D2/g,"ي").replace(/[^\u0621-\u063A\u0641-\u064A]/g,"");

function waText(env,name,list){
 const L=["السلام عليكم ورحمة الله وبركاته","مواضع تحتاج مراجعة عند الطالب "+name+" (رواية ورش):"];
 list.forEach(x=>L.push("• "+sname(x.s)+" "+x.a+(x.w<0?" (الآية كلها)":" «"+plain(x.x)+"»")+" — "+(TY[x.t]||x.t)));
 let tel=(env.get().tel||"").replace(/\D/g,"");if(tel.startsWith("00"))tel=tel.slice(2);else if(tel.startsWith("0"))tel="213"+tel.slice(1);
 return "https://wa.me/"+tel+"?text="+encodeURIComponent(L.join("\n"))}

function chooser(root,env,cur,label,done){
 const pick=(label,val)=>{root.appendChild(el("small",null,label));const r=el("div","mus-sel"),s=el("select"),a=el("select");
  s.setAttribute("aria-label",label+": السورة");a.setAttribute("aria-label",label+": الآية");
  DATA.n.forEach((n,i)=>s.add(new Option((i+1)+". "+n,i+1)));
  const fill=v=>{a.textContent="";const c=DATA.a[s.value-1].length;for(let i=1;i<=c;i++)a.add(new Option("آية "+i,i));a.value=Math.min(v,c)};
  s.value=val[0];fill(val[1]);r.appendChild(s);r.appendChild(a);root.appendChild(r);
  return {s,a,fill,get:()=>[+s.value,+a.value],set:v=>{s.value=v[0];fill(v[1])}}};
 const f=pick("من",cur.f),t=pick("إلى",cur.t),msg=el("p","note","");
 f.s.onchange=()=>{f.fill(1);t.set([+f.s.value,DATA.a[f.s.value-1].length])};
 t.s.onchange=()=>t.fill(DATA.a[t.s.value-1].length);
 const go=btn(label,"btn",()=>{const c={f:f.get(),t:t.get()};
  if(c.t[0]<c.f[0]||(c.t[0]===c.f[0]&&c.t[1]<c.f[1])){msg.textContent="نهاية المقطع قبل بدايته. صحّح «من» و«إلى».";return}
  msg.textContent="";const m=mus(env);if(JSON.stringify(m[env.slot||"cur"])!==JSON.stringify(c)){m[env.slot||"cur"]=c;env.save()}done(c)});
 go.style.width="100%";root.appendChild(go);root.appendChild(msg)}

/* المصحف داخل بطاقة التسميع */
function inline(root,name,env){
 css();
 const run=()=>{root.textContent="";const c=(env.get().mus||{})[env.slot||"cur"];
  const edit=el("div");
  if(!c){root.appendChild(el("p","note","حدّد مقطع هذا الطالب:"));root.appendChild(edit);chooser(edit,env,{f:[1,1],t:[1,7]},"عرض المقطع",()=>{env.fresh=true;run()});return}
  if(env.fresh&&env.picked){env.fresh=false;const P=[];for(let s=c.f[0];s<=c.t[0];s++)P.push({s,a:String(s===c.f[0]?c.f[1]:1),b:String(s===c.t[0]?c.t[1]:DATA.a[s-1].length)});env.picked(P)}
  const bar=el("div","mus-bar"),pg=page(env,c),sc=el("div","mus-in"),key=name+(env.slot||"")+JSON.stringify(c);
  bar.appendChild(el("small",null,rangeTxt(c)));
  bar.appendChild(btn("تغيير المقطع","btn alt",()=>{if(edit.firstChild)edit.textContent="";else chooser(edit,env,c,"اعتماد المقطع",()=>{env.fresh=true;run()})}));
  bar.appendChild(btn("أ−","btn alt",()=>pg.zoom(-3)));bar.appendChild(btn("أ+","btn alt",()=>pg.zoom(3)));
  sc.appendChild(pg);sc.onscroll=()=>POS[key]=sc.scrollTop;
  [bar,edit,legend(),sc].forEach(x=>root.appendChild(x));sc.scrollTop=POS[key]||0};
 if(DATA){run();return}
 root.textContent="";root.appendChild(el("p","note","جارٍ تحميل المصحف…"));
 load().then(run).catch(()=>{root.textContent="";root.appendChild(el("p","note","تعذّر تحميل المصحف. تأكد من الإنترنت."));root.appendChild(btn("إعادة المحاولة","btn alt",()=>inline(root,name,env)))})}

/* خانة «المحفوظ» داخل ملف الطالب */
function box(root,name,env){
 css();root.textContent="";root.appendChild(el("p","note","جارٍ تحميل المصحف…"));
 load().then(()=>draw(root,name,env)).catch(()=>{root.textContent="";root.appendChild(el("p","note","تعذّر تحميل المصحف. تأكد من الإنترنت ومن رفع warsh.json و warsh.ttf."));root.appendChild(btn("إعادة المحاولة","btn alt",()=>box(root,name,env)))})}

function draw(root,name,env){
 root.textContent="";
 const cur=(env.get().mus||{}).cur||{f:[1,1],t:[1,7]};
 const show=c=>view(env,name,c,()=>draw(root,name,env));
 chooser(root,env,cur,"عرض المقطع",show);
 root.appendChild(el("p","note","ترقيم الآيات هنا على عدّ مصحف ورش، وقد يختلف عن ترقيم حفص."));
 const all=errs(env),open=all.filter(x=>!x.ok);
 const d=el("details");d.style.marginTop="6px";
 d.appendChild(el("summary",null,"أخطاء المصحف: "+open.length+" تحتاج مراجعة، "+(all.length-open.length)+" صُحّحت"));
 if(!all.length)d.appendChild(el("p","note","لا أخطاء مسجلة بعد."));
 else{
  const cnt={};all.forEach(x=>cnt[x.t]=(cnt[x.t]||0)+1);
  d.appendChild(el("p","note",Object.keys(cnt).map(k=>(TY[k]||k)+": "+cnt[k]).join(" · ")));
  if(open.length){const a=el("a","btn alt","إرسال الأخطاء لولي الأمر");a.href=waText(env,name,open);a.target="_blank";a.rel="noopener";a.style.display="block";d.appendChild(a)}
  all.slice().sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0).forEach(x=>{const r=el("div","mus-er");
   const h=el("div",null,sname(x.s)+" "+x.a+(x.w<0?" (الآية كلها)":" "));
   if(x.w>=0){const q=glyphs(el("span"),x.x);q.style.cssText="font-family:KFWarsh;font-size:22px";h.appendChild(q)}
   h.appendChild(document.createTextNode(" — "+(TY[x.t]||x.t)+" · "+dm(x.d)+(x.ok?" · صُحّح":"")));r.appendChild(h);
   const ac=el("div","acts");ac.appendChild(btn("عرض في المصحف","btn alt",()=>show({f:[x.s,x.a],t:[x.s,x.a]})));r.appendChild(ac);d.appendChild(r)})}
 root.appendChild(d)}

window.Mushaf={box,inline};
})();
