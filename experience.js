let editingId = null;
let activeLooks = [];
let lookIndex = 0;
let suggestionMessage = '';
let suggestedSaveDraft = null;

function openSuggestedSave(look) {
  // Snapshot the suggestion, without replacing the user's manual builder selection.
  suggestedSaveDraft = { itemIds: [...look.itemIds], occasion: look.occasion, storageKey: STORAGE_KEY };
  $('#suggested-outfit-name').value = look.name || `${look.occasion} look`;
  $('#suggested-outfit-name').removeAttribute('aria-invalid');
  $('#suggested-save-error').textContent = '';
  $('#suggested-save-dialog').showModal();
  $('#suggested-outfit-name').select();
}

function editPiece(item) {
  editingId = item.id; photoVersion++; photoBusy=false;
  $('#item-form').reset(); $('#item-name').value=item.name; $('#item-color').value=item.color;
  $('#item-category').value=item.category; $('#item-occasion').value=item.occasion;
  $('#item-rain-ready').checked=FitCheck.isRainLayer(item);
  photoData=hasItemPhoto(item)?item.image:'';
  if (!canUseItem(item)) { $('#item-name').value=''; $('#item-color').value=''; }
  $('#item-product-url').value=item.productUrl || '';
  resetProductFields();
  $('#photo-preview').hidden=!photoData; if(photoData) $('#photo-preview').src=photoData;
  $('#submit-item').disabled=false; $('#submit-item').textContent='Save changes';
  $('#item-error').textContent=''; $('#dialog-title').textContent='Make it yours'; $('#item-dialog').showModal();
}

