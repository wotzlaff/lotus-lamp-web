const SVC='0000fff0-0000-1000-8000-00805f9b34fb',WR='0000fff3-0000-1000-8000-00805f9b34fb',NT='0000fff4-0000-1000-8000-00805f9b34fb';
const KEY=[0x2A,0x7F,0xC1,0x94,0x33,0xDE,0x45,0xE0,0x8B,0x11,0x5C,0xA6,0x09,0xF2,0x7D,0xB8];
const SCENES={Sunrise:1,Sunset:2,Birthday:3,Candlelight:4,Fireworks:5,Party:6,Dating:7,'Starry sky':8,Romantic:9,Disco:10,Rainbow:11,Movie:12,Christmas:13,Flowing:14,Sleeping:15,Ocean:16,Forest:17,Reading:18,Working:19,Dazzle:20,Gentle:21,Wedding:22,Snow:23,Fire:24,Lightning:25,Valentine:26,Halloween:27,Warning:28,Running:100,'Time machine':150,'Time machine 2':152,Meteor:154,'Meteor 2':155,'Fireworks show':156};
const MICS={'Energy 1':128,'Rhythm 1':129,'Spectrum 1':130,'Scroll 1':131,'Energy 2':132,'Rhythm 2':133,'Spectrum 2':134,'Scroll 2':135};
const DIYMODES=['Static','Breathe','Strobe','Flow forward','Flow backward','Flow closing','Flow opening','Chase forward','Chase backward','Stack one colour','Stack many colours'];
const ENC_CMDS=new Set([4,3,1]);
let ch=null,dev=null,busy=Promise.resolve();
const diy=['#ff0000','#00ff00','#0000ff'];
const strip=$('strip');buildStrip(strip,36);

function encrypt(f){const r=Array.from(crypto.getRandomValues(new Uint8Array(12))),o=[];
 for(let i=0;i<9;i++){const ks=((r[i]*27)&255)^((r[(i+3)%12]+55)&255)^((r[(i+7)%12]>>2)&255)^((i*85)&255);o.push(f[i]^ks)}
 for(let i=0;i<12;i++)o.push(r[i]^KEY[i%16]);return o}
function log(line,reset){$('log').textContent=(reset?'':$('log').textContent+'\n')+line}
// All writes go through one queue so frames never overlap.
function write(bytes,withResponse){busy=busy.then(async()=>{
 if(!ch)return;
 try{log('TX '+hex(bytes));const d=new Uint8Array(bytes);ch.writeValueWithoutResponse&&!withResponse?await ch.writeValueWithoutResponse(d):await ch.writeValue(d)}
 catch(e){log('Write failed: '+e.message)}});return busy}
function send(cmd,p,len){let f=e1(cmd,p,len);
 if($('enc').checked&&ENC_CMDS.has(cmd)){f[0]=0xAA;f[8]=0x55;f=encrypt(f)}
 return write(f)}
// Sliders fire many events; send only the latest value every 80 ms.
const timers={};
function throttled(key,fn){clearTimeout(timers[key]);timers[key]=setTimeout(fn,80)}

function setConnected(on,text){$('lamp').disabled=!on;$('connect').disabled=on;$('disc').disabled=!on;
 $('status').className=on?'on':'';$('status').textContent=text}
$('connect').onclick=async()=>{
 try{
  $('status').textContent='Choose a lamp in the browser dialog…';
  dev=await navigator.bluetooth.requestDevice({filters:[{services:[SVC]},{namePrefix:'ELK'},{namePrefix:'MELK'},{namePrefix:'ELBU'}],optionalServices:[SVC]});
  dev.addEventListener('gattserverdisconnected',()=>{ch=null;cancelSliders();setConnected(false,'Disconnected. Press Connect lamp to reconnect.')});
  $('status').textContent='Connecting…';
  const s=await(await dev.gatt.connect()).getPrimaryService(SVC);
  ch=await s.getCharacteristic(WR);
  try{const n=await s.getCharacteristic(NT);await n.startNotifications();
   n.addEventListener('characteristicvaluechanged',e=>log('RX '+hex(new Uint8Array(e.target.value.buffer))))}catch{}
  if((dev.name||'').includes('*'))$('enc').checked=true;
  setConnected(true,'Connected to '+(dev.name||'lamp'));
 }catch(e){
  setConnected(false,e.name==='NotFoundError'?'No lamp chosen.':'Could not connect: '+e.message);
 }};
$('disc').onclick=()=>dev&&dev.gatt.connected&&dev.gatt.disconnect();

