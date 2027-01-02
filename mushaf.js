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
.mus-sc{flex:1;min-height:0;display:flex;flex-direction:column;padding:6px 8px calc(6px + env(safe-area-inset-bottom,0px))}
.mus-pg{flex:1;min-height:0;width:100%;max-width:560px;margin:0 auto;display:flex;flex-direction:column;font-family:KFWarsh;font-size:var(--mfs,20px);line-height:2.1;text-align:justify;touch-action:pan-y pinch-zoom;user-select:none;-webkit-user-select:none}
.mus-leaf{flex:1;min-height:0;display:flex;flex-direction:column;background:var(--card);border:3px double var(--gold);border-radius:8px;padding:5px 8px}
.mus-ph{display:flex;justify-content:space-between;font:600 12.5px/1.4 "IBM Plex Sans Arabic",sans-serif;color:var(--mute);border-bottom:1px solid var(--line);padding-bottom:3px}
.mus-bd{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;justify-content:center}
.mus-pn{font:600 13px/1.4 "IBM Plex Sans Arabic",sans-serif;text-align:center;color:var(--mute);border-top:1px solid var(--line);padding-top:3px}
.mus-nav{display:flex;gap:8px;align-items:center;justify-content:space-between;padding-top:6px;font:600 12.5px/1.4 "IBM Plex Sans Arabic",sans-serif}
.mus-nav .btn{min-width:0;padding:7px 14px;font-size:13px}.mus-nav small{color:var(--mute)}
.mus-tx{text-align-last:center}
.mus-out{opacity:.4}
.mus-h{font:700 13px/1.4 "IBM Plex Sans Arabic",sans-serif;text-align:center;border:1px solid var(--gold);border-radius:8px;padding:2px;margin:3px 0;color:var(--accent)}
.mus-bs{text-align:center}
.mus-w{cursor:pointer;border-radius:6px;padding:0 1px}
.mus-n{cursor:pointer;color:var(--gold);border-radius:8px;padding:0 3px}
.mus-t{color:#fff;border:0}
.mus-ty .mus-t,.mus-ty .btn{padding:14px 8px}
.mus-lg{display:flex;gap:14px;justify-content:center;font-size:12px;margin:2px 0 6px}
.mus-lg span{border-bottom:3px solid}
.mus-bar{display:flex;gap:6px;align-items:center}
.mus-bar small{flex:1;color:var(--mute)}
.mus-bar .btn{padding:6px 9px;font-size:12.5px;min-width:0}
.mus-in{height:76vh;height:76dvh;min-height:420px;display:flex;flex-direction:column}
.mus-sh{position:fixed;inset:0;z-index:9100;background:rgba(0,0,0,.4);display:flex;align-items:flex-end;justify-content:center}
.mus-bx{background:var(--card);width:100%;max-width:430px;max-height:80vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px))}
.mus-wd{font-family:KFWarsh;font-size:30px;text-align:center;line-height:2}
.mus-ty{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}
.mus-er{border-top:1px solid var(--line);padding:8px 0;font-size:14px}
.mus-er .acts{margin-top:6px}.mus-er .btn{min-width:0;padding:6px 10px;font-size:13px}
.mus-sel{display:grid;grid-template-columns:2fr 1fr;gap:8px;margin:4px 0 8px}
.mus-sel select{width:100%;min-width:0}
`;document.head.appendChild(s)}

/* الاختبار: التردد يبدأ مؤقت 30 ثانية. إن أوقفه الشيخ بقي ترددًا، وإن انتهى صار خطأ إعراب */
const TMR=new Map();
function timer(env,id){
 let bx=document.getElementById("musTmr");
 if(!bx){bx=el("div");bx.id="musTmr";bx.style.cssText="position:fixed;z-index:9050;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom,0px));display:flex;flex-wrap:wrap;justify-content:center;gap:10px;pointer-events:none";document.body.appendChild(bx)}
 const end=Date.now()+30000,live=()=>{const x=mus(env).e[id];return x&&x.t==="r"&&!x.ok?x:null};
 const round="width:148px;height:148px;border-radius:50%;border:0;padding:9px;box-shadow:0 6px 20px rgba(0,0,0,.28);pointer-events:auto;font-family:inherit";
 const dial=el("button");dial.type="button";dial.style.cssText=round+";cursor:pointer";
 const face=el("span"),num=el("b"),cap=el("span",null,"إيقاف");
 face.style.cssText="display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;border-radius:50%;background:var(--card);color:var(--ink)";
 num.style.cssText="font-size:52px;line-height:1.1";cap.style.cssText="font-size:18px;font-weight:700";
 face.appendChild(num);face.appendChild(cap);dial.appendChild(face);
 const off=()=>{clearInterval(iv);TMR.delete(id);dial.remove()};
 const tick=()=>{const x=live(),ms=end-Date.now();
  if(!x)return off();
  if(ms>0){num.textContent=Math.ceil(ms/1000);dial.style.background="conic-gradient("+CLR.r+" "+ms/30000*360+"deg,var(--line) 0)";dial.setAttribute("aria-label","إيقاف مؤقت التردد، بقي "+Math.ceil(ms/1000)+" ثانية");return}
  off();x.t="m";env.save();document.querySelectorAll(".mus-pg").forEach(p=>p.paint());
  const m=el("div",null,"انتهت المدة: خطأ إعراب");m.style.cssText=round+";display:flex;align-items:center;justify-content:center;text-align:center;font-weight:700;font-size:16px;color:#fff;background:"+CLR.m;bx.appendChild(m);setTimeout(()=>m.remove(),3000)};
 dial.onclick=off;bx.appendChild(dial);
 const iv=setInterval(tick,250);TMR.set(id,off);tick()}
const stopTimers=()=>TMR.forEach(off=>off());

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
  mus(env).e[id]={s,a,w,x:w<0?"":words(s,a)[w],t,d:env.day(),k:env.key()};here.filter(x=>!x.ok).forEach(x=>delete mus(env).e[x.id]);env.save();close();done();if(t==="r"&&env.key()==="exam")timer(env,id)});b.style.background=CLR[t];g.appendChild(b)});
 g.appendChild(btn("إلغاء","btn alt",close));
 bx.appendChild(g);document.body.appendChild(o)}

/* صفحات مصحف المدينة برواية ورش (مجمع الملك فهد): رقم أول آية في كل صفحة (العدّ من الفاتحة، يبدأ من 0) وجزؤها.
   الآية الممتدة على صفحتين تُعرض كاملة في الأولى. */
const PS=[0,7,11,22,30,35,43,54,63,67,75,82,89,94,99,107,111,118,125,132,140,147,151,159,169,175,182,187,192,196,202,207,215,220,224,229,235,238,242,250,253,257,262,265,270,275,280,287,288,292,301,307,314,321,329,337,343,352,361,368,374,382,392,400,407,413,424,432,440,445,449,457,465,472,478,486,492,498,503,506,511,515,518,525,529,536,542,550,556,565,570,577,582,585,592,596,604,612,618,625,631,638,645,653,661,666,670,673,677,681,686,692,700,705,710,714,719,726,733,739,746,752,759,764,772,777,782,789,798,808,817,825,834,842,849,857,863,871,880,884,891,900,908,914,920,927,932,936,941,947,956,966,977,984,991,998,1006,1012,1022,1028,1036,1042,1050,1059,1075,1085,1093,1099,1105,1111,1115,1119,1126,1134,1143,1151,1162,1170,1178,1187,1195,1202,1208,1215,1224,1232,1238,1244,1251,1258,1264,1269,1274,1278,1285,1292,1299,1306,1311,1318,1325,1332,1338,1345,1350,1356,1361,1368,1374,1382,1388,1393,1401,1410,1421,1429,1438,1446,1456,1465,1474,1482,1489,1496,1505,1514,1522,1530,1538,1547,1557,1565,1574,1585,1594,1602,1612,1620,1628,1635,1641,1650,1661,1667,1676,1684,1693,1701,1709,1715,1723,1729,1738,1744,1752,1760,1766,1774,1779,1788,1797,1807,1822,1838,1858,1877,1897,1912,1920,1932,1940,1948,1960,1970,1978,1985,1993,1999,2008,2016,2024,2034,2041,2051,2061,2072,2083,2092,2100,2109,2120,2130,2138,2148,2159,2164,2171,2178,2188,2196,2204,2217,2226,2237,2249,2259,2273,2286,2300,2313,2326,2345,2359,2384,2398,2411,2423,2434,2444,2458,2471,2482,2492,2506,2517,2526,2539,2553,2562,2571,2582,2593,2598,2608,2614,2621,2629,2637,2646,2655,2663,2669,2686,2696,2711,2729,2744,2759,2774,2788,2798,2808,2815,2819,2824,2830,2839,2844,2847,2852,2861,2870,2882,2893,2905,2917,2927,2945,2965,2987,3010,3038,3063,3086,3110,3133,3153,3166,3175,3189,3199,3210,3218,3231,3243,3252,3260,3268,3276,3283,3291,3298,3307,3318,3325,3332,3341,3349,3358,3366,3374,3381,3388,3399,3409,3419,3428,3436,3445,3454,3464,3474,3482,3491,3497,3508,3517,3527,3533,3542,3549,3557,3562,3570,3577,3581,3589,3600,3607,3614,3622,3631,3639,3648,3657,3665,3672,3684,3692,3699,3711,3726,3739,3753,3769,3782,3806,3833,3858,3884,3908,3935,3964,3979,3989,4005,4024,4046,4056,4061,4070,4080,4087,4094,4103,4114,4121,4128,4137,4147,4155,4162,4171,4180,4188,4198,4206,4216,4225,4234,4243,4251,4259,4267,4272,4279,4288,4300,4307,4318,4330,4341,4355,4369,4382,4398,4415,4435,4454,4466,4475,4485,4494,4503,4509,4517,4524,4536,4544,4554,4563,4572,4578,4586,4591,4596,4603,4610,4625,4645,4661,4685,4706,4727,4744,4762,4788,4805,4829,4850,4872,4894,4918,4946,4973,5008,5034,5057,5065,5071,5077,5082,5088,5093,5102,5106,5112,5119,5127,5132,5138,5145,5154,5162,5169,5176,5185,5194,5199,5206,5213,5218,5231,5245,5265,5291,5308,5336,5363,5393,5407,5427,5440,5455,5472,5491,5519,5546,5572,5592,5617,5648,5678,5704,5733,5773,5804,5827,5856,5883,5906,5933,5964,5992,6018,6044,6069,6095,6113,6130,6154,6171,6185,6199];
const JZ=[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,17,17,17,17,17,17,17,17,17,17,17,17,17,17,17,17,17,17,17,17,18,18,18,18,18,18,18,18,18,18,18,18,18,18,18,18,18,18,18,18,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,23,23,23,23,23,23,23,23,23,23,23,23,23,23,23,23,23,23,23,23,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,29,29,29,29,29,29,29,29,29,29,29,29,29,29,29,29,29,29,29,29,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30];
let FLAT=null;
const flat=()=>{if(!FLAT){FLAT=[];DATA.a.forEach((x,i)=>x.forEach((_,j)=>FLAT.push([i+1,j+1])))}return FLAT};
const pageOf=(s,a)=>{let i=a-1;for(let k=0;k<s-1;k++)i+=DATA.a[k].length;let p=PS.length-1;while(PS[p]>i)p--;return p};

/* صفحة واحدة كاملة تملأ المكان دون تمرير، وتُقلَّب بالسحب يمينًا ويسارًا أو بالزرين */
function page(env,c,key){
 const pg=el("div","mus-pg"),hold=el("div"),nav=el("div","mus-nav"),num=el("small");
 hold.style.cssText="flex:1;min-height:0;display:flex;flex-direction:column";
 /* البسملة بالرسم نفسه، مأخوذة من الآية 30 من سورة النمل */
 const n30=DATA.a[26][29],bs=n30.slice(n30.indexOf("بِسْمِ"),n30.lastIndexOf("\u00a0"));
 const lt=(x,y)=>x[0]<y[0]||(x[0]===y[0]&&x[1]<y[1]),all=flat();
 const start=pageOf(c.f[0],c.f[1]);
 let cur=POS[key]!=null?POS[key]:start,inner=null,body=null,size="";
 /* أكبر حجم خط تتسع معه الصفحة كلها */
 const fit=()=>{if(!body||!body.clientHeight)return;
  let lo=8,hi=44;
  while(hi-lo>.5){const m=(lo+hi)/2;pg.style.setProperty("--mfs",m+"px");
   if(inner.offsetHeight<=body.clientHeight&&body.scrollWidth<=body.clientWidth)lo=m;else hi=m}
  pg.style.setProperty("--mfs",lo+"px")};
 const draw=()=>{
  const p=cur,list=all.slice(PS[p],p+1<PS.length?PS[p+1]:all.length),leaf=el("div","mus-leaf");
  /* ما خارج المقطع باهت في الصفحات التي فيها المقطع فقط */
  const inR=([s,a])=>!lt([s,a],c.f)&&!lt(c.t,[s,a]),dim=list.some(inR);
  const head=el("div","mus-ph");head.appendChild(el("span",null,"سورة "+sname(list[0][0])));head.appendChild(el("span",null,"الجزء "+AR(JZ[p])));leaf.appendChild(head);
  body=el("div","mus-bd");inner=el("div");body.appendChild(inner);leaf.appendChild(body);
  let block=null;
  list.forEach(([s,a])=>{
   const out=dim&&!inR([s,a]);
   if(a===1){block=null;inner.appendChild(el("div","mus-h","سورة "+sname(s)));
    if(s!==1&&s!==9){const b=el("div","mus-bs");bs.split(/[\s\u00a0]+/).filter(Boolean).forEach(t=>{glyphs(b,t);b.appendChild(document.createTextNode(" "))});inner.appendChild(b)}}
   if(!block){block=el("div","mus-tx");inner.appendChild(block)}
   const put=n=>{if(out)n.classList.add("mus-out");block.appendChild(n);block.appendChild(document.createTextNode(" "))};
   let o=0;words(s,a).forEach((t,i)=>{const mark=t==="۞",sp=glyphs(el("span",mark?"mus-m":"mus-w"),t);if(!mark){sp.dataset.k=s+":"+a+":"+i;sp.dataset.o=s+":"+a+":"+o++}put(sp)});
   const nm=glyphs(el("span","mus-n"),AR(a));nm.dataset.k=s+":"+a+":-1";put(nm)});
  leaf.appendChild(el("div","mus-pn",AR(p+1)));
  hold.textContent="";hold.appendChild(leaf);
  num.textContent="صفحة "+(p+1)+" من "+PS.length;prev.disabled=p===0;next.disabled=p===PS.length-1;
  pg.paint();fit()};
 const go=d=>{const n=Math.min(PS.length-1,Math.max(0,cur+d));if(n===cur)return;cur=POS[key]=n;draw()};
 const prev=btn("› السابقة","btn alt",()=>go(-1)),next=btn("التالية ‹","btn alt",()=>go(1));
 [prev,num,next].forEach(x=>nav.appendChild(x));pg.appendChild(hold);pg.appendChild(nav);
 pg.paint=()=>{const st={},old={};errs(env).forEach(x=>{const k=x.s+":"+x.a+":"+x.w;if(x.ok)old[k]=x.t;else st[k]=x.t});
  pg.querySelectorAll("[data-k]").forEach(e=>{const k=e.dataset.k,t=st[k];e.style.background=t?CLR[t]+"40":"";e.style.boxShadow=t||old[k]?"inset 0 -3px 0 "+CLR[t||old[k]]:""});if(window.Tatabbu)Tatabbu.paint(pg)};
  pg.showAt=(s,a)=>{const n=pageOf(s,a);if(n!==cur){cur=POS[key]=n;draw()}};
 /* السحب: من اليسار إلى اليمين للصفحة التالية كتقليب المصحف، والعكس للسابقة */
 let x0=null,y0=0,swiped=false;
 pg.addEventListener("pointerdown",e=>{x0=e.clientX;y0=e.clientY;swiped=false});
 pg.addEventListener("pointermove",e=>{if(x0===null)return;const dx=e.clientX-x0,dy=e.clientY-y0;
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){x0=null;swiped=true;go(dx>0?1:-1)}});
 ["pointerup","pointercancel"].forEach(n=>pg.addEventListener(n,()=>{x0=null}));
 pg.onclick=e=>{if(swiped){swiped=false;return}const t=e.target.closest("[data-k]");if(!t)return;const [s,a,w]=t.dataset.k.split(":").map(Number);sheet(env,s,a,w,()=>document.querySelectorAll(".mus-pg").forEach(p=>p.paint()))};
 /* يعيد القياس عند ظهور الصندوق أو تدوير الهاتف */
 if(window.ResizeObserver)new ResizeObserver(()=>{const k=hold.clientWidth+"x"+hold.clientHeight;if(k!==size){size=k;fit()}}).observe(hold);
 draw();pg.fit=fit;return pg}

function legend(){const d=el("div","mus-lg");NEW.forEach(t=>{const i=el("span",null,TY[t]);i.style.borderColor=CLR[t];d.appendChild(i)});return d}

/* عرض المقطع وحده */
function view(env,name,c,onClose,mic){
 css();const ov=el("div","mus-ov"),top=el("div","mus-top"),sc=el("div","mus-sc"),pg=page(env,c,"v"+name+JSON.stringify(c));
 ov.setAttribute("role","dialog");ov.setAttribute("aria-modal","true");
 const ti=el("div");ti.style.minWidth="0";ti.appendChild(el("b",null,name));ti.appendChild(el("small",null,(mic?"التسميع":rangeTxt(c))+" · ورش"));
 top.appendChild(ti);top.appendChild(btn("إغلاق","btn",()=>{ov.remove();document.body.style.overflow="";if(mic)Tatabbu.stop();if(onClose)onClose()}));
 if(mic)Tatabbu.bar(sc,mic);sc.appendChild(legend());sc.appendChild(pg);ov.appendChild(top);ov.appendChild(sc);document.body.appendChild(ov);document.body.style.overflow="hidden";pg.fit()}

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
  const bar=el("div","mus-bar"),key=name+(env.slot||"")+JSON.stringify(c),pg=page(env,c,key),sc=el("div","mus-in");
  bar.appendChild(el("small",null,rangeTxt(c)));
  bar.appendChild(btn("تغيير المقطع","btn alt",()=>{if(edit.firstChild)edit.textContent="";else chooser(edit,env,c,"اعتماد المقطع",()=>{env.fresh=true;run()})}));
  bar.appendChild(btn("ملء الشاشة","btn alt",()=>{POS["v"+name+JSON.stringify(c)]=POS[key];view(env,/^exam/.test(name)?"الاختبار":name,c,run)}));
  sc.appendChild(pg);
  [bar,edit,legend(),sc].forEach(x=>root.appendChild(x));pg.fit()};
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

/* الاستماع التلقائي: ملء الشاشة مباشرة */
function listen(name,env){
 Tatabbu.arm();css();
 load().then(()=>{
  const n=s=>DATA.a[s-1].length,L=env.list,saved=(env.get().mus||{})[env.slot];
  /* لا يُقيَّد البحث بمقطع؛ المقطع السابق لفتح صفحته فقط */
  const prev=L.length?[+L[0].s,+L[0].a||1]:saved?saved.f:null;
  let ov;
  const close=()=>{document.body.style.overflow="";ov.remove();Tatabbu.stop()};
  const mic={who:name+env.slot,c:null,auto:true,back:close,accept:x=>{mus(env)[env.slot]=x;env.save();const P=[];for(let s=x.f[0];s<=x.t[0];s++)P.push({s,a:String(s===x.f[0]?x.f[1]:1),b:String(s===x.t[0]?x.t[1]:n(s))});
   close();env.picked(P)}};
  view(env,name,{f:[1,1],t:[114,n(114)]},null,mic);ov=document.body.lastElementChild;
  if(prev)ov.querySelector(".mus-pg").showAt(prev[0],prev[1]);
 }).catch(()=>{Tatabbu.stop();alert("تعذّر تحميل المصحف. تأكد من الإنترنت.")})}
window.Mushaf={box,inline,listen,stopTimers,word:glyphs};
})();
