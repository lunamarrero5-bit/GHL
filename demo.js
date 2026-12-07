/* Styling examples stay in the demo wardrobe, separate from personal uploads. */
(function(root){
  const fitting=root.FitCheckTryOn || (typeof require==='function'?require('./tryon-core.js'):null);
  const items=[
    ['demo-top','Cherry cotton tee','Tops','Red','Casual','red-top'],
    ['demo-pants','Black straight-leg trousers','Bottoms','Black','Casual','black-pants'],
    ['demo-blazer','Ivory tailored blazer','Layers','Ivory','Work','cream-blazer'],
    ['demo-dress','Black satin midi dress','Dresses','Black','Going out','black-dress'],
    ['demo-shoes','White leather sneakers','Shoes','White','Casual','white-sneakers']
  ].map(([id,name,category,color,occasion,file])=>({id,name,category,color,occasion,image:`assets/demo/${file}.png`,origin:'demo',availability:'ready',wears:[]}));
  const dardenCrewneckId = 'demo-darden-arch-crewneck';
  const dardenCrewneck = {
    id: dardenCrewneckId, name: 'Darden Arch crewneck', category: 'Tops', color: 'Heather Navy', occasion: 'Casual',
    image: 'assets/demo/darden-arch-crewneck.jpg', productUrl: 'https://www.uvabookstores.com/Darden-Crew-Arch',
    origin: 'demo', availability: 'ready', wears: []
  };
  items.push(dardenCrewneck);
  const weatherIds = Object.freeze({
    coat:'demo-espresso-insulated-trench', boots:'demo-chelsea-rain-boots',
    trousers:'demo-lightweight-trousers', dress:'demo-navy-cocktail-midi'
  });
  const weatherPieces = [
    [weatherIds.coat,'Espresso insulated rain trench','Layers','Espresso','Work','balanced-insulated-trench',true],
    [weatherIds.boots,'Black waterproof Chelsea boots','Shoes','Black','Casual','balanced-chelsea-rain-boots'],
    [weatherIds.trousers,'Olive lightweight trousers','Bottoms','Muted Olive','Work','balanced-lightweight-trousers'],
    [weatherIds.dress,'Midnight navy draped midi dress','Dresses','Midnight Navy','Formal','balanced-navy-cocktail-midi']
  ].map(([id,name,category,color,occasion,file,rainReady])=>({
    id,name,category,color,occasion,image:`assets/studio/photos/${file}.png`,origin:'demo',availability:'ready',wears:[],
    ...(rainReady?{rainReady,temperatureBands:['cold','mild']}:{}),
  }));
  items.push(...weatherPieces);
  const workoutIds = Object.freeze({tank:'demo-berry-workout-tank',shorts:'demo-berry-bike-shorts',jacket:'demo-lavender-training-jacket'});
  const activewear = [
    ['demo-rain-jacket','Black hooded rain jacket','Layers','Black','Casual','assets/studio/photos/balanced-rain-jacket.png'],
    ['demo-workout-tank','Forest-green workout tank','Tops','Forest Green','Casual','assets/studio/photos/balanced-forest-workout.png'],
    ['demo-workout-leggings','Forest-green workout leggings','Bottoms','Forest Green','Casual','assets/studio/photos/balanced-forest-workout.png'],
    [workoutIds.tank,'Berry square-neck workout tank','Tops','Dusty Berry','Workout','assets/demo/berry-workout-tank.png'],
    [workoutIds.shorts,'Berry biker shorts','Bottoms','Dusty Berry','Workout','assets/demo/berry-bike-shorts.png'],
    [workoutIds.jacket,'White training jacket','Layers','White','Workout','assets/demo/lavender-training-jacket.png']
  ].map(([id,name,category,color,occasion,image])=>({id,name,category,color,occasion,image,origin:'demo',availability:'ready',wears:[]}));
  items.push(...activewear);
  const sources={};
  const capriceHeelId='demo-revolve-tonr-wz207';
  const paisleighSkirtId='demo-revolve-lovf-wq1046';
  const soriyaTopId='demo-revolve-moto-ws489';
  const soriyaShortsId='demo-soriya-eyelet-shorts';
  const denimIds = Object.freeze({harper:'demo-revolve-agol-wj496',lexi:'demo-revolve-pstl-wj259',kaylaWhite:'demo-revolve-citi-ws83',kaylaBlack:'demo-revolve-citi-ws142'});
  const knitwearIds = Object.freeze({sweater:'demo-oatmeal-sweater',boots:'demo-black-ankle-boots'});
  items.push(
    {id:knitwearIds.sweater,name:'Oatmeal rib-knit sweater',category:'Tops',color:'Oatmeal',occasion:'Casual',image:'assets/demo/oatmeal-sweater.png',origin:'demo',availability:'ready',wears:[]},
    {id:knitwearIds.boots,name:'Black leather ankle boots',category:'Shoes',color:'Black',occasion:'Casual',image:'assets/demo/black-ankle-boots.png',origin:'demo',availability:'ready',wears:[]}
  );
  const references=[
    ['AGOL-WJ496','AGOLDE Harper straight jeans','Bottoms','Light blue','Casual','agolde-harper-mid-rise-relaxed-straight-jeans-in-flash','png',true],
    ['PSTL-WJ259','PISTOLA Lexi straight jeans','Bottoms','Indigo','Casual','pistola-lexi-mid-rise-relaxed-straight-jeans-in-artisan','png',true],
    ['CITI-WS83','Citizens of Humanity Kayla shirt in white','Tops','White','Work','citizens-of-humanity-kayla-shirt-in-optic-white','png',true],
    ['CITI-WS142','Citizens of Humanity Kayla shirt in black','Tops','Black','Work','citizens-of-humanity-kayla-shirt-in-black','png',true],
    ['LOVF-WD4338','Lovers and Friends Defarge dress','Dresses','Black','Going out','lovers-and-friends-defarge-dress-in-black','png',true],
    ['LOVF-WD5280','Lovers and Friends Mona fringe dress','Dresses','Wine','Going out','lovers-and-friends-mona-satin-fringe-midi-dress-in-wine-jacquard','png',true],
    ['VEJA-WZ316','Veja Campo Bold sneakers','Shoes','Cream','Casual','veja-campo-bold-sneaker-in-pierre-almond-eagle','jpg',false],
    ['ATRY-WZ64','Autry Windspin Low sneakers','Shoes','Silver & Sand','Casual','autry-windspin-low-sneaker-in-silver-sand','jpg',false],
    ['TONR-WZ207','Tony Bianco Caprice heels','Shoes','Black','Going out','tony-bianco-caprice-heel-in-black','jpg',false],
    ['LOVF-WQ1046','Lovers and Friends Paisleigh midi skirt','Bottoms','Chocolate Brown','Going out','lovers-and-friends-paisleigh-knit-midi-skirt-in-chocolate-brown','jpg',false],
    ['MOTO-WS489','MORE TO COME Soriya square-neck top','Tops','White','Going out','more-to-come-soriya-square-neck-top-in-white','jpg',false]
  ];
  for(const [code,name,category,color,occasion,slug,extension,edited] of references){
    const id=`demo-revolve-${code.toLowerCase()}`;
    items.push({id,name,category,color,occasion,image:`assets/demo/revolve/${code}.${extension}`,origin:'demo',availability:'ready',wears:[]});
    sources[id]={code,url:`https://www.revolve.com/${slug}/dp/${code}/`,edited};
  }
  // The shorts are pictured in the Soriya listing. An independent product SKU is unavailable.
  const soriyaTop = items.find(item=>item.id===soriyaTopId);
  items.push({...soriyaTop,id:soriyaShortsId,name:'White eyelet shorts',category:'Bottoms'});
  sources[soriyaShortsId]={...sources[soriyaTopId],linkLabel:'White eyelet shorts in the Soriya photos ↗'};
  const graphiteAlignId='lululemon-align-28-graphite-grey';
  const graphiteAlign=Object.freeze({
    id:graphiteAlignId,
    name:'lululemon Align High-Rise Pant 28″',
    category:'Bottoms',
    color:'Graphite Grey',
    image:'assets/retailers/lululemon/align-28-graphite-grey.jpg'
  });
  function revolveStyleCode(value) {
    try {
      const url = new URL(value);
      if (url.protocol!=='https:' || url.username || url.password || !/(^|\.)revolve\.com$/i.test(url.hostname)) return '';
      const match = url.pathname.match(/\/dp\/([a-z0-9]+-[a-z0-9]+)\/?$/i);
      return match?.[1].toUpperCase() || '';
    } catch { return ''; }
  }
  function productReference(value) {
    const code = revolveStyleCode(value);
    if (code) return items.find(item=>sources[item.id]?.code===code);
    try {
      const url = new URL(value);
      if (url.protocol!=='https:' || url.username || url.password) return;
      if (['www.uvabookstores.com','uvabookstores.com'].includes(url.hostname) &&
          url.pathname.replace(/\/$/,'').toLowerCase()==='/darden-crew-arch') return dardenCrewneck;
      if (url.hostname!=='shop.lululemon.com') return;
      const productId = url.pathname.match(/^\/p\/[^/]+(?:\/[^/]+\/_)?\/(vggwe5mu1w|prod8780551)\/?$/i);
      if (productId && url.searchParams.get('color')==='30210') return graphiteAlign;
    } catch {}
  }
  function productImage(value) {
    const reference = productReference(value);
    if (reference) return reference.image;
    const code = revolveStyleCode(value);
    return code ? `https://is4.revolveassets.com/images/p4/n/uv/${code}_V1.jpg` : '';
  }
  const crops={"demo-dress":[[0.27441,0.01432],[0.72461,0.01432],[0.72461,0.98503],[0.27441,0.98503]],"demo-pants":[[0.25098,0.0306],[0.74707,0.0306],[0.74707,0.97852],[0.25098,0.97852]],"demo-blazer":[[0.01208,0.01178],[0.98792,0.01178],[0.98792,0.9838],[0.01208,0.9838]],"demo-top":[[0.07577,0.02445],[0.92673,0.02445],[0.92673,0.98549],[0.07577,0.98549]],"demo-shoes":[[0.05859,0.04785],[0.94141,0.04785],[0.94141,0.96289],[0.05859,0.96289]]};
  function wardrobe(){return items.map(item=>({...item,wears:[],fitting:{...fitting.defaults(item),points:crops[item.id] || [[0,0],[1,0],[1,1],[0,1]]}}));}
  function addExamples(existing){const ids=new Set(existing.map(item=>item.id));return [...existing,...wardrobe().filter(item=>sources[item.id]&&!ids.has(item.id))];}
  function includeFittedPieces(existing) {
    const ids = new Set(existing.map(item=>item.id));
    const fittedIds = [dardenCrewneckId,capriceHeelId,paisleighSkirtId,soriyaTopId,soriyaShortsId,...Object.values(weatherIds),...activewear.map(item=>item.id),...Object.values(denimIds),...Object.values(knitwearIds)];
    const missing = wardrobe().filter(item=>fittedIds.includes(item.id) && !ids.has(item.id));
    const jacket = activewear.find(item=>item.id==='demo-rain-jacket');
    const trainingJacket = activewear.find(item=>item.id===workoutIds.jacket);
    const updated = existing.map(item=>{
      if (item.origin!=='demo') return item;
      if (item.id===jacket.id && item.image===jacket.image && item.color==='Slate Blue') return {...item,name:jacket.name,color:jacket.color};
      if (item.id===trainingJacket.id && item.image===trainingJacket.image && item.color==='Lavender Gray') {
        return {...item,name:trainingJacket.name,color:trainingJacket.color};
      }
      if ([denimIds.kaylaWhite,denimIds.kaylaBlack].includes(item.id) && item.name==='Citizens of Humanity Kayla shirt') {
        return {...item,name:items.find(reference=>reference.id===item.id).name};
      }
      return item;
    });
    return [...updated,...missing];
  }
  const api={dardenCrewneckId,weatherIds,denimIds,knitwearIds,workoutIds,capriceHeelId,paisleighSkirtId,soriyaTopId,soriyaShortsId,graphiteAlignId,includeFittedPieces,items,images:items.map(item=>item.image),wardrobe,sources,addExamples,productReference,productImage,initialSelection:['demo-top','demo-pants','demo-shoes']};
  root.FitCheckDemo=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
