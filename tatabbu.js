/* تتبع التلاوة بالمايك. المحرك من مشروع Talqin برخصة AGPL-3.0: https://github.com/TalqinApp */
(()=>{
const APP="https://cdn.jsdelivr.net/gh/TalqinApp/talqin-app@99f31f91d5c36425335e86ec7609bb7205308bea/web/ear/",
DATA="https://cdn.jsdelivr.net/gh/TalqinApp/talqin-api@654c7b19186a5e82ab5b61fa74a0e7870fd877be/data/warsh/core/",
HF="https://huggingface.co/TalqinApp/talqin-zipformer-warsh/resolve/v1.1/";
let Q,key=[],W=null,ready=false,status="",session=0,on=false,ac,mic,node,who=null,marks={},cur=null,front=null,found=null,heard=null,bars=[],opt={},micP=null,want=false,ended=false,wait=0;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const where=i=>"سورة "+Q.surahs[Q.words[i][1]-1][1].trim()+(Q.words[i][2]?"، آية "+Q.words[i][2]:"");
const say=t=>{status=t;draw()};
function draw(){bars=bars.filter(b=>b.root.isConnected);bars.forEach(b=>b.draw())}
function paint(pg){pg.querySelectorAll("[data-o]").forEach(e=>{const k=e.dataset.o,m=marks[k];
  e.style.outline=k===cur?"2px solid #2f7fd8":"";
  if(m&&!e.style.background)e.style.background=m==="sk"?"#ff9f1a66":"#3fae5a40"})}
function repaint(){document.querySelectorAll(".mus-pg").forEach(p=>p.paint&&p.paint())}
function reset(){marks={};cur=front=found=heard=null;repaint()}
async function load(){
  if(W)return;say("جارٍ التحميل…");
  try{
    const get=async f=>{const r=await fetch(DATA+f);if(!r.ok)throw Error(f);return r.text()};
    W=1;const[q,sounds]=await Promise.all([get("quran.json"),get("sounds.json")]);Q=JSON.parse(q);
    let n=0,last="";key=Q.words.map(w=>{const a=w[1]+":"+w[2];if(a!==last){last=a;n=0}return w[2]?a+":"+n++:null});
    W=new Worker(URL.createObjectURL(new Blob([`importScripts("${APP}worker.js")`],{type:"text/javascript"})));
    W.onerror=()=>fail("تعذّر تشغيل المحرك.");
    W.onmessage=({data:d})=>{
      if(d.type==="progress")say("تنزيل النموذج (مرة واحدة): "+(d.loaded/1048576).toFixed(0)+" ميغا");
      else if(d.type==="ready"){ready=true;say("جاهز");if(want)run()}
      else if(d.type==="error")fail("خطأ: "+d.message);
      else if(d.type==="out"&&d.session===session){JSON.parse(d.json).forEach(apply);repaint()}
    };
    W.postMessage({type:"init",base:APP+"sherpa-onnx/",model:[HF+"model.int8.onnx"],tokens:[HF+"tokens.txt"],version:"v1.1",sounds,sura:Q.words.map(w=>w[1]),ayah:Q.words.map(w=>w[2])});
  }catch(e){fail("تعذّر التحميل، تأكد من الإنترنت.")}
}
function fail(t){stop();if(W&&W.terminate)W.terminate();W=null;ready=false;say(t)}
function apply(m){
  if(m.elsewhere){say("⚠️ يبدو أنه يقرأ الآن من "+where(m.elsewhere.w0));return}
  const r=m.said||(m.words&&m.words.length?[m.words[0].w,m.words[m.words.length-1].w]:null),set=(i,v)=>{if(key[i])marks[key[i]]=v};
  if(r){
    const[x,y]=r;
    if(found===null){found=x;heard=y;if(!opt.c)say("📍 "+where(x))}
    if(front!==null&&x>front+1){let n=0;for(let i=front+1;i<x;i++)if(key[i]&&!marks[key[i]]){set(i,"sk");n++}if(n)say("⚠️ قفز إلى الأمام، الكلمات المتروكة: "+n)}
    else if(front!==null&&y<front-3)say("⚠️ رجع إلى موضع سابق");
    if(x===y&&key[x])delete marks[key[x]];
    for(let i=x;i<=y;i++)if(key[i]&&marks[key[i]]!=="sk")set(i,"ok");
    front=front===null?y:Math.max(front,y);heard=y;
  }
  (m.skipped||[]).forEach(i=>set(i,"sk"));
  const p=m.type==="interim"&&m.word!=null?m.word:null;
  if(p!==null){const[,s,a]=Q.words[p];cur=key[p];document.querySelectorAll(".mus-pg").forEach(g=>g.showAt&&g.showAt(s,Math.max(1,a)))}
}
/* تُستدعى داخل الضغطة نفسها، لأن الآيفون لا يفتح المايك إلا بها */
function arm(){
  off();
  ac=new(window.AudioContext||window.webkitAudioContext)();ac.resume();
  micP=navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:true}});
  micP.catch(()=>{});
}
async function start(){
  ended=false;
  if(!micP)arm();
  const p=micP;let m;
  try{m=await p}catch(e){off();say("تعذّر فتح المايك: اسمح به من إعدادات المتصفح.");return}
  if(p!==micP){m.getTracks().forEach(t=>t.stop());return}
  mic=m;want=true;
  if(ready)run();else{draw();load()}
}
/* يغلق المايك ولو لم يبدأ التتبع بعد */
function off(){
  want=false;clearTimeout(wait);
  if(micP){micP.then(m=>m.getTracks().forEach(t=>t.stop()),()=>{});micP=null}
  if(node){node.onaudioprocess=null;node.disconnect();node=null}
  if(ac){ac.close();ac=null}
}
function run(){
  want=false;
  if(!bars.some(b=>b.root.isConnected&&b.who===who)){off();return}
  reset();
  let word=null,within=null;const c=opt.c;
  if(c){ /* البحث داخل سور المقطع، والبدء من أوله */
    const f=Q.words.findIndex(w=>w[1]===c.f[0]),s=Q.words.findIndex(w=>w[1]===c.f[0]&&w[2]===c.f[1]);
    let l=f;while(l+1<Q.words.length&&Q.words[l+1][1]<=c.t[0])l++;word=s;within=[f,l]}
  W.postMessage({data:0,type:"start",session:++session,word,within,opts:{find:true,jumps:true,pieces:true,places:false}});
  const src=ac.createMediaStreamSource(mic),step=ac.sampleRate/16000,me=bars[bars.length-1];
  let inp=[],pos=0,out=[];
  node=ac.createScriptProcessor(4096,1,1);
  node.onaudioprocess=ev=>{
    /* إغلاق البطاقة يوقف المايك */
    if(!bars.some(b=>b.root.isConnected&&b.who===who)){stop();return}
    for(const v of ev.inputBuffer.getChannelData(0))inp.push(v);
    while(pos+step<=inp.length){
      let a=Math.floor(pos),b=Math.max(a+1,Math.floor(pos+step)),s=0;for(let i=a;i<b;i++)s+=inp[i];
      out.push(s/(b-a));pos+=step;
      if(out.length===1600){const pcm=Float32Array.from(out);out=[];W.postMessage({type:"audio",pcm},[pcm.buffer])}
    }
    const d=Math.floor(pos);inp=inp.slice(d);pos-=d;
  };
  src.connect(node);node.connect(ac.destination);on=true;say("أسمع…");
  wait=setTimeout(()=>{if(on&&found===null)say("⚠️ لم أتعرّف على القراءة. قرّب الهاتف أو اضغط «يدوي».")},12000);
}
function stop(){
  const was=on;on=false;off();
  if(was){W.postMessage({type:"stop"});cur=null;status="متوقف";repaint()}
  draw();
}
function bar(root,o){
  who=o.who;opt=o;marks={};cur=front=found=heard=null;bars=[];ended=false;
  const box=el("div");box.style.cssText="margin:4px 0;text-align:center";root.appendChild(box);
  const btn=(row,t,c,f)=>{const x=el("button",c,t);x.type="button";x.style.flex="1";x.onclick=f;row.appendChild(x)};
  const b={root:box,who:o.who,draw(){
    box.textContent="";
    /* دون مقطع: الشيخ يعتمد ما سُمع */
    if(ended&&found!==null){const a=Q.words[found],z=Q.words[heard],ok=el("button","btn","اعتمد: "+where(found)+" ← "+where(heard));ok.type="button";ok.style.cssText="width:100%;margin-bottom:6px";
      ok.onclick=()=>{let f=[a[1],Math.max(1,a[2])],t=[z[1],Math.max(1,z[2])];if(t[0]<f[0]||(t[0]===f[0]&&t[1]<f[1]))t=f;o.accept({f,t})};box.appendChild(ok)}
    const row=el("div");row.style.cssText="display:flex;gap:8px";box.appendChild(row);
    if(on||want){
      btn(row,"إنهاء","btn",()=>{ended=true;stop();if(found===null)say("لم أتعرّف على شيء.")});
      btn(row,"يدوي","btn alt",()=>{ended=false;stop();say("يدوي: تابع في المصحف والمس موضع الخطأ.")});
    }else{
      btn(row,found===null?"استماع":"استماع من جديد","btn alt",()=>{arm();start()});
      btn(row,"العودة إلى البطاقة","btn alt",()=>o.back());
    }
    box.appendChild(el("p","note",status+" · يكشف المتروك والقفز فقط، لا خطأ الكلمة أو الحركة."));
  }};
  bars.push(b);b.draw();if(o.auto)start();
}
window.Tatabbu={bar,paint,arm,stop(){stop();reset();status=ready?"جاهز":""}};
})();
