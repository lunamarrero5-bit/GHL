/* Build, save, and plan. One fixed model; the existing validated wardrobe format. */
(function(){
'use strict';
const S=FitCheckStudio,F=FitCheck,$=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const action=(text,fn,cls='text-button')=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;};
const uid=()=>crypto.randomUUID();
let demo=true;try{demo=localStorage.getItem('fitcheck-mode')!=='own';}catch{}
let key=demo?'fitcheck-demo-v1':'fitcheck-v1',loaded=S.read(localStorage,key,demo),state=loaded.state,raw=loaded.raw,recovery=loaded.error;
let selected=S.choose(demo?FitCheckDemo.initialSelection:[],state.items),category='All',view='builder',occasion='Casual';
let toastTimer,photoData='',photoBusy=false,photoVersion=0,editingId=null,editScope='',editRaw=null;
let month=new Date(new Date().getFullYear(),new Date().getMonth(),1,12),selectedDate=F.day();
let previewIdentity='',previewVersion=0,renderedImage='',previewState='idle',previewError='',failedSource='';
const provider=FitCheckProvider.createStudioProvider();
const renderer=FitCheckRender.createRenderer({provider,storage:localStorage,budgetMode:'provider',timeoutMs:260000});
let service={enabled:false};
function notify(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,5500);}
function usable(item){return F.isOwned(item)||(demo&&item?.origin==='demo'&&F.demoPhotoOK(item.image));}
function selectedItems(){return state.items.filter(item=>selected.includes(item.id)&&usable(item));}
function commit(next){
  if(recovery){notify(recovery);return false;}
  try{const clean=S.write(localStorage,key,next,raw);state=clean;raw=JSON.stringify(clean);renderAll();return true;}
  catch(error){notify(error.message || 'Could not save. Your previous pieces and outfits are unchanged.');return false;}
}
function reloadData(){loaded=S.read(localStorage,key,demo);state=loaded.state;raw=loaded.raw;recovery=loaded.error;selected=S.choose(demo?FitCheckDemo.initialSelection:[],state.items);}
function switchCollection(next,remember=true){
  demo=next;key=demo?'fitcheck-demo-v1':'fitcheck-v1';reloadData();category='All';$('piece-search').value='';$('look-name').value='';$('save-error').textContent='';
  if(remember)try{localStorage.setItem('fitcheck-mode',demo?'demo':'own');}catch{}
  $('suggestion-note').textContent='';renderAll();
}
function showView(next){
  if(!['builder','saved','planner'].includes(next))return;
  view=next;for(const name of ['builder','saved','planner'])$(name+'-view').hidden=name!==next;
  document.querySelectorAll('[data-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view===next)));
  if(next==='planner')renderCalendar();window.scrollTo({top:0,behavior:'instant'});
}
function image(item,cls=''){const img=el('img',cls);img.src=item.image;img.alt=item.name;img.loading='lazy';img.decoding='async';return img;}
function choosePiece(item){selected=FitCheckTryOn.choose(selected,item,state.items);$('save-error').textContent='';renderPieces();syncPreview();[...$('pieces-grid').querySelectorAll('[data-piece-id]')].find(button=>button.dataset.pieceId===item.id)?.focus({preventScroll:true});}
function renderPieces(){
  const query=$('piece-search').value.trim().toLowerCase();
  const items=state.items.filter(item=>(usable(item)||!demo)&&(category==='All'||item.category===category)&&`${item.name} ${item.color}`.toLowerCase().includes(query));
  document.querySelectorAll('[data-collection]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.collection==='demo')===demo)));
  document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));
  $('piece-context').textContent=demo?'Sample pieces to try. Your own clothes stay separate.':'Choose from clothing you own, or add a new piece.';
  $('pieces-empty').hidden=items.length>0;
  $('pieces-empty').querySelector('p').textContent=state.items.length?'No matches. Try another category or search.':'Add clothing photos or explore the sample pieces.';
  $('pieces-grid').replaceChildren(...items.map(item=>{
    const card=el('article','piece-card'),pick=action('',()=>choosePiece(item),'piece-pick');pick.dataset.pieceId=item.id;pick.disabled=!usable(item);pick.setAttribute('aria-label',`Select ${item.name}`);pick.setAttribute('aria-pressed',String(selected.includes(item.id)));
    if(usable(item))pick.append(image(item));else pick.append(el('span','hint','Add your clothing photo'));
    const check=el('span','piece-check',selected.includes(item.id)?'✓':'+');check.setAttribute('aria-hidden','true');pick.append(check);
    const info=el('div','piece-info');info.append(el('h3','',item.name),el('p','hint',`${item.color} · ${item.category}`));
    if(!demo){const controls=el('div','piece-controls');const edit=action(usable(item)?'Edit':'Add photo',()=>openPiece(item));edit.setAttribute('aria-label',`Edit ${item.name}`);const remove=action('Remove',()=>removePiece(item));remove.setAttribute('aria-label',`Remove ${item.name}`);controls.append(edit,remove);info.append(controls);}
    card.append(pick,info);return card;
  }));
}
function syncPreview(){
  const items=selectedItems();const identity=JSON.stringify([key,items.map(item=>[item.id,item.image,item.category])]);
  if(identity!==previewIdentity){previewIdentity=identity;previewVersion++;renderedImage='';previewState='idle';previewError='';failedSource='';$('preview-consent').checked=false;}
  const sample=S.sampleFor(items);const desired=sample?.src||renderedImage||S.MODEL.image;const src=desired===failedSource?S.MODEL.image:desired;
  if($('model-image').getAttribute('src')!==src)$('model-image').src=src;
  $('model-image').alt=src===S.MODEL.image?'The fixed balanced FitCheck model in a plain base layer':sample?'Prepared sample outfit on the fixed balanced FitCheck model':'Generated outfit illustration on the fixed balanced FitCheck model';
  $('preview-caption').textContent=sample&&desired!==failedSource?'Prepared sample outfit · balanced model':renderedImage?'Generated styling illustration · balanced model':'Balanced model · one standard size';
  $('outfit-collage').replaceChildren(...items.map(item=>{const tile=el('figure');tile.append(image(item),el('figcaption','',item.name));const remove=action('×',()=>{selected=selected.filter(id=>id!==item.id);renderPieces();syncPreview();});remove.setAttribute('aria-label',`Unselect ${item.name}`);tile.append(remove);return tile;}));
  $('selection-note').hidden=items.length>0;
  $('preview-actions').hidden=!!sample||!items.length||!service.enabled;
  $('render-outfit').disabled=previewState==='loading'||!$('preview-consent').checked;
  $('render-outfit').textContent=previewState==='loading'?'Creating your preview…':'Create model preview';
  $('preview-status').textContent=previewState==='error'?previewError:previewState==='loading'?'Your collage stays available while your preview is created.':sample?'This sample was prepared for this model.':renderedImage?'A styling illustration, not a clothing-size guarantee.':items.length&&!service.enabled?'Your pieces are shown in the collage. On-model previews are available for the four sample looks.':'';
  $('retry-preview').hidden=previewState!=='error';
}
async function generatePreview(){
  if(!selectedItems().length)return;
  if(S.sampleFor(selectedItems())){failedSource='';previewState='idle';syncPreview();return;}
  if(!service.enabled||!$('preview-consent').checked)return;
  const version=++previewVersion,identity=previewIdentity;previewState='loading';syncPreview();
  try{const result=await renderer.render({modelId:S.MODEL.id,modelImage:S.MODEL.image,garments:selectedItems(),consent:true});if(version!==previewVersion||identity!==previewIdentity)return;renderedImage=result;previewState='ready';}
  catch(error){if(version!==previewVersion||identity!==previewIdentity)return;previewState='error';previewError=error.message+' Your collage is unchanged.';}
  syncPreview();
}
function eligibleOutfits(){return state.outfits.filter(outfit=>outfit.itemIds.every(id=>usable(state.items.find(item=>item.id===id))));}
function outfitPreview(items){const sample=S.sampleFor(items);if(sample){const img=el('img','saved-model');img.src=sample.src;img.alt='Prepared outfit on the balanced model';img.loading='lazy';return img;}const collage=el('div','saved-collage');collage.append(...items.map(item=>image(item)));return collage;}
function reuse(outfit){selected=S.choose(outfit.itemIds,state.items);$('look-name').value=outfit.name;occasion=S.occasionLabel(outfit.occasion);$('style-occasion').value=occasion;renderPieces();syncPreview();showView('builder');}
function trySample(sample){
  if(!demo)switchCollection(true);
  const adopted=S.materializeSample(state,sample,uid);
  if(adopted.items!==state.items&&!commit({...state,items:adopted.items}))return;
  selected=adopted.itemIds;occasion=sample.occasion;$('style-occasion').value=occasion;$('look-name').value=sample.name;
  renderPieces();syncPreview();showView('builder');
}
function renderSaved(){
  const outfits=eligibleOutfits();$('saved-count').textContent=`${outfits.length} ${outfits.length===1?'look':'looks'}`;$('saved-empty').hidden=outfits.length>0;
  $('saved-collection-label').textContent=demo?'Your saved sample looks':'Your saved looks';
  $('saved-grid').replaceChildren(...outfits.map(outfit=>{
    const items=outfit.itemIds.map(id=>state.items.find(item=>item.id===id)),card=el('article','saved-card');card.append(outfitPreview(items));
    const info=el('div','saved-info');info.append(el('span','eyebrow',S.occasionLabel(outfit.occasion)),el('h3','',outfit.name),el('p','hint',items.map(item=>item.name).join(' + ')));
    const controls=el('div','saved-actions');controls.append(action('Wear this look ↗',()=>reuse(outfit),'button secondary'),action('Plan a date',()=>{showView('planner');$('plan-outfit').value=outfit.id;}));
    const remove=action('Delete',()=>{if(confirm(`Delete “${outfit.name}” and its planned dates? Your clothing will stay.`))commit({...state,outfits:state.outfits.filter(o=>o.id!==outfit.id),plans:state.plans.filter(p=>p.outfitId!==outfit.id)});});remove.setAttribute('aria-label',`Delete outfit ${outfit.name}`);controls.append(remove);info.append(controls);card.append(info);return card;
  }));
}
function renderSamples(){
  $('sample-grid').replaceChildren(...S.samples.map(sample=>{const card=el('article','saved-card sample-card'),img=el('img','saved-model');img.src=sample.image;img.alt=`${sample.name}, a prepared outfit on the balanced model`;img.loading='lazy';
    const info=el('div','saved-info');info.append(el('span','eyebrow','PREPARED SAMPLE'),el('h3','',sample.name),el('p','hint',sample.description),action('Try this look ↗',()=>trySample(sample),'button secondary'));card.append(img,info);return card;
  }));
}
function formatDate(date){return new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric'}).format(new Date(date+'T12:00:00'));}
function renderCalendar(){
  const outfits=eligibleOutfits(),plans=state.plans.filter(plan=>outfits.some(outfit=>outfit.id===plan.outfitId));
  $('calendar-month').textContent=new Intl.DateTimeFormat(undefined,{month:'long',year:'numeric'}).format(month);
  $('calendar-grid').replaceChildren(...S.monthDays(month.getFullYear(),month.getMonth()).map(cell=>{
    const matches=plans.filter(plan=>plan.date===cell.date),button=action('',()=>{selectedDate=cell.date;renderCalendar();},'calendar-day');button.classList.toggle('outside',!cell.inMonth);button.classList.toggle('selected',cell.date===selectedDate);button.classList.toggle('today',cell.date===F.day());button.setAttribute('aria-label',`${formatDate(cell.date)}, ${matches.length} ${matches.length===1?'outfit':'outfits'}`);button.setAttribute('aria-pressed',String(cell.date===selectedDate));if(cell.date===F.day())button.setAttribute('aria-current','date');
    button.append(el('span','day-number',String(cell.day)));for(const plan of matches.slice(0,2))button.append(el('span','calendar-event',outfits.find(outfit=>outfit.id===plan.outfitId).name));if(matches.length>2)button.append(el('span','calendar-event',`+${matches.length-2} more`));return button;
  }));
  $('selected-date-heading').textContent=formatDate(selectedDate);
  const daily=plans.filter(plan=>plan.date===selectedDate);$('day-plans').replaceChildren(...(daily.length?daily.map(plan=>{const outfit=outfits.find(outfit=>outfit.id===plan.outfitId),row=el('article','day-outfit');row.append(el('h3','',outfit.name),action('View look',()=>reuse(outfit)),action('Remove plan',()=>{if(commit({...state,plans:state.plans.filter(p=>p.id!==plan.id)}))notify('Plan removed. The outfit is still saved.');}));return row;}):[el('p','hint','A fresh space for a favorite look.')]));
  const previous=$('plan-outfit').value;$('plan-outfit').replaceChildren();const placeholder=el('option','',outfits.length?'Choose a saved outfit':'Save a look first');placeholder.value='';$('plan-outfit').append(placeholder);for(const outfit of outfits){const option=el('option','',outfit.name);option.value=outfit.id;$('plan-outfit').append(option);}if(outfits.some(o=>o.id===previous))$('plan-outfit').value=previous;
  $('plan-submit').disabled=!outfits.length||selectedDate<F.day()||!!recovery;$('plan-note').textContent=selectedDate<F.day()?'Choose today or a future date to add a plan.':!outfits.length?'Save a look first, then add it to a date.':demo?'Planning from your sample collection.':'Planning from your own saved looks.';
}
function renderAll(){
  selected=S.choose(selected,state.items.filter(usable));$('storage-error').hidden=!recovery;$('storage-error').textContent=recovery;
  renderPieces();syncPreview();renderSaved();renderCalendar();
}
function openPiece(item=null){
  if(demo)switchCollection(false);editingId=item?.id||null;editScope=key;editRaw=raw;photoVersion++;photoBusy=false;photoData=item&&F.photoOK(item.image)?item.image:'';
  $('piece-form').reset();$('piece-error').textContent='';$('piece-dialog-title').textContent=item?'Edit your piece':'Add a piece';$('save-piece').textContent=item?'Save changes':'Add piece';$('save-piece').disabled=false;
  $('piece-photo').required=!photoData;$('photo-preview').hidden=!photoData;if(photoData)$('photo-preview').src=photoData;
  $('piece-name').value=item?.name||'';$('piece-color').value=item?.color||'';$('piece-category').value=item?.category||'Tops';$('piece-occasion').value=item?S.occasionLabel(item.occasion):occasion;
  $('piece-dialog').showModal();
}
function removePiece(item){
  if(!confirm(`Remove “${item.name}”? It will also be removed from saved looks. Empty looks and their plans will be removed.`))return;
  const outfits=state.outfits.map(o=>({...o,itemIds:o.itemIds.filter(id=>id!==item.id)})).filter(o=>o.itemIds.length);
  commit({...state,items:state.items.filter(i=>i.id!==item.id),outfits,plans:state.plans.filter(p=>outfits.some(o=>o.id===p.outfitId))});
}
document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>showView(button.dataset.view)));
document.querySelectorAll('[data-collection]').forEach(button=>button.addEventListener('click',()=>switchCollection(button.dataset.collection==='demo')));
document.querySelectorAll('[data-category]').forEach(button=>button.addEventListener('click',()=>{category=button.dataset.category;renderPieces();}));
$('piece-search').addEventListener('input',renderPieces);
$('style-occasion').addEventListener('change',()=>{occasion=$('style-occasion').value;$('suggestion-note').textContent='';});
$('suggest-look').addEventListener('click',()=>{
  const sample=demo?S.samples.find(sample=>sample.occasion===occasion):null;if(sample){trySample(sample);$('suggestion-note').textContent='A prepared sample to get you started. Swap pieces to make it your own.';return;}
  const result=F.suggest(state.items.filter(usable),{occasion,allowDemo:demo});
  if(!result.looks.length){$('suggestion-note').textContent=`Add suitable ${occasion.toLowerCase()} pieces to find a complete combination, or choose pieces yourself.`;return;}
  selected=S.choose(result.looks[0].itemIds,state.items);renderPieces();syncPreview();$('suggestion-note').textContent='A combination from your available pieces. Swap anything you like.';
});
$('clear-look').addEventListener('click',()=>{selected=[];renderPieces();syncPreview();});
$('preview-consent').addEventListener('change',syncPreview);$('render-outfit').addEventListener('click',generatePreview);$('retry-preview').addEventListener('click',generatePreview);
$('model-image').addEventListener('error',()=>{const src=$('model-image').getAttribute('src');if(src===S.MODEL.image)return;failedSource=src;renderedImage='';previewState='error';previewError='This preview could not load. Your clothing collage is still available.';syncPreview();});
$('save-look-form').addEventListener('submit',event=>{event.preventDefault();$('save-error').textContent='';const name=$('look-name').value.trim();if(!name||name.length>60||!selectedItems().length){$('save-error').textContent='Choose at least one piece and a name for your look.';return;}const outfit={id:uid(),name,occasion,itemIds:selectedItems().map(item=>item.id)};if(commit({...state,outfits:[outfit,...state.outfits]})){showView('saved');notify(demo?'Saved to your sample collection.':'Your look is saved.');}});
$('new-look').addEventListener('click',()=>{selected=[];$('look-name').value='';renderPieces();syncPreview();showView('builder');});
$('previous-month').addEventListener('click',()=>{month=new Date(month.getFullYear(),month.getMonth()-1,1,12);selectedDate=`${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,'0')}-01`;renderCalendar();});
$('next-month').addEventListener('click',()=>{month=new Date(month.getFullYear(),month.getMonth()+1,1,12);selectedDate=`${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,'0')}-01`;renderCalendar();});
$('calendar-today').addEventListener('click',()=>{selectedDate=F.day();month=new Date(new Date().getFullYear(),new Date().getMonth(),1,12);renderCalendar();});
$('calendar-saved').addEventListener('click',()=>showView('saved'));
$('plan-form').addEventListener('submit',event=>{event.preventDefault();const outfitId=$('plan-outfit').value;if(!eligibleOutfits().some(o=>o.id===outfitId)||!F.dateOK(selectedDate)||selectedDate<F.day())return notify('Choose a saved look and today or a future date.');if(state.plans.some(p=>p.date===selectedDate&&p.outfitId===outfitId))return notify('That look is already planned for this day.');if(commit({...state,plans:[...state.plans,{id:uid(),outfitId,date:selectedDate}]}))notify('Your look is on the calendar.');});
$('add-piece').addEventListener('click',()=>openPiece());$('empty-add').addEventListener('click',()=>openPiece());$('close-piece').addEventListener('click',()=>$('piece-dialog').close());$('piece-dialog').addEventListener('close',()=>{photoVersion++;photoBusy=false;});
$('piece-photo').addEventListener('change',async event=>{
  const version=++photoVersion,file=event.target.files[0];if(!file)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024){$('piece-error').textContent='Choose a JPG, PNG, or WebP smaller than 15 MB.';event.target.value='';return;}
  photoData='';photoBusy=true;$('save-piece').disabled=true;$('photo-preview').hidden=true;const url=URL.createObjectURL(file);
  try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url;});if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>50000000)throw Error('Image too large');const scale=Math.min(1,600/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);const encoded=canvas.toDataURL(file.type==='image/jpeg'?'image/jpeg':'image/png',.85);if(!F.photoOK(encoded))throw Error('Image too large');if(version!==photoVersion)return;photoData=encoded;$('photo-preview').src=encoded;$('photo-preview').hidden=false;$('piece-error').textContent='';}
  catch{if(version===photoVersion){$('piece-error').textContent='This photo could not be read. Please choose a smaller clothing photo.';event.target.value='';}}
  finally{URL.revokeObjectURL(url);if(version===photoVersion){photoBusy=false;$('save-piece').disabled=false;}}
});
$('piece-form').addEventListener('submit',event=>{event.preventDefault();if(photoBusy)return;if(key!==editScope||raw!==editRaw){$('piece-error').textContent='Your pieces changed. Close this editor and try again.';return;}const name=$('piece-name').value.trim(),color=$('piece-color').value.trim();if(!name||!color||!F.photoOK(photoData)){$('piece-error').textContent='Add a clothing photo, name, and color.';return;}const previous=state.items.find(item=>item.id===editingId),item={...previous,id:previous?.id||uid(),name,color,category:$('piece-category').value,occasion:$('piece-occasion').value,image:photoData,origin:'owned',fitting:previous?.image===photoData&&previous?.category===$('piece-category').value?previous.fitting:undefined};if(commit({...state,items:previous?state.items.map(i=>i.id===previous.id?item:i):[...state.items,item]})){$('piece-dialog').close();notify('Your piece is ready to choose.');}});
$('download-data').addEventListener('click',()=>{try{const contents=recovery?localStorage.getItem(key):JSON.stringify({...state,version:2},null,2);const url=URL.createObjectURL(new Blob([contents],{type:'application/json'})),link=el('a');link.href=url;link.download=`fitcheck-${demo?'samples':'my-pieces'}-${F.day()}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{notify('Your browser could not download the data.');}});
$('restore-data').addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;try{if(file.size>8*1024*1024)throw Error('Choose a backup smaller than 8 MB.');const scope=key,previousRaw=raw,next=F.validate(JSON.parse(await file.text()));if(scope!==key||previousRaw!==raw)throw Error('Your collection changed. Choose the file again.');if(!demo&&next.items.some(item=>item.origin==='demo'))throw Error('Choose Sample pieces before restoring sample data.');if(!confirm('Replace this collection with the backup? Download your current data first if needed.'))return;const clean=S.write(localStorage,key,next,raw);state=clean;raw=JSON.stringify(clean);recovery='';selected=[];renderAll();notify('Your data is restored.');}catch(error){$('data-error').textContent=error.message+' Your current data is unchanged.';}finally{event.target.value='';}});
window.addEventListener('storage',event=>{if(event.key===key||event.key===null){reloadData();renderAll();notify('Your pieces were updated in another tab.');}else if(event.key==='fitcheck-mode')switchCollection(event.newValue!=='own',false);});
renderSamples();renderAll();showView('builder');
provider.status().then(info=>{service=info;syncPreview();}).catch(()=>{});
})();
