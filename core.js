/* Pure wardrobe rules shared by the website and regression tests. */
(function (root) {
  'use strict';
  const fitting=root.FitCheckTryOn || (typeof require==='function'?require('./tryon-core.js'):null);
  const demo=root.FitCheckDemo || (typeof require==='function'?require('./demo.js'):{images:[]});
  const demoPhotoOK=image=>demo.images.includes(image);
  const photoOK = image => typeof image === 'string' && image.length < 2000000 && /^data:image\/(?:jpeg|png|webp);base64,/.test(image);
  // Read old sample data for recovery only. These URLs are never requested or rendered.
  const legacyRemoteOK=image=>typeof image==='string'&&(/^https:\/\/is[48]\.revolveassets\.com\/images\/p4\/n\/uv\/[A-Z0-9]+-[A-Z0-9]+_V[12]\.jpg$/.test(image)||/^https:\/\/cdn\.dummyjson\.com\/product-images\/(womens-dresses|womens-shoes)\/[a-z'&-]+\/(1|thumbnail)\.webp$/.test(image)||/^https:\/\/fakestoreapi\.com\/img\/(71z3kpMAYsL\._AC_UY879_|51Y5NI-I5jL\._AC_UX679_|51eg55uWmdL\._AC_UX679_)\.jpg$/.test(image));
  // Accept old SVG data only for backward-compatible restore; it is never rendered as clothing.
  const imageOK = image => photoOK(image) || demoPhotoOK(image) || legacyRemoteOK(image) || (typeof image === 'string' && image.length < 2000000 && image.startsWith('data:image/svg+xml;charset=utf-8,'));
  function parseProductLink(value) {
    if (typeof value!=='string' || value.length>2048) return null;
    try {
      const url = new URL(value.trim());
      return url.protocol==='https:' && !url.username && !url.password ? url : null;
    } catch { return null; }
  }
  const isOwned = item=>!!item && !['unconfirmed','demo','sample'].includes(item.origin) &&
    (photoOK(item.image) || (item.origin==='owned' && item.image==='' && !!parseProductLink(item.productUrl)));
  const isWardrobeSample = item=>item?.origin==='sample' && demo.items.some(original=>
    `sample-${original.id}`===item.id && original.image===item.image && original.category===item.category);
  const itemImageOK = item=>imageOK(item.image) || (item.image==='' && isOwned(item));
  function productDetails(value) {
    const url = parseProductLink(value);
    if (!url) return {};
    const reference = /^(shop\.lululemon\.com|(?:www\.)?uvabookstores\.com)$/.test(url.hostname)
      ? demo.productReference(value) : undefined;
    if (reference) {
      const {name,category,color} = reference;
      return {name,category,color};
    }
    const words = url.pathname.split('/').filter(Boolean);
    const revolve = /(^|\.)revolve\.com$/i.test(url.hostname);
    const dp = words.indexOf('dp');
    const segment = revolve && dp>0 ? words[dp-1] : words.at(-1) || '';
    let slug;
    try { slug=decodeURIComponent(segment).replace(/\.(?:html?|aspx)$/i,'').toLowerCase(); }
    catch { return {}; }
    const colorStart = revolve ? slug.lastIndexOf('-in-') : -1;
    const label = colorStart<0 ? slug : slug.slice(0,colorStart);
    const title = text=>text.replace(/[-_]+/g,' ').trim().replace(/\b[a-z]/g,letter=>letter.toUpperCase());
    const categoryByWord = {
      top:'Tops',tops:'Tops',shirt:'Tops',blouse:'Tops',tee:'Tops',tank:'Tops',sweater:'Tops',
      jean:'Bottoms',jeans:'Bottoms',pants:'Bottoms',trousers:'Bottoms',shorts:'Bottoms',skirt:'Bottoms',leggings:'Bottoms',
      dress:'Dresses',gown:'Dresses',blazer:'Layers',jacket:'Layers',coat:'Layers',cardigan:'Layers',
      sneakers:'Shoes',sneaker:'Shoes',heels:'Shoes',heel:'Shoes',sandal:'Shoes',sandals:'Shoes',boot:'Shoes',boots:'Shoes',booties:'Shoes',loafer:'Shoes',loafers:'Shoes'
    };
    const category = label.split(/[-_ ]+/).reverse().map(word=>Object.hasOwn(categoryByWord,word)?categoryByWord[word]:null).find(Boolean);
    const color = colorStart>=0 ? title(slug.slice(colorStart+4)).slice(0,30).trimEnd() : '';
    return category ? {name:title(label).slice(0,60).trimEnd(),category,color} : {};
  }
  const categories = ['Tops', 'Bottoms', 'Layers', 'Shoes', 'Dresses'];
  const conditions = ['cold','mild','hot'];
  const fitsTemperature = (item, weather) => !item.temperatureBands || item.temperatureBands.includes(weather === 'rain' ? 'mild' : weather);
  const occasions = Object.freeze(['Casual', 'Work', 'Going out', 'Formal', 'Workout']);
  const matchesOccasion = (item, occasion) => item.occasion === occasion ||
    (occasion !== 'Formal' && occasion !== 'Workout' && ['Shoes','Layers'].includes(item.category));
  const isRainLayer = item => item.category==='Layers' && (item.rainReady ??
    /\b(rain[ -]?(?:jacket|coat|shell)|waterproof|water[ -]resistant)\b/i.test(item.name));
  const colorFamilies = {
    berry: /\b(red|pink|berry|rose|burgundy|wine|cherry|maroon|magenta|coral)\b/i,
    orange: /\b(orange|peach|rust|terracotta|apricot|tangerine)\b/i,
    yellow: /\b(yellow|gold|mustard|lemon|ochre)\b/i,
    green: /\b(green|emerald|olive|sage|mint|khaki green)\b/i,
    blue: /\b(blue|teal|cyan|indigo|cobalt|turquoise)\b/i,
    purple: /\b(purple|lavender|lilac|violet|plum|mauve)\b/i
  };
  function colorFamily(item) {
    const color = item.color || '';
    if (/\b(navy|denim)\b/i.test(color) ||
        (/\b(jeans|denim)\b/i.test(item.name) && colorFamilies.blue.test(color))) return '';
    return Object.keys(colorFamilies).find(family=>colorFamilies[family].test(color)) || '';
  }
  const colorsMatch = items => new Set(items.map(colorFamily).filter(Boolean)).size <= 1;
  const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const dateOK = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) && new Date(`${s}T12:00:00Z`).toISOString().slice(0, 10) === s;
  const textOK = (s, max) => typeof s === 'string' && s.trim().length > 0 && s.length <= max;
  const unique = (xs) => new Set(xs).size === xs.length;
  function validate(data) {
    if (!data || !Array.isArray(data.items) || !Array.isArray(data.outfits) || data.items.length > 1000 || data.outfits.length > 1000) throw Error('This backup isn’t supported by The Wardrobe Edit.');
    if (!data.items.every(i => i && textOK(i.id, 100) && textOK(i.name, 60) && textOK(i.color, 30) && categories.includes(i.category) && occasions.includes(i.occasion) && itemImageOK(i) && (i.productUrl === undefined || parseProductLink(i.productUrl)) && (i.origin === undefined || ['owned','unconfirmed','demo','sample'].includes(i.origin)) && (i.availability === undefined || ['unknown','ready','laundry'].includes(i.availability)) && (i.wears === undefined || (Array.isArray(i.wears) && i.wears.length <= 10000 && i.wears.every(d => dateOK(d) && d <= day()) && unique(i.wears))))) throw Error('A clothing item has invalid data.');
    if (!unique(data.items.map(i => i.id))) throw Error('Duplicate clothing IDs in backup.');
    if (data.items.some(i => i.rainReady!==undefined && typeof i.rainReady!=='boolean')) throw Error('A clothing item has invalid rain coverage data.');
    if (data.items.some(i => i.temperatureBands !== undefined && (!Array.isArray(i.temperatureBands) || !i.temperatureBands.length || !unique(i.temperatureBands) || !i.temperatureBands.every(band=>conditions.includes(band))))) throw Error('A clothing item has invalid temperature data.');
    const ids = new Set(data.items.map(i => i.id));
    if (!data.outfits.every(o => o && textOK(o.id,100) && textOK(o.name,60) && occasions.includes(o.occasion) && Array.isArray(o.itemIds) && o.itemIds.length > 0 && unique(o.itemIds) && o.itemIds.every(id => ids.has(id)))) throw Error('An outfit contains invalid or missing pieces.');
    if (!unique(data.outfits.map(o => o.id))) throw Error('Duplicate outfit IDs in backup.');
    const outfitIds = new Set(data.outfits.map(o => o.id));
    if (data.plans !== undefined && (!Array.isArray(data.plans) || data.plans.length > 2000 || !data.plans.every(p => p && textOK(p.id,100) && outfitIds.has(p.outfitId) && dateOK(p.date)) || !unique(data.plans.map(p => p.id)))) throw Error('Calendar data is invalid.');
    function origin(item) {
      if (item.origin==='demo' && demoPhotoOK(item.image)) return 'demo';
      if (isWardrobeSample(item)) return 'sample';
      return isOwned(item) ? 'owned' : 'unconfirmed';
    }
    return { items: data.items.map(i => ({ id:i.id, name:i.name, category:i.category, color:i.color, occasion:i.occasion, image:i.image, origin:origin(i), availability:i.availability || 'unknown', wears:i.wears || [], ...(i.productUrl?{productUrl:parseProductLink(i.productUrl).href}:{}), ...(i.category==='Layers' && i.rainReady!==undefined?{rainReady:i.rainReady}:{}), ...(i.temperatureBands?{temperatureBands:[...i.temperatureBands]}:{}), ...(i.fitting!==undefined?{fitting:fitting.validate(i.fitting,i.image)}:{}) })), outfits: data.outfits.map(o => ({id:o.id,name:o.name,occasion:o.occasion,itemIds:[...o.itemIds]})), plans: (data.plans || []).map(p => ({id:p.id,outfitId:p.outfitId,date:p.date})), ...(data.starterPiecesAdded===true?{starterPiecesAdded:true}:{}), ...(data.weatherPiecesAdded===true?{weatherPiecesAdded:true}:{}) };
  }
  const lastWorn = i => (i.wears || []).slice().sort().at(-1) || '';
  const underused = (i, today = day()) => !lastWorn(i) || (Date.parse(`${today}T12:00:00Z`) - Date.parse(`${lastWorn(i)}T12:00:00Z`)) / 86400000 >= 30;
  function suggest(items, { occasion = 'Casual', weather = 'mild', rain = false, rediscover = true, allowDemo = false } = {}) {
    if (!occasions.includes(occasion)) return { looks: [], message: 'Your catalog does not confirm any formal or black-tie attire. Add suitable pieces before planning this dress code; a work look is not a substitute.' };
    const pool = items.filter(i => (isOwned(i) || isWardrobeSample(i) || (allowDemo && i.origin==='demo' && demoPhotoOK(i.image))) && i.availability !== 'laundry' && fitsTemperature(i,weather));
    const score = i => (i.occasion === occasion ? 10 : 0) + (rediscover && underused(i) ? 5 : 0) - (i.wears || []).length * 0.1;
    const by = category => pool.filter(i => i.category === category && matchesOccasion(i,occasion)).sort((a,b) => score(b)-score(a)).slice(0,30);
    const rainy = rain || weather==='rain';
    const tops=by('Tops'), bottoms=by('Bottoms'), dresses=by('Dresses'), shoes=by('Shoes');
    const layers = rainy ? pool.filter(isRainLayer).sort((a,b)=>score(b)-score(a)).slice(0,30) : by('Layers');
    if (!shoes.length || (!dresses.length && (!tops.length || !bottoms.length))) return { looks: [], message: occasion === 'Formal' ? 'There isn’t a complete formal outfit among your available pieces. Add pieces and shoes marked Formal; a work look is not a substitute. Check your event’s specific dress code.' : occasion === 'Workout' ? 'Add a workout top and bottoms or a sports dress, plus shoes tagged Workout.' : 'There isn’t a complete outfit for this occasion among your available pieces. Add suitable tops and bottoms (or a dress), plus shoes, or update laundry status in My closet.' };
    const suggestedRainJacket = rainy && !layers.length;
    if (!rainy && weather === 'cold' && !layers.length) return {looks:[], message:'No available layer is in your closet for chilly conditions. Add a jacket or update its laundry status, or change conditions if you will be indoors.'};
    const families = new Map(pool.map(item=>[item.id,colorFamily(item)]));
    const family = item=>families.get(item.id);
    const combos=[];
    const addCombination = pieces => {
      const colors = new Set(pieces.map(family).filter(Boolean));
      if (colors.size > 1) return;
      if (!suggestedRainJacket && (rainy || weather === 'cold')) {
        const matchingLayers = layers.filter(layer=>!colors.size || !family(layer) || colors.has(family(layer)));
        if (!matchingLayers.length) return;
        pieces.push(matchingLayers[combos.length % matchingLayers.length]);
      }
      combos.push(pieces);
    };
    for (const dress of dresses) for (const shoe of shoes) addCombination([dress,shoe]);
    for (const top of tops) for (const bottom of bottoms) for (const shoe of shoes) { if (combos.length >= 1500) break; addCombination([top,bottom,shoe]); }
    const result=combos.map(pieces => {
      return { itemIds:pieces.map(i => i.id), score:pieces.reduce((sum,i) => sum+score(i),0), occasion, weather, rain:rainy, suggestedRainJacket };
    }).sort((a,b)=>b.score-a.score).slice(0,3);
    return { looks:result, message: !result.length
      ? 'No color-coordinated outfit matches these filters. Try another occasion or add a neutral piece.'
      : result.length === 1 ? 'One complete combination found. Add more pieces to unlock alternatives.' : `${result.length} combinations from your closet. Swap pieces to make them yours.` };
  }
  const api = { occasions, fitsTemperature, matchesOccasion, isRainLayer, colorsMatch, validate, suggest, underused, lastWorn, day, dateOK, imageOK, itemImageOK, photoOK, isOwned, isWardrobeSample, demoPhotoOK, parseProductLink, productDetails };
  if (typeof module !== 'undefined') module.exports = api;
  root.FitCheck = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
