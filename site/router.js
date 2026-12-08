/* Hash router: #page or #page/section. One document, so the Bluetooth connection survives navigation. */
const PAGES=['start','controller','effects','protocol','app'];
let current=null;
function route(){
 const [p,sec]=location.hash.slice(1).split('/');
 const name=PAGES.includes(p)?p:'start';
 const changed=name!==current;
 if(changed){
  PAGES.forEach(n=>{$('page-'+n).hidden=n!==name});
  document.querySelectorAll('[data-nav]').forEach(a=>a.toggleAttribute('aria-current',a.dataset.nav===name));
  document.querySelectorAll('[data-nav][aria-current]').forEach(a=>a.setAttribute('aria-current','page'));
  document.title=$('page-'+name).dataset.title;
  current=name;
 }
 const target=sec&&$(sec);
 if(target)target.scrollIntoView();
 else if(changed){window.scrollTo(0,0);$('main').focus({preventScroll:true})}
}
// The skip link would otherwise be taken for a route.
$('skip').onclick=e=>{e.preventDefault();$('main').focus()};
addEventListener('hashchange',route);
route();
