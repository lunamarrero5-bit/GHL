/* The dressing room uses only locally uploaded wardrobe photos. No shopping feed. */
const Fitting=FitCheckTryOn;
let fittingItemId=null, fittingDraft=null, selectedOutlinePoint=0, addingOutlinePoint=false, draggingOutlinePoint=null;

function renderDressedAvatar(target,ids,namespace,overrides={},useStyledPhoto=true) {
  const items=ids.map(id=>state.items.find(item=>item.id===id)).filter(canUseItem);
  renderAvatarPieces(target,items,namespace,overrides,useStyledPhoto);
}

function renderAvatarPieces(target,items,namespace,overrides={},useStyledPhoto=true) {
  const stage=element('div','model-canvas');
  const preset=FitCheckHuman.presetFor();
  const selectedItems=Fitting.layers(items);
  const usesDemoLayer = item => isDemoMode || FitCheck.isWardrobeSample(item) ||
    (namespace==='suggestion' && item===FitCheckPhotoStudio.standardRainJacket);
  const pieces=selectedItems.filter(item=>hasItemPhoto(item) || usesDemoLayer(item) || FitCheckPhotoStudio.fittedProductLayer(preset.id,item));
  const missingPhotos=selectedItems.length-pieces.length;
  const styled=useStyledPhoto?FitCheckPhotoStudio.lookup({},pieces,{allowDemo:isDemoMode,allowSamples:!isDemoMode,overrides}):null;
  if(styled) {
    stage.dataset.mode='styled-demo';
    const photo=element('img','studio-base studio-styled-photo');photo.alt=`Generated styled demo photograph wearing ${pieces.map(item=>item.name).join(', ')}`;
    photo.addEventListener('error',()=>{if(target.firstChild===stage)renderAvatarPieces(target,items,namespace,overrides,false);},{once:true});
    photo.src=styled.src;stage.append(photo);target.replaceChildren(stage);
    if(namespace==='builder')$('#tryon-status').textContent=styled.name;
    return missingPhotos;
  }
  const showLayers = pieces.length > 0 && (!isDemoMode || ['builder','saved','suggestion','planner'].includes(namespace));
  stage.dataset.mode = showLayers ? 'placement' : 'base';
  const body=element('img','studio-base');body.src=preset.image;body.alt='Standard standing model';
  stage.append(body);
  if (!showLayers) {
    target.replaceChildren(stage);
    if (namespace === 'builder') $('#tryon-status').textContent = missingPhotos
      ? 'Add a photo to see your selection on the model.'
      : pieces.length ? 'Outfit photo unavailable.' : 'Choose a piece to dress the model.';
    return missingPhotos;
  }
  const geometry={presetId:preset.id,anchors:preset.anchors};
  const hasFittedPiece = id => pieces.some(item => FitCheckPhotoStudio.fittedSourceId(item)===id &&
    usesDemoLayer(item) && !overrides[item.id] && FitCheckPhotoStudio.fittedLayer(preset.id,item));
  const outfit = {
    underBlazer:['demo-blazer','demo-rain-jacket',FitCheckDemo.workoutIds.jacket,FitCheckDemo.weatherIds.coat].some(hasFittedPiece),
    withTrousers:['demo-pants',FitCheckDemo.denimIds.harper,FitCheckDemo.denimIds.lexi,FitCheckDemo.weatherIds.trousers].some(hasFittedPiece)
  };
  let coversArms = false;
  let legMaskEnd;
  function updateBodyMask() {
    const masks = [];
    // The closed training jacket covers the base from the shoulders to the cuffs.
    if (coversArms) masks.push('linear-gradient(#000 16.7%, transparent 16.7% 49.45%, #000 49.45%)');
    if (legMaskEnd) {
      masks.push(`linear-gradient(#000 51.8%, transparent 51.8% ${legMaskEnd}, #000 ${legMaskEnd})`);
      // Restore the hands along the sides of the lower-body mask.
      masks.push('linear-gradient(90deg, #000 30%, transparent 30% 70%, #000 70%)');
    }
    body.style.maskImage = masks.join(', ');
    body.style.maskComposite = coversArms && legMaskEnd ? 'intersect, add' : 'add';
  }
  for(const item of pieces) {
    const image=element('img','studio-garment-layer');image.dataset.garmentId=item.id;image.alt=`Your model wearing ${item.name}`;image.hidden=true;
    const override = overrides[item.id];
    const fitted = override ? null : usesDemoLayer(item)
      ? FitCheckPhotoStudio.fittedLayer(preset.id,item,outfit)
      : FitCheckPhotoStudio.fittedProductLayer(preset.id,item,outfit);
    if (fitted?.behindClothes) body.after(image);
    else stage.append(image);
    const loadCutout = () => {
      image.style.clipPath = '';
      image.style.transform = '';
      return FitCheckStudioLayers.png(item,geometry,override).then(url=>{image.src=url;image.hidden=false;}).catch(()=>{
        const note=element('span','studio-load-error',`${item.name}: cutout unavailable. Replace its photo in My wardrobe.`);stage.append(note);
      });
    };
    if (fitted) {
      image.style.clipPath = fitted.clipPath;
      if (fitted.transform) image.style.transform = fitted.transform;
      if (fitted.className) image.classList.add(fitted.className);
      image.addEventListener('load',()=>{
        if (fitted.baseClipPath) body.style.clipPath = fitted.baseClipPath;
        if (fitted.coversArms || fitted.legMaskEnd) {
          coversArms ||= !!fitted.coversArms;
          legMaskEnd = fitted.legMaskEnd || legMaskEnd;
          updateBodyMask();
        }
        image.hidden=false;
        if (fitted.lettering) {
          const print = element('div', 'studio-crewneck-print');
          print.setAttribute('aria-hidden','true');
          print.append(...Array.from(fitted.lettering, letter => element('span','',letter)));
          image.after(print);
        }
      },{once:true});
      image.addEventListener('error',()=>{
        if (fitted.className) image.classList.remove(fitted.className);
        if (hasItemPhoto(item)) loadCutout();
        else if (namespace==='builder') $('#tryon-status').textContent = 'The linked preview could not load. Add a photo to try on this piece.';
      },{once:true});
      image.src = fitted.src;
    } else loadCutout();
  }
  target.replaceChildren(stage);
  if (namespace === 'builder' && !isDemoMode) $('#tryon-status').textContent =
    missingPhotos ? 'Add photos for the remaining pieces to see the full look on the model.'
      : `2D placement preview · ${pieces.length} pieces. Adjust photo to refine alignment; fabric is not simulated.`;
  return missingPhotos;
}