function button(text, action, className='button secondary') {
  const b=element('button',className,text); b.type='button'; b.addEventListener('click',action); return b;
}
function displayDate(date) { return new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'}).format(new Date(`${date}T12:00:00`)); }
function wearOutfit(ids) {
  const pieces=ids.map(id=>state.items.find(i=>i.id===id));
  if(!pieces.length || pieces.some(i=>!i || !canUseItem(i) || i.availability==='laundry')) return notify('Some pieces are missing or in the laundry. Update your closet before wearing this look.');
  if(!confirm('Have you checked that every piece is clean, available and right for the conditions? Log this outfit as worn today?')) return;
  const today=FitCheck.day();
  if(pieces.every(i=>i.wears.includes(today))) return notify('This outfit is already logged for today.');
  if(commit({...state,items:state.items.map(i=>ids.includes(i.id)?{...i,availability:'ready',wears:[...new Set([...i.wears,today])]}:i)})) {
    renderSuggestions(); notify('Worn today. Your wear history is updated. Undo individual logs in Insights & backup.');
  }
}

function suggestedOutfitPreview(pieces, pieceTiles) {
  const figure = element('figure','look-model');
  figure.setAttribute('aria-label','Suggested outfit on the standard model');
  const stage = element('div','look-model-stage');
  const missingPhotos = renderAvatarPieces(stage,pieces,'suggestion');
  figure.append(stage);
  if (missingPhotos) {
    const message = missingPhotos===pieces.length
      ? 'Add photos to try these pieces on the model.'
      : 'Add photos for the remaining pieces to preview the full outfit.';
    figure.append(element('figcaption','field-hint',message));
  }
  const presentation = element('div','look-presentation');
  presentation.append(figure,pieceTiles);
  return presentation;
}

function renderFittedSuggestion(host,look,pieces) {
  const card = element('article','look-card');
  const heading = element('div','look-heading');
  heading.append(element('span','eyebrow',isDemoMode?'DEMO OUTFIT IDEA':'FROM YOUR WARDROBE'),element('span','pill',`${lookIndex+1} of ${activeLooks.length}`));
  const details = element('div','look-description');
  details.append(
    element('h3','',look.name),
    element('p','demo-look-tags',FitCheckPhotoStudio.styleSummary(look.style)),
    element('p','reason',look.style.when)
  );
  const insulatedTrench = pieces.some(item => FitCheckPhotoStudio.fittedSourceId(item)===FitCheckDemo.weatherIds.coat);
  if (look.weather==='cold' && !insulatedTrench) details.append(element('p','weather-note','Best indoors or on a brief outing. Add a warm coat for longer time outdoors.'));
  if (look.rain) details.append(element('p','weather-note',insulatedTrench
    ? 'Rain expected. The insulated trench and Chelsea boots are for the wet part of the trip.'
    : look.weather==='cold' ? 'Rain expected. Bring a warmer raincoat for longer outings in the cold.'
      : 'Rain expected. Wear the light rain jacket outdoors and check your footwear.'));
  if (look.occasion==='Formal') details.append(element('p','field-hint','Check the invitation for the dress code. This look suits cocktail or semi-formal events.'));

  const preview = element('div','look-preview');
  pieces.forEach(item=>{
    const piece = button(item.name,()=>tryPieces([item.id]),'look-piece suggested-piece');
    piece.dataset.id = item.id;
    piece.prepend(itemImage(item));
    piece.setAttribute('aria-label',`Try on ${item.name}`);
    preview.append(piece);
  });
  const actions = element('div','look-actions');
  actions.append(button('Try on full look',()=>tryPieces(look.itemIds),'button dark'));
  if (canUseOutfit(look.itemIds)) actions.append(button('Save outfit ♡',()=>openSuggestedSave(look)));
  actions.append(button('Wear today ✓',()=>wearOutfit(look.itemIds),'text-button'));
  if(activeLooks.length>1) actions.append(button('See another option →',()=>{lookIndex=(lookIndex+1)%activeLooks.length;renderSuggestions();}));
  card.append(heading,details,suggestedOutfitPreview(pieces,preview),actions);
  host.replaceChildren(card,element('p','field-hint',suggestionMessage));
}

function renderSuggestions() {
  const host=$('#suggestions'); if(!activeLooks.length) {
    if(suggestionMessage) { const box=element('div','welcome-card'); box.append(element('span','large-spark','✳'),element('h3','','Let’s work with what you have.'),element('p','',suggestionMessage),button(isDemoMode?'Build a Look':'Go to my closet',()=>showView(isDemoMode?'builder':'closet'))); host.replaceChildren(box); }
    return;
  }
  const look=activeLooks[lookIndex]; const pieces=look.itemIds.map(id=>state.items.find(i=>i.id===id));
  const preset = FitCheckHuman.presetFor();
  if(pieces.some(item=>!item || !canUseItem(item) || item.availability==='laundry' || (isDemoMode && !FitCheckPhotoStudio.fittedLayer(preset.id,item)))) { activeLooks=[]; suggestionMessage='Your closet changed. Find outfit ideas again to use the latest pieces.'; return renderSuggestions(); }
  if(look.style) return renderFittedSuggestion(host,look,pieces);
  const previewPieces = look.suggestedRainJacket ? [...pieces,FitCheckPhotoStudio.standardRainJacket] : pieces;
  const card=element('article','look-card');
  const top=element('div','look-heading'); top.append(element('span','eyebrow',`${look.occasion.toUpperCase()} / FROM YOUR WARDROBE`),element('span','pill',`${lookIndex+1} of ${activeLooks.length}`));
  const preview=element('div','look-preview');
  previewPieces.forEach(i=>{
    const tile=element('div','look-piece');
    tile.append(itemImage(i),element('span','',i===FitCheckPhotoStudio.standardRainJacket?'Standard black rain jacket · suggested':i.name));
    preview.append(tile);
  });
  const forgotten=pieces.find(i=>FitCheck.underused(i));
  const reason=forgotten ? (FitCheck.lastWorn(forgotten)?`A fresh turn for ${forgotten.name}, last worn ${displayDate(FitCheck.lastWorn(forgotten))}.`:`Bring ${forgotten.name} into rotation — you haven’t logged a wear yet.`) : 'A combination of pieces you already have for this occasion.';
  const titles = {Formal:'For your formal occasion',Work:'Your next office rotation','Going out':'A little occasion, a lot of you',Workout:'Ready for your workout',Casual:'Everyday, with a fresh perspective'};
  const desc=element('div','look-description'); desc.append(element('h3','',titles[look.occasion]),element('p','reason',`✳ ${reason}`));
  const weatherText={cold:'A layer is included for chilly conditions. Check fabric warmth and your actual forecast.',hot:'A lighter combination without an extra layer. Check fabric breathability.',mild:'For the mild or indoor conditions you selected.'};
  const note = look.rain
    ? look.suggestedRainJacket
      ? 'Rain expected. A standard black rain jacket is shown as a suggested piece.'
      : 'Rain expected. This outfit includes an outer layer marked suitable for rain.'
    : weatherText[look.weather];
  desc.append(element('p','weather-note',note));
  if (look.occasion === 'Formal') desc.append(element('p','field-hint','Check your event’s specific dress code. A Formal tag does not confirm black-tie suitability.'));
  if(pieces.some(i=>['Layers','Shoes'].includes(i.category)&&i.occasion!==look.occasion)) desc.append(element('p','field-hint','Shoes and layers can cross occasions. Check that these suit your venue’s dress code.'));
  desc.append(element('p','field-hint','Availability is self-reported. Check that every piece is clean and ready before wearing it.'));
  const swaps=element('div','swap-grid');
  pieces.forEach(piece=>{
    const label=element('label','',`Swap ${piece.category.toLowerCase()}`); const select=element('select'); select.setAttribute('aria-label',`Swap ${piece.name}`);
    const otherPieces = pieces.filter(item=>item.id!==piece.id);
    state.items.filter(i=>i.category===piece.category && canUseItem(i) && i.availability!=='laundry' && FitCheck.fitsTemperature(i,look.weather) &&
      (look.rain && i.category==='Layers' ? FitCheck.isRainLayer(i) : FitCheck.matchesOccasion(i,look.occasion)) &&
      FitCheck.colorsMatch([...otherPieces,i])).forEach(i=>{const opt=element('option','',i.name);opt.value=i.id;select.append(opt);});
    select.value=piece.id; select.addEventListener('change',()=>{look.itemIds=look.itemIds.map(id=>id===piece.id?select.value:id);renderSuggestions();}); label.append(select);swaps.append(label);
  });
  if(!look.rain && !pieces.some(i=>i.category==='Layers') && look.weather!=='hot') {
    const layers=state.items.filter(i=>i.category==='Layers'&&canUseItem(i)&&i.availability!=='laundry'&&FitCheck.matchesOccasion(i,look.occasion)&&FitCheck.colorsMatch([...pieces,i]));
    if(layers.length) { const label=element('label','','Add a layer (optional)');const select=element('select');select.setAttribute('aria-label','Add a layer');const placeholder=element('option','','No extra layer');placeholder.value='';select.append(placeholder);layers.forEach(i=>{const opt=element('option','',i.name);opt.value=i.id;select.append(opt);});select.addEventListener('change',()=>{if(select.value) {look.itemIds.push(select.value);renderSuggestions();}});label.append(select);swaps.append(label); }
  } else if(!look.rain && look.weather!=='cold' && pieces.some(i=>i.category==='Layers')) {
    const withoutLayer = pieces.filter(item=>item.category!=='Layers').map(item=>item.id);
    swaps.append(button('Remove extra layer',()=>{look.itemIds=withoutLayer;renderSuggestions();},'text-button'));
  }
  const actions=element('div','look-actions');
  actions.append(button('Wear today ✓',()=>wearOutfit(look.itemIds),'button dark'));
  if (look.suggestedRainJacket) {
    actions.append(button('Add your rain jacket',()=>{
      $('#add-item').click();
      $('#item-name').value='Black rain jacket';
      $('#item-category').value='Layers';
      $('#item-color').value='Black';
      $('#item-rain-ready').checked=true;
      resetProductFields();
    }));
  } else actions.append(button('Save outfit ♡',()=>openSuggestedSave(look)));
  if(activeLooks.length>1) actions.append(button('See another option →',()=>{lookIndex=(lookIndex+1)%activeLooks.length;renderSuggestions();}));
  card.append(top,desc,suggestedOutfitPreview(previewPieces,preview),swaps,actions);
  host.replaceChildren(card,element('p','field-hint',suggestionMessage));
}

function renderPlannerPreview(target,outfit) {
  const pieces = outfit.itemIds.map(id=>state.items.find(item=>item.id===id));
  const missingPhotos = renderAvatarPieces(target,pieces,'planner');
  target.setAttribute('aria-label',`${outfit.name} preview${missingPhotos?' · some pieces need photos':''}`);
  if (missingPhotos===pieces.length) target.replaceChildren(element('span','photo-unavailable','Add photos to preview'));
}

function renderPlanRow(plan,outfit) {
  const row = element('article','agenda-row');
  const outfitSummary = element('div','agenda-outfit');
  const miniature = element('div','agenda-preview');
  miniature.setAttribute('role','group');
  renderPlannerPreview(miniature,outfit);
  const info = element('div');
  info.append(element('span','eyebrow',displayDate(plan.date)),element('h3','',outfit.name),element('p','field-hint',`${outfit.occasion} · ${outfit.itemIds.length} pieces`));
  outfitSummary.append(miniature,info);
  const actions = element('div','agenda-actions');
  if (plan.date<=FitCheck.day()) actions.append(button('Wear today',()=>wearOutfit(outfit.itemIds)));
  actions.append(button('Cancel plan',()=>{
    if (commit({...state,plans:state.plans.filter(item=>item.id!==plan.id)})) notify('Plan cancelled. Your outfit is still saved.');
  },'text-button'));
  row.append(outfitSummary,actions);
  return row;
}

function renderExtras() {
  renderSuggestions();
  const eligibleOutfits=state.outfits.filter(outfit=>canUseOutfit(outfit.itemIds));
  const select=$('#plan-outfit');const previous=select.value;select.replaceChildren();
  const placeholder=element('option','',eligibleOutfits.length?'Choose an outfit':'Save an outfit first'); placeholder.value='';select.append(placeholder);
  eligibleOutfits.forEach(o=>{const option=element('option','',o.name);option.value=o.id;select.append(option);}); if(eligibleOutfits.some(o=>o.id===previous)) select.value=previous;
  const plans=state.plans.filter(plan=>eligibleOutfits.some(outfit=>outfit.id===plan.outfitId)).sort((a,b)=>a.date.localeCompare(b.date));
  $('#plans').replaceChildren(...(plans.length
    ? plans.map(plan=>renderPlanRow(plan,eligibleOutfits.find(outfit=>outfit.id===plan.outfitId)))
    : [element('p','empty','Save an outfit, then choose a date above.')]));
  const ownedItems=state.items.filter(canUseItem);
  const worn=ownedItems.filter(i=>i.wears.length).length;
  const stats=[[ownedItems.length,'pieces in your closet'],[ownedItems.filter(i=>FitCheck.underused(i)).length,'not worn in 30 days'],[`${ownedItems.length?Math.round(worn/ownedItems.length*100):0}%`,'of pieces ever logged as worn'],[eligibleOutfits.length,'saved combinations']];
  $('#wardrobe-stats').replaceChildren(...stats.map(([value,label])=>{const card=element('div','stat-card');card.append(element('strong','',String(value)),element('span','',label));return card;}));
  const history=ownedItems.flatMap(i=>i.wears.map(date=>({item:i,date}))).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30);
  $('#wear-history').replaceChildren(element('h3','','Recent wear history'),element('p','field-hint','Your own wardrobe and actual logged wears only.'),...(history.length?history.map(({item,date})=>{const row=element('div','history-row');row.append(element('span','',`${item.name} · ${displayDate(date)}`),button(`Undo wear: ${item.name}, ${date}`,()=>{if(commit({...state,items:state.items.map(i=>i.id===item.id?{...i,wears:i.wears.filter(d=>d!==date)}:i)})){renderSuggestions();notify('Wear log removed.');}},'text-button'));return row;}):[element('p','section-intro','Wear an outfit to start seeing your wardrobe story here.')]));
}

