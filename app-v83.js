/* Rousseau Conduite, version 83 : menu fixe (tablette) et barre d'onglets (téléphone) */
(function(){
  const rail=document.getElementById('rail');if(!rail)return;
  const bar=document.getElementById('tabbar');
  document.body.classList.add('has-rail');
  const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
  const list=k=>{try{const v=JSON.parse(get(k));return Array.isArray(v)?v:[]}catch(e){return[]}};
  const page=(location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'')||'index';
  document.body.classList.add('page-'+page);

  function active(){
    const key=page==='index'&&location.hash==='#documents'?'documents':page==='index'?'accueil':page;
    document.querySelectorAll('#rail [data-nav],#tabbar [data-nav]').forEach(a=>{if(a.dataset.nav===key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
    document.querySelectorAll('#tabbar [data-nav-group]').forEach(b=>{if(b.dataset.navGroup.split(' ').includes(key))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  }

  function status(){
    const n=list('rc-eval:history').length+list('rc-exam:history').length+list('rc-bilan:history').length;
    const last=+get('rc:lastBackup')||0,days=last?Math.floor((Date.now()-last)/864e5):null;
    const due=n>0&&(!last||days>=7);
    const txt=!n&&!last?'Rien à sauvegarder pour l’instant':!last?'Aucune sauvegarde faite':days===0?'Sauvegardé aujourd’hui':days===1?'Dernière sauvegarde hier':`Dernière sauvegarde il y a ${days} jours`;
    document.querySelectorAll('[data-rs-txt]').forEach(t=>t.textContent=txt);
    document.querySelectorAll('[data-rs-state]').forEach(t=>t.textContent=due?'À faire':'À jour');
    document.querySelectorAll('.rail-save,.save2,.tb-save').forEach(b=>b.classList.toggle('due',due));
    if(bar)bar.classList.toggle('due',due);
    const el=list('rc:eleves').filter(e=>!(e&&e.archive&&e.archive.motif)).length;
    const c=rail.querySelector('[data-cnt="eleves"]');if(c){c.textContent=el||'';c.hidden=!el}
  }

  /* volets du téléphone : « Fiche » et « Plus » */
  let opened=null;
  function openSheet(id){const sh=document.getElementById(id);if(!sh)return;closeSheet();sh.hidden=false;opened=sh;document.body.classList.add('tb-open');
    const f=sh.querySelector('.tb-x');if(f)f.focus({preventScroll:true})}
  function closeSheet(){if(!opened)return;opened.hidden=true;opened=null;document.body.classList.remove('tb-open')}
  document.addEventListener('click',e=>{
    const t=e.target.closest('[data-sheet]');if(t){e.preventDefault();openSheet(t.dataset.sheet);return}
    if(e.target.closest('[data-sheet-close]')||(opened&&e.target===opened)){closeSheet();return}
  });
  /* un choix dans un volet le ferme d'abord (avant la fenêtre « Fiche non enregistrée » éventuelle) */
  document.addEventListener('click',e=>{if(opened&&e.target.closest('.tb-sheet a[href],.tb-sheet [data-bk-now]'))closeSheet()},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
  matchMedia('(max-width:699px)').addEventListener('change',e=>{if(!e.matches)closeSheet()});

  active();status();
  addEventListener('hashchange',active);
  addEventListener('pageshow',()=>{closeSheet();active();status()});
  addEventListener('focus',status);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)status()});
  document.addEventListener('click',e=>{if(e.target.closest('[data-bk-now],[data-bk-dl]'))[1500,5000,12000].forEach(t=>setTimeout(status,t))});
  setInterval(status,15000);
  window.RCApp={active,status,closeSheet};
})();