/* strip preview mirrors the chosen colour */
function look(cls){if(ch)strip.className=cls}
function cancelSliders(){Object.values(timers).forEach(clearTimeout)}
function paint(c){document.documentElement.style.setProperty('--lamp',c)}
$('on').onclick=()=>{cancelSliders();send(4,[0xFF,1,1,2,1]);look('strip lit')};
$('off').onclick=()=>{cancelSliders();send(4,[0,1,0,2,1]);look('strip off')};
function setColour(h){paint(h);look('strip lit');const n=parseInt(h.slice(1),16);send(5,[3,n>>16,(n>>8)&255,n&255,0x10])}
$('col').oninput=e=>{paint(e.target.value);throttled('col',()=>setColour(e.target.value))};
$('bri').oninput=e=>{$('briv').textContent=e.target.value;throttled('bri',()=>send(1,[clamp(e.target.value,0,100),1,0xFF,2,1],4))};
$('spd').oninput=e=>{$('spdv').textContent=e.target.value;throttled('spd',()=>send(2,[clamp(e.target.value,0,100)]))};
$('diyspd').oninput=e=>$('diyspdv').textContent=e.target.value;

$('setmode').onclick=()=>{cancelSliders();look('strip chase');send(3,[+$('mode').value,6])};
$('setscene').onclick=()=>{cancelSliders();look('strip chase');send(0x31,[+$('scene').value,7])};
$('setmic').onclick=()=>{cancelSliders();look('strip chase');send(3,[+$('mic').value,4])};
$('setleds').onclick=()=>{const n=clamp($('leds').value,10,1000);$('leds').value=n;send(0x21,[n&255,n>>8,0])};
$('setorder').onclick=()=>send(0x81,[...$('order').value].map(c=>({R:1,G:2,B:3})[c]));
$('sync').onclick=()=>{const d=new Date(),wd=d.getDay()===0?255:d.getDay()-1;send(0x83,[d.getHours(),d.getMinutes(),d.getSeconds(),wd],6)};
$('info').onclick=()=>write([0x8E,5,0x84,255,255,255,255],true);

/* custom scene */
function diyFrames(cols,mode,grad,speed){
 const n=cols.length,L=n*3,rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
 const fr=[[0x7E,0x32,L&255,L>>8,0,0,0xFF,0xFF,0xEF]];
 for(let i=0;i<n;i+=2){const p=rgb(cols[i]).concat(i+1<n?rgb(cols[i+1]):[255,255,255]);fr.push([0x7E,0x33,...p,(i>>1)+1])}
 fr.push([0x7E,0x34,mode,grad,speed,255,255,255,0xEF]);
 const sum=fr.flat().reduce((a,b)=>a+b,0)&0xFFFF;fr[0][4]=sum>>8;fr[0][5]=sum&255;return fr}
$('diysend').onclick=async()=>{
 log('',true);
 for(const f of diyFrames(diy,+$('diymode').value,+$('diygrad').value,clamp($('diyspd').value,0,100))){
  await write(f);await new Promise(r=>setTimeout(r,40))}
 look('strip chase')};
function drawDiy(){const c=$('diycols');c.innerHTML='';
 diy.forEach((v,i)=>{const e=document.createElement('input');e.type='color';e.value=v;e.setAttribute('aria-label','Scene colour '+(i+1));e.oninput=()=>diy[i]=e.value;c.append(e)});
 $('diyadd').disabled=diy.length>=10;$('diydel').disabled=diy.length<=1}
$('diyadd').onclick=()=>{if(diy.length<10){diy.push('#ffffff');drawDiy()}};
$('diydel').onclick=()=>{if(diy.length>1){diy.pop();drawDiy()}};

/* effects page calls this when you press Play there */
function pickMode(id){if([...$('mode').options].some(o=>o.value==id))$('mode').value=id}

/* populate */
DIYMODES.forEach((k,v)=>$('diymode').add(new Option(k,v)));
Object.entries(SCENES).forEach(([k,v])=>$('scene').add(new Option(k,v)));
Object.entries(MICS).forEach(([k,v])=>$('mic').add(new Option(k,v)));
['#ff0000','#00ff00','#0000ff','#ffff00','#00ffff','#ff00ff','#ffffff','#ff8000'].forEach(c=>{
 const b=document.createElement('button');b.type='button';b.style.background=c;b.setAttribute('aria-label','Colour '+c);
 b.onclick=()=>{$('col').value=c;setColour(c)};$('sw').append(b)});
drawDiy();
loadModes().then(modes=>{
 const g={};modes.forEach(m=>{
  if(!g[m.tab]){g[m.tab]=document.createElement('optgroup');g[m.tab].label=TAB_LABEL[m.tab]||m.tab;$('mode').append(g[m.tab])}
  g[m.tab].append(new Option(m.name,m.id))});
}).catch(()=>log('Could not load the effect list.',true));
if(!navigator.bluetooth){$('connect').disabled=true;$('support').textContent='This browser has no Web Bluetooth. Use Chrome or Edge on desktop or Android, over https.';$('status').textContent='Unavailable'}
else $('connect').disabled=false;