const temperatureInput = FitCheckTemperature.createInput($('#temp-unit').value);
function clearTemperatureFeedback() {
  $('#temperature-error').textContent = '';
  $('#style-temp').removeAttribute('aria-invalid');
  $('#temperature-conflict').hidden = true;
  $('#temperature-note').textContent = '';
}
function clearStyleIdeas() {
  activeLooks = []; lookIndex = 0; suggestionMessage = '';
  $('#suggestions').replaceChildren();
}
function findStyleIdeas(choice = '') {
  clearTemperatureFeedback();
  clearStyleIdeas();
  const input = $('#style-temp');
  const check = temperatureInput.evaluate(input.value, $('#temp-unit').value, $('#style-weather').value, input.validity?.badInput);
  if (check.error) {
    $('#temperature-error').textContent = check.error;
    input.setAttribute('aria-invalid', 'true'); input.focus();
    return;
  }
  if (check.conflict && !choice) {
    $('#temperature-note').textContent = check.conflict;
    $('#switch-temperature-conditions').textContent = `Switch to ${FitCheckTemperature.labels[check.suggested]}`;
    $('#temperature-conflict').hidden = false;
    return;
  }
  const weather = choice === 'switch' && check.conflict ? check.suggested : check.weather;
  if (choice === 'switch') $('#style-weather').value = weather;
  const options = {occasion:$('#style-occasion').value, weather, rain:$('#style-rain').checked, rediscover:$('#favor-unworn').checked};
  const pool = state.items.filter(canUseItem);
  const fitted = FitCheckPhotoStudio.suggest(pool,{...options,useSamples:!isDemoMode},FitCheck.underused);
  const personal = isDemoMode ? null : FitCheck.suggest(pool,options);
  activeLooks = fitted.looks;
  if (personal) {
    const signature = look => [...look.itemIds].sort().join('|');
    const fittedSignatures = new Set(activeLooks.map(signature));
    activeLooks = [...activeLooks, ...personal.looks.filter(look=>!fittedSignatures.has(signature(look)))];
  }
  lookIndex = 0;
  suggestionMessage = isDemoMode ? fitted.message : activeLooks.length
    ? `${activeLooks.length} outfit ${activeLooks.length===1?'idea':'ideas'} from your wardrobe.` : personal.message;
  renderSuggestions();
}
$('#style-form').addEventListener('submit', event => { event.preventDefault(); findStyleIdeas(); });
$('#switch-temperature-conditions').addEventListener('click', () => findStyleIdeas('switch'));
$('#keep-temperature-conditions').addEventListener('click', () => findStyleIdeas('keep'));
['#style-temp', '#style-weather', '#style-rain', '#style-occasion', '#favor-unworn'].forEach(selector => {
  $(selector).addEventListener(selector === '#style-temp' ? 'input' : 'change', () => { clearTemperatureFeedback(); clearStyleIdeas(); });
});
$('#style-temp').addEventListener('input', () => {
  const input = $('#style-temp');
  temperatureInput.edit(input.value, $('#temp-unit').value, input.validity?.badInput);
});
$('#suggested-save-form').addEventListener('submit', event => {
  event.preventDefault();
  const draft = suggestedSaveDraft;
  if (!draft) return;
  const name = $('#suggested-outfit-name').value.trim();
  if (!name || name.length > 60) {
    $('#suggested-save-error').textContent = 'Enter a look name using 1–60 characters.';
    $('#suggested-outfit-name').setAttribute('aria-invalid', 'true');
    $('#suggested-outfit-name').focus();
    return;
  }
  const pieces = draft.itemIds.map(id => state.items.find(item => item.id === id));
  if (draft.storageKey !== STORAGE_KEY || !pieces.length || !canUseOutfit(draft.itemIds) || pieces.some(item => item.availability === 'laundry')) {
    $('#suggested-save-error').textContent = 'Your wardrobe changed. Cancel and find a fresh outfit suggestion.';
    return;
  }
  const outfit = { id: makeId(), name, occasion: draft.occasion, itemIds: [...draft.itemIds] };
  if (!commit({ ...state, outfits: [outfit, ...state.outfits] })) {
    $('#suggested-save-error').textContent = 'Could not save this look. Your saved outfits are unchanged. Try again or download a backup.';
    return;
  }
  $('#suggested-save-dialog').close();
  notify('Outfit saved. Find it in Saved outfits. No wear was recorded.');
});
$('#suggested-outfit-name').addEventListener('input', () => {
  $('#suggested-outfit-name').removeAttribute('aria-invalid');
  $('#suggested-save-error').textContent = '';
});
['#close-suggested-save', '#cancel-suggested-save'].forEach(selector => $(selector).addEventListener('click', () => $('#suggested-save-dialog').close()));
$('#suggested-save-dialog').addEventListener('close', () => { suggestedSaveDraft = null; });
$('#undo-change').addEventListener('click',()=>{if(undoState && commit(undoState)){selected.clear();activeLooks=[];suggestionMessage='Change undone. Find ideas again to use the current closet.';renderSuggestions();notify('Last change undone. Click Undo again to redo it. Available until you reload this page.');}});
$('#temp-unit').addEventListener('change', () => {
  const input = $('#style-temp');
  const converted = temperatureInput.convert(input.value, $('#temp-unit').value, input.validity?.badInput);
  if (input.value !== converted) input.value = converted;
  $('#temp-unit-f').setAttribute('aria-pressed', String($('#temp-unit').value === 'F'));
  $('#temp-unit-c').setAttribute('aria-pressed', String($('#temp-unit').value === 'C'));
  clearTemperatureFeedback(); clearStyleIdeas();
});
[['#temp-unit-f','F'], ['#temp-unit-c','C']].forEach(([selector, unit]) => {
  $(selector).addEventListener('click', () => {
    if ($('#temp-unit').value === unit) return;
    $('#temp-unit').value = unit;
    $('#temp-unit').dispatchEvent(new Event('change'));
  });
});
$('#closet-search').addEventListener('input',renderCloset);$('#unworn-filter').addEventListener('change',renderCloset);
$('#reset-filters').addEventListener('click',()=>{categoryFilter='All';$('#closet-search').value='';$('#unworn-filter').checked=false;$('#occasion-filter').value='All';document.querySelectorAll('[data-category]').forEach(b=>{b.classList.toggle('active',b.dataset.category==='All');b.setAttribute('aria-pressed',String(b.dataset.category==='All'));});renderCloset();});
$('#plan-date').min=FitCheck.day();
$('#plan-form').addEventListener('submit',event=>{event.preventDefault();const date=$('#plan-date').value;const outfitId=$('#plan-outfit').value;if(!FitCheck.dateOK(date)||date<FitCheck.day())return notify('Choose today or a future date.');if(!outfitId)return notify('Save and choose an outfit first.');if(state.plans.some(p=>p.date===date&&p.outfitId===outfitId))return notify('That outfit is already planned for this date.');if(commit({...state,plans:[...state.plans,{id:makeId(),date,outfitId}]}))notify('Outfit planned. Wear history will update only when you wear it.');});
$('#export-backup').addEventListener('click',()=>{try {const data=recoveryMode?localStorage.getItem(STORAGE_KEY):JSON.stringify({...state,version:2},null,2);const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));const a=element('a');a.href=url;a.download=`the-wardrobe-edit-${isDemoMode?'demo-':''}${recoveryMode?'recovery-':''}${FitCheck.day()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{notify('The browser prevented access to your saved data.');}});
$('#import-backup').addEventListener('change',async event=>{
  const file=event.target.files[0];if(!file)return;$('#backup-error').textContent='';
  try{if(file.size>8*1024*1024)throw Error('Backup must be smaller than 8 MB.');let restored=FitCheck.validate(JSON.parse(await file.text()));if(!isDemoMode&&restored.items.some(item=>item.origin==='demo'))throw Error('Switch to the demo wardrobe before restoring a demo backup.');
    if(isDemoMode) restored.items=FitCheckDemo.includeFittedPieces(restored.items);
    else restored=includeStarterPieces(restored);
    if(!confirm(`Replace this browser’s closet with ${restored.items.length} pieces, ${restored.outfits.length} outfits and ${restored.plans.length} plans? Download your current backup first if you need it.`))return;
    // Write before changing in-memory state, so a full store cannot erase the current closet.
    localStorage.setItem(STORAGE_KEY,JSON.stringify(restored));undoState=state;$('#undo-change').hidden=recoveryMode;state=restored;recoveryMode=false;selected.clear();activeLooks=[];suggestionMessage='Your backup is restored. Find new ideas using your restored closet.';render();renderSuggestions();notify('Backup restored successfully.');
  }catch(error){$('#backup-error').textContent=error instanceof SyntaxError?'This file is not valid JSON. Your current closet is unchanged.':`${error.message} Your current closet is unchanged.`;}finally{event.target.value='';}
});
// Never leave stale edits in a second tab after another tab updates the closet.
window.addEventListener('storage',event=>{if(event.key===STORAGE_KEY || event.key===null){recoveryMode=false;state=loadState();undoState=null;$('#undo-change').hidden=true;selected.clear();activeLooks=[];suggestionMessage='Your closet changed in another tab. Find outfit ideas again.';render();renderSuggestions();notify(recoveryMode?storageWarning:'Closet updated from another tab.');}});
renderExtras();showView('today',false);
if(recoveryMode){const warning=element('p','recovery-banner',storageWarning);warning.setAttribute('role','alert');$('#main').prepend(warning);}
