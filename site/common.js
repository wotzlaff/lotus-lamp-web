const $=id=>document.getElementById(id);
const hex=a=>[...a].map(b=>b.toString(16).padStart(2,'0')).join(' ').toUpperCase();
const rgbOf=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v|0));
function e1(cmd,p,len){const f=[0x7E,len??7,cmd,0xFF,0xFF,0xFF,0xFF,0x00,0xEF];p.slice(0,5).forEach((v,i)=>f[3+i]=v&255);return f}
function buildStrip(el,n=36){for(let i=0;i<n;i++){const b=document.createElement('b');b.style.setProperty('--i',i);el.append(b)}}
async function loadModes(){return (await fetch('sy_modes.json')).json()}
const TAB_LABEL={Basic:'Basic',Curtain:'Curtain',Trans:'Transition',Water:'Water',Flow:'Flow',Tail:'Tail',Run:'Running',RunBack:'Running back',Other:'Other'};
