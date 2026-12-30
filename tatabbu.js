/* تتبع التلاوة بالمايك. المحرك من مشروع Talqin برخصة AGPL-3.0: https://github.com/TalqinApp */
(()=>{
const APP="https://cdn.jsdelivr.net/gh/TalqinApp/talqin-app@99f31f91d5c36425335e86ec7609bb7205308bea/web/ear/",
DATA="https://cdn.jsdelivr.net/gh/TalqinApp/talqin-api@654c7b19186a5e82ab5b61fa74a0e7870fd877be/data/warsh/core/",
HF="https://huggingface.co/TalqinApp/talqin-zipformer-warsh/resolve/v1.1/";
let Q,key=[],W=null,ready=false,status="",session=0,on=false,ac,mic,node,who=null,marks={},cur=null,front=null,found=null,heard=null,bars=[],opt={};
const enabled=()=>{try{return localStorage.getItem("hq_mic")==="1"}catch(e){return false}};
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
      else if(d.type==="ready"){ready=true;say("جاهز")}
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
async function start(){
  try{
    ac=new(window.AudioContext||window.webkitAudioContext)();ac.resume();
    mic=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:true}});
  }catch(e){say("تعذّر فتح المايك: اسمح به من إعدادات المتصفح.");return}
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
}
function stop(){
  if(!on)return;on=false;node.onaudioprocess=null;node.disconnect();mic.getTracks().forEach(t=>t.stop());ac.close();
  W.postMessage({type:"stop"});cur=null;say("متوقف");repaint();
}
function bar(root,o){
  if(o.who!==who){stop();who=o.who;marks={};cur=front=found=heard=null}
  const box=el("div");box.style.cssText="margin:4px 0;text-align:center";root.appendChild(box);
  const b={root:box,who:o.who,draw(){
    box.textContent="";const lab=el("label"),ch=el("input");ch.type="checkbox";ch.checked=enabled();ch.style.width="auto";
    lab.appendChild(ch);lab.appendChild(document.createTextNode(" تتبع بالمايك (تجريبي)"));box.appendChild(lab);
    ch.onchange=()=>{try{localStorage.setItem("hq_mic",ch.checked?"1":"0")}catch(e){}if(ch.checked){opt=o;load();draw()}else{stop();reset();draw()}};
    if(!ch.checked)return;
    const go=el("button","btn",on?"أوقف":"استماع");go.type="button";go.disabled=!ready;go.style.marginInlineStart="8px";
    go.onclick=()=>{if(on)stop();else{opt=o;start()}};box.appendChild(go);
    box.appendChild(el("p","note",status+" · يكشف المتروك والقفز فقط، لا خطأ الكلمة أو الحركة."));
    /* دون مقطع: الشيخ يعتمد ما سُمع */
    if(o.accept&&found!==null){const a=Q.words[found],z=Q.words[heard],ok=el("button","btn alt","اعتمد المقطع: "+where(found)+" ← "+where(heard));ok.type="button";
      ok.onclick=()=>{stop();let f=[a[1],Math.max(1,a[2])],t=[z[1],Math.max(1,z[2])];if(t[0]<f[0]||(t[0]===f[0]&&t[1]<f[1]))t=f;o.accept({f,t})};box.appendChild(ok)}
  }};
  bars.push(b);b.draw();if(enabled()&&!W){opt=o;load()}
}
window.Tatabbu={bar,paint,stop(){stop();reset();status=ready?"جاهز":status}};
})();