function editorItem() { return state.items.find(item=>item.id===fittingItemId); }
function editorError(message='') { $('#garment-error').textContent=message; }
function editorPreview() {
  const item=editorItem();if(!item)return;
  let ids=[...selected];if(!ids.includes(item.id))ids=Fitting.choose(ids,item,state.items);
  try { renderDressedAvatar($('#garment-preview'),ids,'garment-editor',{[item.id]:fittingDraft}); }
  catch(error){editorError(error.message);}
}
function renderOutline() {
  const svg=$('#outline-svg');
  svg.innerHTML=`<polygon points="${fittingDraft.points.map(p=>`${p[0]*1000},${p[1]*1000}`).join(' ')}" fill="#9b7b4930" stroke="#8e6a35" stroke-width="4" vector-effect="non-scaling-stroke"/>`;
  const existing=$('#outline-stage').querySelectorAll('.outline-handle');
  if(existing.length!==fittingDraft.points.length) {
    existing.forEach(node=>node.remove());
    fittingDraft.points.forEach((point,index)=>{
      const handle=element('button','outline-handle');handle.type='button';handle.textContent=String(index+1);
      handle.setAttribute('aria-label',`Garment outline point ${index+1}. Use arrow keys to move.`);
      handle.addEventListener('pointerdown',event=>{event.preventDefault();event.stopPropagation();selectedOutlinePoint=index;draggingOutlinePoint=index;handle.setPointerCapture?.(event.pointerId);renderOutline();});
      handle.addEventListener('pointermove',event=>{
        if(draggingOutlinePoint!==index)return;
        const rect=$('#outline-stage').getBoundingClientRect();
        fittingDraft.points[index]=[Fitting.clamp((event.clientX-rect.left)/rect.width,0,1),Fitting.clamp((event.clientY-rect.top)/rect.height,0,1)];
        editorError();renderOutline();editorPreview();
      });
      handle.addEventListener('pointerup',()=>{draggingOutlinePoint=null;});
      handle.addEventListener('pointercancel',()=>{draggingOutlinePoint=null;});
      handle.addEventListener('lostpointercapture',()=>{draggingOutlinePoint=null;});
      handle.addEventListener('click',event=>{event.stopPropagation();selectedOutlinePoint=index;renderOutline();});
      handle.addEventListener('keydown',event=>{
        const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
        if(!directions[event.key])return;event.preventDefault();selectedOutlinePoint=index;
        const step=event.shiftKey?.02:.005;
        fittingDraft.points[index]=point.map((_,axis)=>Fitting.clamp(fittingDraft.points[index][axis]+directions[event.key][axis]*step,0,1));
        renderOutline();editorPreview();
      });
      $('#outline-stage').append(handle);
    });
  }
  $('#outline-stage').querySelectorAll('.outline-handle').forEach((handle,index)=>{
    handle.style.left=fittingDraft.points[index][0]*100+'%';handle.style.top=fittingDraft.points[index][1]*100+'%';
    handle.classList.toggle('selected',index===selectedOutlinePoint);
    handle.setAttribute('aria-pressed',String(index===selectedOutlinePoint));
  });
  $('#add-outline-point').setAttribute('aria-pressed',String(addingOutlinePoint));
  $('#outline-instructions').textContent=addingOutlinePoint?'Click on the photo to add a point, then drag it to the garment edge.':'Drag numbered points around the garment. The preview shows only the area inside your outline.';
}
function fillPlacementControls() {
  for(const key of ['x','y','width','height','rotation']) {
    $(`#garment-${key}`).value=fittingDraft[key];
    $(`#garment-${key}-value`).textContent=['width','height'].includes(key)?Math.round(fittingDraft[key]*100)+'%':fittingDraft[key]+(key==='rotation'?'°':'');
  }
}
function openGarmentEditor(item) {
  if(!canUseItem(item)||!hasItemPhoto(item)||FitCheck.isWardrobeSample(item))return notify('Upload a photo to adjust its placement.');
  fittingItemId=item.id;fittingDraft=Fitting.validate(item.fitting||Fitting.defaults(item),item.image);
  selectedOutlinePoint=0;addingOutlinePoint=false;draggingOutlinePoint=null;
  $('#garment-title').textContent=`Style ${item.name}`;editorError();
  const photo=$('#outline-photo');
  photo.onload=()=>{if(photo.naturalWidth&&photo.naturalHeight)$('#outline-stage').style.aspectRatio=`${photo.naturalWidth} / ${photo.naturalHeight}`;};
  photo.onerror=()=>editorError('This photo could not load. Replace it in My wardrobe before adjusting it.');
  photo.src=item.image;photo.alt=`Outline the garment in your photo of ${item.name}`;
  fillPlacementControls();renderOutline();editorPreview();$('#garment-dialog').showModal();
}

