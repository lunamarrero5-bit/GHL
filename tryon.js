/* Instant garment collage and explicit, replaceable try-on render step. */
const tryOnProvider = FitCheckProvider.createStudioProvider();
const outfitRenderer = FitCheckRender.createRenderer({
  provider:tryOnProvider, storage:localStorage, limit:5, budgetMode:'provider', timeoutMs:260000,
  reserveLock:fn=>navigator.locks ? navigator.locks.request('fitcheck-render-budget',fn) : fn()
});
let previewState = {status:'idle'}, renderedOutfitImage = '', previewIdentity = '';
let currentRenderRequest = null;
let tryOnService={enabled:false,remaining:null,dailyLimit:5};
const outfitPreview = FitCheckRender.createPreviewController({
  renderer:outfitRenderer,
  onClear() { renderedOutfitImage=''; if(typeof mountModelImage==='function') mountModelImage(); },
  onImage(imageUrl) { renderedOutfitImage=imageUrl; mountModelImage(); },
  onState(next) { previewState=next; updateRenderControls(); }
});
function selectedGarments() { return state.items.filter(item=>selected.has(item.id) && canUseItem(item)); }
function updateRenderControls() {
  const loading=previewState.status==='loading';
  const model=FitCheckModel.resolveSelection(state.modelPreference);
  const request={modelImage:model.image,garments:selectedGarments().map(item=>item.image)};
  const remote=tryOnProvider.needsRemote?.(request) || false;
  $('#tryon-consent-row').hidden=!remote || !tryOnService.enabled;
  $('#render-outfit').disabled=loading || !selectedGarments().length || (remote && (!tryOnService.enabled || !$('#tryon-consent').checked));
  $('#render-outfit').textContent=loading?'Creating preview…':'See it on my model';
  $('#render-outfit').setAttribute('aria-busy',String(loading));
  $('#retry-render').hidden=previewState.status!=='error';
  $('#tryon-status').textContent=loading?'Creating your preview. Your collage stays available.':previewState.status==='error'?previewState.message:previewState.status==='ready'?(renderedOutfitImage.startsWith('assets/studio/photos/')?'Prepared demo photograph. This sample look is not a live try-on or fit prediction.':'AI-generated styling preview. Review garment details; this is not a size or fit guarantee.'):remote && !tryOnService.enabled?'Generated try-on is not connected yet. Your collage remains available; exact original demo outfits can show prepared photos.':'Choose your pieces for an instant collage, then request a model preview.';
  $('#render-allowance').textContent=tryOnService.enabled?`${Number.isInteger(tryOnService.remaining)?tryOnService.remaining+' of ':''}${tryOnService.dailyLimit || 5} generated attempts per day on this browser. Cached previews and prepared samples use no attempts.`:'Prepared sample photos stay local. Generated outfit previews require a connected image service.';
}
function syncOutfitPreview() {
  const garments=selectedGarments();
  const model=FitCheckModel.resolveSelection(state.modelPreference);
  const identity=JSON.stringify([STORAGE_KEY,model.id,garments.map(g=>[g.id,g.image,g.category])]);
  if(identity!==previewIdentity) {
    previewIdentity=identity;
    $('#outfit-collage').replaceChildren(...garments.map(item=>{
      const tile=element('figure','collage-piece'); tile.append(itemImage(item),element('figcaption','',item.name)); return tile;
    }));
    $('#collage-empty').hidden=garments.length>0;
    outfitPreview.reset();
  }
  updateRenderControls();
}
async function renderSelectedOutfit() {
  const model=FitCheckModel.resolveSelection(state.modelPreference);
  currentRenderRequest={modelId:model.id,modelImage:model.image,garments:selectedGarments(),consent:$('#tryon-consent').checked};
  await outfitPreview.render(currentRenderRequest);
  if(tryOnProvider.getInfo)tryOnService=tryOnProvider.getInfo();
  updateRenderControls();
}
$('#render-outfit').addEventListener('click',renderSelectedOutfit);
$('#retry-render').addEventListener('click',renderSelectedOutfit);

$('#tryon-consent').addEventListener('change',updateRenderControls);
if(tryOnProvider.status)tryOnProvider.status().then(status=>{tryOnService=status;updateRenderControls();});
