/* المصحف التفاعلي — ورش عن نافع
   النص: warsh.json ، الخط: warsh.ttf (خط مجمع الملك فهد، يُستعمل كما هو دون تعديل).
   البيانات في ملف الطالب (profiles[n].mus):
     cur : {f:[سورة,آية], t:[سورة,آية]}          آخر مقطع ملقَّن
     e   : {id:{s,a,w,x,t,d,k,ok?}}               الأخطاء. w = رقم الكلمة، و -1 = الآية كلها. ok = تاريخ التصحيح
   لا تعتمد هذه الوحدة على بقية التطبيق إلا عبر env = {get, save, day, key}، ليسهل نقلها إلى تطبيق المعلم وولي الأمر. */
(function(){
"use strict";
const TY={h:"حفظ / نسيان",m:"حركة",w:"كلمة أو حرف",j:"تجويد",r:"تردد"};
let DATA=null,LOADING=null;
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const btn=(txt,cls,fn)=>{const b=el("button",cls||"btn",txt);b.type="button";if(fn)b.onclick=fn;return b};
const AR=v=>String(v).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
const dm=d=>d?d.split("-").reverse().join("/"):"";

function load(){
 if(DATA)return Promise.resolve(DATA);
 if(!LOADING)LOADING=Promise.all([
  fetch("warsh.json").then(r=>{if(!r.ok)throw 0;return r.json()}),
  new FontFace("KFWarsh","url(warsh.ttf)").load().then(f=>document.fonts.add(f))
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
.mus-pg .bad{background:rgba(196,80,60,.24);box-shadow:inset 0 -2px 0 var(--warn)}
.mus-pg .old{box-shadow:inset 0 -2px 0 var(--gold)}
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
 if(w>=0)bx.appendChild(el("div","mus-wd",words(s,a)[w]));
 const here=errs(env).filter(x=>x.s===s&&x.a===a&&x.w===w);
 here.forEach(x=>{const r=el("div","mus-er",(TY[x.t]||x.t)+" · "+dm(x.d)+(x.ok?" · صُحّح "+dm(x.ok):""));
  const ac=el("div","acts");
  if(!x.ok)ac.appendChild(btn("صُحّح","btn alt",()=>{const m=mus(env);if(m.e[x.id])m.e[x.id].ok=env.day();env.save();close();done()}));
  ac.appendChild(btn("حذف (سُجّل بالخطأ)","btn alt",()=>{delete mus(env).e[x.id];env.save();close();done()}));
  r.appendChild(ac);bx.appendChild(r)});
 bx.appendChild(el("div","note","سجّل خطأ:"));
 const g=el("div","mus-ty");
 Object.keys(TY).forEach(t=>g.appendChild(btn(TY[t],"btn alt",()=>{
  const id="e"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  mus(env).e[id]={s,a,w,x:w<0?"":words(s,a)[w],t,d:env.day(),k:env.key()};env.save();close();done()})));
 g.appendChild(btn("إلغاء","btn",close));
 bx.appendChild(g);document.querySelector(".mus-ov").appendChild(o)}

/* عرض المقطع وحده */
function view(env,name,c,onClose){
 css();const ov=el("div","mus-ov"),top=el("div","mus-top"),sc=el("div","mus-sc"),pg=el("div","mus-pg");
 ov.setAttribute("role","dialog");ov.setAttribute("aria-modal","true");
 const ti=el("div");ti.style.minWidth="0";ti.appendChild(el("b",null,name));ti.appendChild(el("small",null,rangeTxt(c)+" · ورش"));
 const size=d=>{let v=28;try{v=+localStorage.getItem("hq_mfs")||28}catch(e){}v=Math.min(46,Math.max(20,v+d));pg.style.setProperty("--mfs",v+"px");try{localStorage.setItem("hq_mfs",v)}catch(e){}};
 const zoom=el("div");zoom.style.cssText="display:flex;gap:6px";
 zoom.appendChild(btn("أ−","btn alt",()=>size(-3)));zoom.appendChild(btn("أ+","btn alt",()=>size(3)));
 zoom.appendChild(btn("إغلاق","btn",()=>{ov.remove();document.body.style.overflow="";if(onClose)onClose()}));
 top.appendChild(ti);top.appendChild(zoom);
 /* البسملة بالرسم نفسه، مأخوذة من الآية 30 من سورة النمل */
 const n30=DATA.a[26][29],bs=n30.slice(n30.indexOf("بِسْمِ"),n30.lastIndexOf("\u00a0"));
 for(let s=c.f[0];s<=c.t[0];s++){
  const from=s===c.f[0]?c.f[1]:1,to=s===c.t[0]?c.t[1]:DATA.a[s-1].length;
  pg.appendChild(el("div","mus-h","سورة "+sname(s)));
  if(from===1&&s!==1&&s!==9)pg.appendChild(el("div","mus-bs",bs));
  const block=el("div");
  for(let a=from;a<=to;a++){
   words(s,a).forEach((t,i)=>{const mark=t==="۞",sp=el("span",mark?"mus-m":"mus-w",t);if(!mark){sp.dataset.k=s+":"+a+":"+i}block.appendChild(sp);block.appendChild(document.createTextNode(" "))});
   const nm=el("span","mus-n",AR(a));nm.dataset.k=s+":"+a+":-1";block.appendChild(nm);block.appendChild(document.createTextNode(" "))}
  pg.appendChild(block)}
 const paint=()=>{const st={};errs(env).forEach(x=>{const k=x.s+":"+x.a+":"+x.w;if(!x.ok)st[k]="bad";else if(!st[k])st[k]="old"});
  pg.querySelectorAll("[data-k]").forEach(e=>{e.classList.toggle("bad",st[e.dataset.k]==="bad");e.classList.toggle("old",st[e.dataset.k]==="old")})};
 pg.onclick=e=>{const t=e.target.closest("[data-k]");if(!t)return;const [s,a,w]=t.dataset.k.split(":").map(Number);sheet(env,s,a,w,paint)};
 const hint=el("p","note","المس الكلمة لتسجيل خطأ فيها، أو المس رقم الآية لخطأ في الآية كلها. الأحمر: خطأ لم يُصحَّح. الخط الذهبي: صُحّح.");
 hint.style.cssText="max-width:760px;margin:0 auto 8px";
 sc.appendChild(hint);sc.appendChild(pg);ov.appendChild(top);ov.appendChild(sc);document.body.appendChild(ov);document.body.style.overflow="hidden";size(0);paint()}

/* رسم مبسط للكلمة في رسائل الواتساب، لأن خطوط الهاتف لا تعرض كل علامات رسم ورش */
const plain=t=>t.replace(/\u06D2/g,"ي").replace(/[^\u0621-\u063A\u0641-\u064A]/g,"");

function waText(env,name,list){
 const L=["السلام عليكم ورحمة الله وبركاته","مواضع تحتاج مراجعة عند الطالب "+name+" (رواية ورش):"];
 list.forEach(x=>L.push("• "+sname(x.s)+" "+x.a+(x.w<0?" (الآية كلها)":" «"+plain(x.x)+"»")+" — "+(TY[x.t]||x.t)));
 let tel=(env.get().tel||"").replace(/\D/g,"");if(tel.startsWith("00"))tel=tel.slice(2);else if(tel.startsWith("0"))tel="213"+tel.slice(1);
 return "https://wa.me/"+tel+"?text="+encodeURIComponent(L.join("\n"))}

/* خانة «المحفوظ» داخل ملف الطالب */
function box(root,name,env){
 css();root.textContent="";root.appendChild(el("p","note","جارٍ تحميل المصحف…"));
 load().then(()=>draw(root,name,env)).catch(()=>{root.textContent="";root.appendChild(el("p","note","تعذّر تحميل المصحف. تأكد من الإنترنت ومن رفع warsh.json و warsh.ttf."));root.appendChild(btn("إعادة المحاولة","btn alt",()=>box(root,name,env)))})}

function draw(root,name,env){
 root.textContent="";
 const cur=(env.get().mus||{}).cur||{f:[1,1],t:[1,7]};
 const pick=(label,val)=>{root.appendChild(el("small",null,label));const r=el("div","mus-sel"),s=el("select"),a=el("select");
  s.setAttribute("aria-label",label+": السورة");a.setAttribute("aria-label",label+": الآية");
  DATA.n.forEach((n,i)=>s.add(new Option((i+1)+". "+n,i+1)));
  const fill=v=>{a.textContent="";const c=DATA.a[s.value-1].length;for(let i=1;i<=c;i++)a.add(new Option("آية "+i,i));a.value=Math.min(v,c)};
  s.value=val[0];fill(val[1]);r.appendChild(s);r.appendChild(a);root.appendChild(r);
  return {s,a,fill,get:()=>[+s.value,+a.value],set:v=>{s.value=v[0];fill(v[1])}}};
 const f=pick("من",cur.f),t=pick("إلى",cur.t),msg=el("p","note","");
 f.s.onchange=()=>{f.fill(1);t.set([+f.s.value,DATA.a[f.s.value-1].length])};
 t.s.onchange=()=>t.fill(DATA.a[t.s.value-1].length);
 const show=c=>view(env,name,c,()=>draw(root,name,env));
 const go=btn("عرض المقطع","btn",()=>{const c={f:f.get(),t:t.get()};
  if(c.t[0]<c.f[0]||(c.t[0]===c.f[0]&&c.t[1]<c.f[1])){msg.textContent="نهاية المقطع قبل بدايته. صحّح «من» و«إلى».";return}
  msg.textContent="";const m=mus(env);if(JSON.stringify(m.cur)!==JSON.stringify(c)){m.cur=c;env.save()}show(c)});
 go.style.width="100%";root.appendChild(go);root.appendChild(msg);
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
   if(x.w>=0){const q=el("span",null,x.x);q.style.cssText="font-family:KFWarsh;font-size:22px";h.appendChild(q)}
   h.appendChild(document.createTextNode(" — "+(TY[x.t]||x.t)+" · "+dm(x.d)+(x.ok?" · صُحّح":"")));r.appendChild(h);
   const ac=el("div","acts");ac.appendChild(btn("عرض في المصحف","btn alt",()=>show({f:[x.s,x.a],t:[x.s,x.a]})));r.appendChild(ac);d.appendChild(r)})}
 root.appendChild(d)}

window.Mushaf={box};
})();