$('#close-garment').addEventListener('click',()=>$('#garment-dialog').close());
$('#garment-dialog').addEventListener('close',()=>{draggingOutlinePoint=null;fittingItemId=null;fittingDraft=null;});
$('#add-outline-point').addEventListener('click',()=>{addingOutlinePoint=!addingOutlinePoint;renderOutline();});
$('#outline-stage').addEventListener('pointerdown',event=>{
  if(!addingOutlinePoint || event.target.classList?.contains('outline-handle'))return;
  if(fittingDraft.points.length>=32)return editorError('Use up to 32 outline points. Remove one before adding another.');
  const rect=$('#outline-stage').getBoundingClientRect();
  const point=[Fitting.clamp((event.clientX-rect.left)/rect.width,0,1),Fitting.clamp((event.clientY-rect.top)/rect.height,0,1)];
  let edge=0,distance=Infinity;
  fittingDraft.points.forEach((a,index)=>{
    const b=fittingDraft.points[(index+1)%fittingDraft.points.length];
    const dx=b[0]-a[0],dy=b[1]-a[1];const t=Fitting.clamp(((point[0]-a[0])*dx+(point[1]-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
    const d=(point[0]-a[0]-t*dx)**2+(point[1]-a[1]-t*dy)**2;
    if(d<distance){distance=d;edge=index;}
  });
  fittingDraft.points.splice(edge+1,0,point);selectedOutlinePoint=edge+1;addingOutlinePoint=false;renderOutline();editorPreview();
});
$('#remove-outline-point').addEventListener('click',()=>{
  if(fittingDraft.points.length<=3)return editorError('An outline needs at least three points.');
  fittingDraft.points.splice(selectedOutlinePoint,1);selectedOutlinePoint=Math.min(selectedOutlinePoint,fittingDraft.points.length-1);renderOutline();editorPreview();
});
$('#whole-photo').addEventListener('click',()=>{fittingDraft.points=[[0,0],[1,0],[1,1],[0,1]];selectedOutlinePoint=0;renderOutline();editorPreview();});
$('#reset-garment').addEventListener('click',()=>{const item=editorItem();if(!item)return editorError('This piece has been removed. Close this window and choose another.');fittingDraft=Fitting.defaults(item);selectedOutlinePoint=0;fillPlacementControls();renderOutline();editorPreview();});
for(const key of ['x','y','width','height','rotation'])$(`#garment-${key}`).addEventListener('input',event=>{fittingDraft[key]=Number(event.target.value);fillPlacementControls();editorPreview();});
$('#save-garment').addEventListener('click',()=>{
  const item=editorItem();if(!item)return editorError('This piece was removed in another tab. Close this window and choose another piece.');
  try {
    const fitting=Fitting.validate(fittingDraft,item.image);
    if(commit({...state,items:state.items.map(piece=>piece.id===item.id?{...piece,fitting}:piece)})){
      $('#garment-dialog').close();notify('Your garment placement is saved. It will be used whenever you try on this piece.');
    }else editorError('Your placement could not be saved. Your previous placement is unchanged.');
  }catch(error){editorError(error.message);}
});
