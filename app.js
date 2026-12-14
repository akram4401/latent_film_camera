'use strict';
const $=s=>document.querySelector(s);
const D={gain:[1,1,1],lift:[0,0,0],gamma:1,chan:[.2,.2,.2],sat:1,mono:[.3,.59,.11],monoA:0,shadow:[0,0,0],high:[0,0,0],split:0,duoA:[0,0,0],duoB:[1,1,1],duo:0,fade:0,grain:.4,gc:.3,vig:.3,glow:.2,halo:[1,.4,.2],aber:.002};
const ST=[
{n:'Gold',iso:200,c:'#e9a42b',gain:[1.07,1,.88],lift:[.012,.006,0],sat:1.12,chan:[.3,.3,.3],shadow:[0,.03,.05],high:[.08,.03,-.06],split:1,fade:.025,grain:.45,vig:.35,glow:.3},
{n:'Chrome',iso:100,c:'#3c86c9',gain:[.97,1.02,1.08],sat:1.4,chan:[.5,.5,.5],grain:.15,gc:.2,vig:.25,glow:.08,aber:.001},
{n:'Cine',iso:500,c:'#1fa79e',gain:[.94,1,1.1],shadow:[-.03,.06,.08],high:[.1,.04,-.08],split:1.2,sat:1.05,chan:[.45,.45,.45],grain:.75,gc:.5,vig:.4,glow:.7,halo:[1,.3,.12]},
{n:'Sunday',iso:160,c:'#d9622b',gain:[1.08,.98,.84],lift:[.05,.035,.02],sat:.78,chan:[.1,.1,.1],fade:.09,grain:.55,gc:.4,vig:.5,glow:.35},
{n:'Instant',iso:600,c:'#ece6d6',gain:[1.03,.99,.93],lift:[.05,.05,.06],shadow:[0,.05,.04],split:.8,sat:.85,fade:.08,grain:.3,vig:.5,glow:.2,aber:.003},
{n:'Cross',iso:100,c:'#a43ba3',gain:[1.05,1.05,.9],chan:[.9,.3,-.4],sat:1.25,shadow:[.06,-.02,.1],high:[.05,.08,-.1],split:1.3,grain:.3,vig:.3},
{n:'Mono',iso:400,c:'#8d8d88',monoA:1,chan:[.4,.4,.4],grain:.8,gc:0,vig:.35,glow:.25},
{n:'Noir',iso:3200,c:'#d23b2a',monoA:1,mono:[.5,.42,.08],chan:[.8,.8,.8],gamma:1.1,grain:1.3,gc:0,vig:.55,glow:.35},
{n:'Sepia',iso:100,c:'#9b6a3c',monoA:1,duo:1,duoA:[.12,.07,.04],duoB:[1,.88,.65],chan:[.3,.3,.3],fade:.02,grain:.5,gc:0,vig:.5,glow:.15}];
const S={grain:1,vig:1,glow:1,date:true,leaks:true,dust:true,sound:true,frame:'none',stock:0,facing:'environment',...JSON.parse(localStorage.getItem('latent.s')||'{}')};
// Ensure default values for visual parameters
S.grain = S.grain !== undefined ? S.grain : 1;
S.vig = S.vig !== undefined ? S.vig : 1;
S.glow = S.glow !== undefined ? S.glow : 1;
const keep=()=>localStorage.setItem('latent.s',JSON.stringify(S));
const roll=JSON.parse(localStorage.getItem('latent.roll')||'{"n":1,"shot":0}');
const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}';
const FS=`precision highp float;varying vec2 v;uniform sampler2D T;
uniform vec2 cs,co;uniform vec3 gain,lift,chan,mono,shadow,high,duoA,duoB,halo;uniform vec4 lk1,lk2;
uniform float mir,asp,seed,ds,gamma,sat,monoA,split,duo,fade,grain,gc,vig,glow,aber,leak,dust;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 S(vec2 u){u.x=mix(u.x,1.-u.x,mir);return texture2D(T,co+u*cs).rgb;}
void main(){vec2 u=v,d=(u-.5)*aber;
vec3 c=vec3(S(u+d).r,S(u).g,S(u-d).b),g=vec3(0.);
for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 o=vec2(cos(a)/asp,sin(a));g+=max(S(u+o*.018)-.62,0.)+max(S(u+o*.045)-.62,0.);}
c+=g/16.*halo*glow*3.;
c=clamp(c*gain+lift,0.,1.);c=mix(c,c*c*(3.-2.*c),chan);c=pow(c,vec3(1./gamma));
float l=dot(c,vec3(.2126,.7152,.0722));
c=mix(vec3(l)+(c-l)*sat,vec3(dot(c,mono)),monoA);
l=clamp(dot(c,vec3(.2126,.7152,.0722)),0.,1.);
c+=shadow*(1.-l)*(1.-l)*split+high*l*l*split;
c=mix(c,mix(duoA,duoB,l),duo);c=fade+c*(1.-fade*1.3);
c*=1.-vig*smoothstep(.35,1.,length((u-.5)*vec2(asp,1.))*1.1);
if(leak>0.){vec3 k=vec3(1.,.35,.1)*exp(-pow(length((u-lk1.xy)*vec2(asp,1.))/lk1.z,2.))+vec3(1.,.72,.2)*exp(-pow(length((u-lk2.xy)*vec2(asp,1.))/lk2.z,2.));c=1.-(1.-c)*(1.-k*leak);}
vec2 gp=floor(u*vec2(asp,1.)*850.);
float n=(h(gp+seed)+h(gp+seed*1.3+7.)+h(gp+seed*.7+19.))/3.-.5;
vec3 nc=vec3(h(gp+seed+3.),h(gp+seed+5.),h(gp+seed+9.))-.5;
c+=(n*(1.-gc)+nc*gc)*grain*(1.-abs(l-.5)*1.2)*.55;
if(dust>0.){vec2 q=u*vec2(asp,1.)*70.,id=floor(q),f=fract(q)-.5;float hh=h(id+ds),r=.05+.1*h(id+ds+5.3);vec2 o=vec2(h(id+ds+1.7),h(id+ds+3.1))-.5;
c=mix(c,vec3(.92),step(.994,hh)*smoothstep(r,r*.3,length(f-o*.6))*.85);
c=mix(c,vec3(.9),step(.7,h(vec2(ds,2.)))*smoothstep(.0012,0.,abs(u.x-h(vec2(ds,1.))))*step(.4,h(vec2(floor(u.y*9.),ds)))*.5);}
gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
class R{constructor(c,kp){const g=this.g=c.getContext('webgl',{preserveDrawingBuffer:!!kp,antialias:false});
const mk=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw g.getShaderInfoLog(o);return o};
const pr=this.pr=g.createProgram();g.attachShader(pr,mk(g.VERTEX_SHADER,VS));g.attachShader(pr,mk(g.FRAGMENT_SHADER,FS));g.linkProgram(pr);g.useProgram(pr);
g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);
const l=g.getAttribLocation(pr,'p');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
g.bindTexture(g.TEXTURE_2D,g.createTexture());
[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]].forEach(([a,x])=>g.texParameteri(g.TEXTURE_2D,a,x));
g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);this.L={}}
up(e){const g=this.g;g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,e)}
draw(p,w,h){const g=this.g;g.viewport(0,0,w,h);for(const k in p){let l=this.L[k];if(l===undefined)l=this.L[k]=g.getUniformLocation(this.pr,k);if(!l)continue;const v=p[k];Array.isArray(v)?g['uniform'+v.length+'fv'](l,v):g.uniform1f(l,+v)}g.drawArrays(g.TRIANGLE_STRIP,0,4)}}

const vid=$('#vid'),cv=$('#cv'),ov=$('#ov'),vf=$('#vf');
let pv,cap,src=null,stream=null,ac=null,curAr=0,dirty=true,look;
try{pv=new R(cv);cap=new R(document.createElement('canvas'),true)}catch(e){$('#mt').textContent='WebGL is not available';}
const rnd=()=>Math.random();
function reroll(){look={ds:rnd()*90+1,amt:.25+rnd()*.4,a:[rnd()<.5?-.02:1.02,rnd(),.25+rnd()*.3,0],b:[rnd()<.5?-.02:1.02,rnd(),.2+rnd()*.25,0]}}reroll();
const dims=e=>[e.videoWidth||e.width,e.videoHeight||e.height];
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),1800)}

function params(cap_,w,h,t){const s={...D,...ST[S.stock]},ar=w>=h?1.5:1/1.5,va=w/h;
const cs=va>ar?[ar/va,1]:[1,va/ar],co=[(1-cs[0])/2,(1-cs[1])/2];
return{...s,grain:s.grain*S.grain,vig:s.vig*S.vig,glow:s.glow*S.glow,cs,co,mir:!cap_&&src.mirror?1:0,asp:ar,
seed:cap_?rnd()*90+1:Math.floor(t/42)%97+1,ds:look.ds,leak:S.leaks?look.amt:0,dust:S.dust?1:0,lk1:look.a,lk2:look.b}}

function fit(w,h){const ar=w>=h?1.5:1/1.5;if(ar===curAr&&!dirty)return;curAr=ar;dirty=false;
const b=$('#fd').getBoundingClientRect(),bw=b.width-24,bh=b.height-24;let W=bw,H=bw/ar;if(H>bh){H=bh;W=bh*ar}
vf.style.width=W+'px';vf.style.height=H+'px';const dpr=Math.min(devicePixelRatio||1,2),k=Math.min(1,1100/(Math.max(W,H)*dpr));
cv.width=ov.width=Math.round(W*dpr*k);cv.height=ov.height=Math.round(H*dpr*k);
const x=ov.getContext('2d');x.clearRect(0,0,ov.width,ov.height);if(S.date)stamp(x,0,0,ov.width,ov.height)}
new ResizeObserver(()=>dirty=true).observe($('#fd'));

function loop(t){if(src&&pv&&!document.hidden){const[w,h]=dims(src.el);if(w){fit(w,h);pv.up(src.el);pv.draw(params(false,w,h,t),cv.width,cv.height)}}requestAnimationFrame(loop)}

async function start(){stop();if(!navigator.mediaDevices?.getUserMedia){return msg('Camera not supported','This browser cannot open the camera. You can still edit a photo.')}
try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:S.facing,width:{ideal:1920},height:{ideal:1080}},audio:false});
vid.srcObject=stream;await vid.play();src={el:vid,mirror:S.facing==='user'};$('#msg').hidden=true}
catch(e){msg('Camera is off','Allow camera access in your browser to take photos.')}}
function stop(){stream?.getTracks().forEach(t=>t.stop());stream=null}
function msg(t,d){$('#mt').textContent=t;$('#md').textContent=d;$('#msg').hidden=false}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(stream)stop()}else if(!src||src.el===vid)start()});

function click(){if(!S.sound)return;try{ac=ac||new AudioContext();const sr=ac.sampleRate,b=ac.createBuffer(1,sr*.14,sr),d=b.getChannelData(0);
for(let i=0;i<d.length;i++){d[i]=(rnd()*2-1)*(Math.exp(-i/(sr*.007))+(i>sr*.06?.7*Math.exp(-(i-sr*.06)/(sr*.01)):0))}
const s=ac.createBufferSource(),g=ac.createGain();g.gain.value=.5;s.buffer=b;s.connect(g).connect(ac.destination);s.start()}catch(e){}}

const SG={0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg'};
function stamp(x,ox,oy,w,h){const d=new Date(),str="'"+String(d.getFullYear()).slice(2)+' '+(d.getMonth()+1)+' '+d.getDate();
const hh=Math.min(w,h)*.05,dw=hh*.55,t=hh*.15,gap=hh*.3,adv=c=>c===' '?dw*.8:c==="'"?t*2+gap:dw+gap;
let cx=ox+w-hh*.9-[...str].reduce((a,c)=>a+adv(c),0);const cy=oy+h-hh*2;
x.save();x.fillStyle='#ff8c2a';x.shadowColor='rgba(255,80,0,.85)';x.shadowBlur=hh*.4;
for(const c of str){if(c===' '){cx+=adv(c);continue}
if(c==="'"){x.fillRect(cx+t*.3,cy,t,hh*.28)}else{const r={a:[t*.5,0,dw-t,t],g:[t*.5,hh/2-t/2,dw-t,t],d:[t*.5,hh-t,dw-t,t],f:[0,t*.5,t,hh/2-t*.5],b:[dw-t,t*.5,t,hh/2-t*.5],e:[0,hh/2,t,hh/2-t*.5],c:[dw-t,hh/2,t,hh/2-t*.5]};
for(const k of SG[c]){const q=r[k];x.fillRect(cx+q[0],cy+q[1],q[2],q[3])}}cx+=adv(c)}x.restore()}

function compose(gc,w,h){if(!w||!h||w<=0||h<=0)return null;const L=Math.max(w,h),f=S.frame,pad=f==="none"?0:Math.round(L*(f==="polaroid"?.05:.04)),bot=f==="polaroid"?Math.round(L*.17):pad;
const c=document.createElement("canvas");c.width=Math.max(1,w+2*pad);c.height=Math.max(1,h+pad+bot);const x=c.getContext("2d");
x.fillStyle='#f1ece1';x.fillRect(0,0,c.width,c.height);x.drawImage(gc,pad,pad);if(S.date)stamp(x,pad,pad,w,h);return c}
const blob=(c,q)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));

const db=new Promise((ok,no)=>{const r=indexedDB.open('latent',1);r.onupgradeneeded=()=>r.result.createObjectStore('p',{keyPath:'id',autoIncrement:true});r.onsuccess=()=>ok(r.result);r.onerror=no});
const tx=async(m,f)=>{const d=await db;return new Promise((ok,no)=>{const t=d.transaction('p',m),r=f(t.objectStore('p'));t.oncomplete=()=>ok(r.result);t.onerror=no})};

async function shoot(){if(!src||!cap)return;const[w,h]=dims(src.el);if(!w)return;
click();navigator.vibrate?.(15);const fl=$('#flash');fl.classList.remove('go');void fl.offsetWidth;fl.classList.add('go');
const ar=w>=h?1.5:1/1.5,long=Math.min(2400,Math.max(w,h,1800)),cw=ar>=1?long:Math.round(long*ar),ch=ar>=1?Math.round(long/ar):long;
cap.g.canvas.width=cw;cap.g.canvas.height=ch;cap.up(src.el);cap.draw(params(true,w,h,0),cw,ch);
const out=compose(cap.g.canvas,cw,ch),th=document.createElement('canvas'),k=260/Math.max(out.width,out.height);
th.width=Math.round(out.width*k);th.height=Math.round(out.height*k);th.getContext('2d').drawImage(out,0,0,th.width,th.height);
const[b,tb]=await Promise.all([blob(out,.92),blob(th,.8)]);
await tx('readwrite',s=>s.add({b,tb,t:Date.now(),stock:ST[S.stock].n}));
if(roll.shot>=24){roll.n++;roll.shot=0;toast('Roll full. New roll loaded')}roll.shot++;localStorage.setItem('latent.roll',JSON.stringify(roll));
counter();reroll();lastThumb()}
const counter=()=>$('#shot').textContent=String(roll.shot).padStart(2,'0');
async function all(){return tx('readonly',s=>s.getAll())}
async function lastThumb(){const a=await all();const l=a[a.length-1];$('#bRoll').style.backgroundImage=l?`url(${URL.createObjectURL(l.tb)})`:''}

async function openGal(){const a=(await all()).reverse(),g=$('#grid');g.innerHTML='';$('#empty').hidden=a.length>0;
a.forEach(p=>{const b=document.createElement('button');b.style.backgroundImage=`url(${URL.createObjectURL(p.tb)})`;b.setAttribute('aria-label','Open photo');b.onclick=()=>openView(p);g.append(b)});$('#gal').hidden=false}
let cur=null;
function openView(p){cur=p;$('#vimg').src=URL.createObjectURL(p.b);$('#vDel').textContent='Delete';$('#view').hidden=false}
$('#vSave').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(cur.b);a.download=`latent-${cur.id}.jpg`;a.click()};
$('#vShare').onclick=async()=>{const f=new File([cur.b],`latent-${cur.id}.jpg`,{type:'image/jpeg'});
if(navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]})}catch(e){}else $('#vSave').click()};
$('#vDel').onclick=async e=>{if(e.target.textContent==='Delete'){e.target.textContent='Tap again to delete';return}
await tx('readwrite',s=>s.delete(cur.id));$('#view').hidden=true;openGal();lastThumb()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-close]');if(b)b.closest('aside').hidden=true});

function pickPhoto(){$('#file').click()}
$('#file').onchange=async e=>{const f=e.target.files[0];if(!f)return;const bm=await createImageBitmap(f),k=Math.min(1,2800/Math.max(bm.width,bm.height)),c=document.createElement('canvas');
c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);stop();src={el:c,mirror:false};$('#msg').hidden=true;$('#sheet').hidden=true;dirty=true;toast('Photo loaded. Press the shutter to develop it');e.target.value=''};
$('#bPick').onclick=$('#bPick2').onclick=pickPhoto;$('#bAllow').onclick=start;

const strip=$('#stocks');
ST.forEach((s,i)=>{const b=document.createElement('button');b.className='can';b.style.setProperty('--c',s.c);b.setAttribute('aria-label',`${s.n} ISO ${s.iso}`);
b.innerHTML=`<span class="band">${s.n}</span><small>${s.iso}</small>`;b.onclick=()=>pick(i);strip.append(b)});
function pick(i){S.stock=i;keep();[...strip.children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i));strip.children[i].scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'});
$('#sName').textContent=ST[i].n;$('#sIso').textContent='ISO '+ST[i].iso}
document.querySelectorAll('[data-k]').forEach(el=>{const k=el.dataset.k,c=el.type==='checkbox';c?el.checked=S[k]:el.value=S[k];
el.oninput=()=>{S[k]=c?el.checked:el.type==='range'?+el.value:el.value;keep();dirty=true}});
$('#bSet').onclick=()=>$('#sheet').hidden=false;$('#bRoll').onclick=openGal;$('#shutter').onclick=shoot;
$('#bFlip').onclick=()=>{S.facing=S.facing==='user'?'environment':'user';keep();start()};
addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===document.body){e.preventDefault();shoot()}});
pick(S.stock);counter();lastThumb();start();requestAnimationFrame(loop);
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js'));
