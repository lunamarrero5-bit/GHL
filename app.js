/* Optional installable shell. The wardrobe's existing validation and storage remain authoritative. */
(function(){
  'use strict';
  const find=id=>document.getElementById(id);
  const dialog=find('app-install-dialog'),install=find('app-native-install');
  const installed=()=>matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
  let promptEvent=null,registration=null,offlineReady=false,requestedUpdate=false;
  function updateStatus(){
    find('app-connection').textContent=navigator.onLine===false?'Offline · saved pieces available':offlineReady?'Offline access ready':'Online';
    find('app-offline-note').hidden=navigator.onLine!==false;
    find('app-install-open').hidden=installed();
    find('app-mode').textContent=installed()?'FITCHECK APP':'FITCHECK APP PROTOTYPE';
    find('app-native-install').hidden=!promptEvent || installed();
  }
  function showInstall(){updateStatus();dialog.showModal();}
  find('app-install-open').addEventListener('click',showInstall);
  find('app-install-close').addEventListener('click',()=>dialog.close());
  find('app-install-done').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>find('app-install-open').focus());
  install.addEventListener('click',async()=>{
    if(!promptEvent)return;
    install.disabled=true;
    const current=promptEvent;
    try {await current.prompt();await current.userChoice;}
    catch {find('app-install-feedback').textContent='Use your browser menu to install FitCheck, or continue using the website.';}
    finally {if(promptEvent===current)promptEvent=null;install.disabled=false;updateStatus();}
  });
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent=event;updateStatus();});
  window.addEventListener('appinstalled',()=>{promptEvent=null;dialog.close();updateStatus();});
  window.addEventListener('online',updateStatus);
  window.addEventListener('offline',updateStatus);
  const appButtons=[...document.querySelectorAll('[data-app-view]')];
  function syncNavigation(){
    for(const button of appButtons){
      const source=document.querySelector(`[data-view="${button.dataset.appView}"]`);
      button.setAttribute('aria-current',source?.getAttribute('aria-pressed')==='true'?'page':'false');
    }
  }
  for(const button of appButtons)button.addEventListener('click',()=>{
    document.querySelector(`[data-view="${button.dataset.appView}"]`)?.click();
    syncNavigation();
  });
  const navigation=document.querySelector('.header nav');
  if(navigation)new MutationObserver(syncNavigation).observe(navigation,{attributes:true,subtree:true,attributeFilter:['aria-pressed']});
  syncNavigation();updateStatus();
  document.documentElement.classList.add('app-ready');
  find('app-update').addEventListener('click',()=>{
    if(!registration?.waiting)return;
    requestedUpdate=true;
    registration.waiting.postMessage({type:'ACTIVATE_UPDATE'});
  });
  function offerUpdate(){find('app-update').hidden=!registration?.waiting;}
  if('serviceWorker' in navigator && window.isSecureContext){
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(requestedUpdate)window.location.reload();});
    navigator.serviceWorker.addEventListener('message',event=>{if(event.data?.type==='OFFLINE_READY'){offlineReady=true;updateStatus();}});
    window.addEventListener('load',async()=>{
      try {
        registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
        offerUpdate();
        registration.addEventListener('updatefound',()=>{
          const worker=registration.installing;
          worker?.addEventListener('statechange',()=>{if(worker.state==='installed' && navigator.serviceWorker.controller)offerUpdate();});
        });
        const ready=await navigator.serviceWorker.ready;
        const urls=[...document.images].map(img=>img.currentSrc || img.src).filter(Boolean);
        ready.active?.postMessage({type:'CACHE_IMAGES',urls});
      } catch {
        find('app-connection').textContent='Online · offline setup unavailable';
        find('app-cache-note').textContent='Offline setup could not finish. Keep using FitCheck online and retry after reconnecting.';
      }
    });
  }else{
    find('app-cache-note').textContent='Use HTTPS or this computer’s localhost preview for installation and offline support.';
  }
  const local=['localhost','127.0.0.1','::1','[::1]'].includes(window.location.hostname);
  find('app-local-note').hidden=!local;
})();
