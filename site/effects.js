let modes=[],tab='All';
const rows=$('rows'),count=$('count'),q=$('q'),tabs=$('tabs');
const frame=id=>hex(e1(3,[id,6]));
function render(){
 const s=q.value.trim().toLowerCase();
 const list=modes.filter(m=>(tab==='All'||m.tab===tab)&&(!s||m.name.toLowerCase().includes(s)||String(m.id)===s));
 rows.replaceChildren(...list.map(m=>{const tr=document.createElement('tr');
  tr.innerHTML=`<td></td><td class="id">${m.id}</td><td><code>${frame(m.id)}</code></td><td><a href="#controller" data-mode="${m.id}" aria-label="Play ${m.name.replace(/"/g,"")}">Play</a></td>`;
  tr.firstChild.textContent=m.name;tr.querySelector('a').onclick=()=>pickMode(m.id);return tr}));
 count.textContent=list.length?list.length+' of '+modes.length+' effects':'No effect matches. Clear the search or pick another group.';
}
function chips(){
 tabs.replaceChildren(...['All',...new Set(modes.map(m=>m.tab))].map(t=>{const b=document.createElement('button');b.type='button';
  b.textContent=TAB_LABEL[t]||t;b.setAttribute('aria-pressed',t===tab);
  b.onclick=()=>{tab=t;chips();render()};return b}))}
q.oninput=render;
loadModes().then(m=>{modes=m;chips();render()}).catch(()=>count.textContent='Could not load the effect list.');
