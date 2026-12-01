/* Rules for the simplified studio; legacy wardrobe records remain valid. */
(function(root){
  'use strict';
  const F=root.FitCheck || require('./core.js');
  const D=root.FitCheckDemo || require('./demo.js');
  const P=root.FitCheckPhotoStudio || require('./photo-studio.js');
  const T=root.FitCheckTryOn || require('./tryon-core.js');
  const MODEL=Object.freeze({id:'studio-balanced',image:'assets/models/studio-balanced.png',heightCm:168});
  const samples=[
    {key:'casual',name:'Everyday essentials',occasion:'Casual',description:'A red tee, straight trousers, and fresh white sneakers.'},
    {key:'casual-layer',name:'The polished everyday',occasion:'Casual',description:'The same easy foundation, finished with an ivory blazer.'},
    {key:'dress',name:'The evening edit',occasion:'Formal',description:'A black satin dress with a relaxed sneaker finish.'},
    {key:'dress-layer',name:'An evening layer',occasion:'Formal',description:'A satin dress, an ivory blazer, and white sneakers.'}
  ].map(sample=>Object.freeze({...sample,itemIds:[...P.outfits[sample.key]],image:`assets/studio/photos/balanced-${sample.key}.png`}));
  const occasionLabel=value=>['Work','Going out'].includes(value)?'Formal':value;
  function choose(ids,items){return ids.reduce((all,id)=>{const item=items.find(item=>item.id===id);return item?T.choose(all,item,items):all;},[]);}
  function sampleFor(items){
    const originals=D.wardrobe();
    const normalized=items.map(item=>{const original=originals.find(piece=>piece.image===item.image&&piece.category===item.category);return original?{...item,id:original.id}:item;});
    return P.lookup({shape:'balanced'},normalized,{allowDemo:true});
  }
  function materializeSample(state,sample,makeId){
    let items=state.items;const itemIds=[];
    for(const id of sample.itemIds){
      const original=D.wardrobe().find(item=>item.id===id);
      const found=items.find(item=>item.origin==='demo'&&item.image===original.image&&item.category===original.category&&['imageKey','x','y','width','height','rotation'].every(key=>item.fitting?.[key]===original.fitting[key])&&JSON.stringify(item.fitting?.points)===JSON.stringify(original.fitting.points));
      if(found){itemIds.push(found.id);continue;}
      const copy={...original,id:items.some(item=>item.id===id)?`${id}-sample-${makeId()}`:id};
      items=[...items,copy];itemIds.push(copy.id);
    }
    return {items,itemIds};
  }
  function read(storage,key,demo){
    let raw=null;
    try {raw=storage.getItem(key);return {state:F.validate(raw===null?{items:demo?D.wardrobe():[],outfits:[]}:JSON.parse(raw)),raw,error:''};}
    catch {return {state:F.validate({items:[],outfits:[]}),raw,error:'Your saved pieces could not be read. They have not been overwritten. Download your data below to keep the original.'};}
  }
  function write(storage,key,next,expectedRaw){const clean=F.validate(next);if(arguments.length>3&&storage.getItem(key)!==expectedRaw)throw Error('Your pieces changed in another tab. Reload before saving.');storage.setItem(key,JSON.stringify(clean));return clean;}
  function monthDays(year,month){
    const first=new Date(year,month,1,12),start=new Date(year,month,1-first.getDay(),12);
    return Array.from({length:42},(_,offset)=>{const d=new Date(start);d.setDate(start.getDate()+offset);return {date:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,day:d.getDate(),inMonth:d.getMonth()===month};});
  }
  const api={MODEL,samples,occasionLabel,choose,sampleFor,materializeSample,read,write,monthDays};
  root.FitCheckStudio=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
