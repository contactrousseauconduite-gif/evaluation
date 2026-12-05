/* Rousseau Conduite, version 81 : menu fixe (page active, état de la sauvegarde, compteurs) */
(function(){
  const rail=document.getElementById('rail');if(!rail)return;
  document.body.classList.add('has-rail');
  const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
  const list=k=>{try{const v=JSON.parse(get(k));return Array.isArray(v)?v:[]}catch(e){return[]}};
  const page=(location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'')||'index';
  document.body.classList.add('page-'+page);

  function active(){
    const key=page==='index'&&location.hash==='#documents'?'documents':page==='index'?'accueil':page;
    rail.querySelectorAll('[data-nav]').forEach(a=>{if(a.dataset.nav===key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  }

  function status(){
    const n=list('rc-eval:history').length+list('rc-exam:history').length+list('rc-bilan:history').length;
    const last=+get('rc:lastBackup')||0,days=last?Math.floor((Date.now()-last)/864e5):null;
    const due=n>0&&(!last||days>=7);
    const box=rail.querySelector('.rail-save');if(box){
      box.classList.toggle('due',due);
      const t=box.querySelector('[data-rs-txt]');
      if(t)t.textContent=!n&&!last?'Rien à sauvegarder pour l’instant':!last?'Aucune sauvegarde faite':days===0?'Sauvegardé aujourd’hui':days===1?'Dernière sauvegarde hier':`Dernière sauvegarde il y a ${days} jours`;
      const s=box.querySelector('[data-rs-state]');if(s)s.textContent=due?'À faire':'À jour';
    }
    const home=document.querySelector('.save2');if(home)home.classList.toggle('due',due);
    const el=list('rc:eleves').filter(e=>!(e&&e.archive&&e.archive.motif)).length;
    const c=rail.querySelector('[data-cnt="eleves"]');if(c){c.textContent=el||'';c.hidden=!el}
  }

  active();status();
  addEventListener('hashchange',active);
  addEventListener('pageshow',()=>{active();status()});
  addEventListener('focus',status);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)status()});
  document.addEventListener('click',e=>{if(e.target.closest('[data-bk-now],[data-bk-dl]'))[1500,5000,12000].forEach(t=>setTimeout(status,t))});
  setInterval(status,15000);
  window.RCApp={active,status};
})();
