/* Coherent photographic demos, matched to exact, unmodified demo selections.
   This is a local asset library, not an API or a claim of live generated try-on. */
(function(root) {
  'use strict';
  const demo=root.FitCheckDemo || (typeof require==='function'?require('./demo.js'):null);
  const {coat:rainTrench,boots:rainBoots,trousers:summerTrousers,dress:navyMidi}=demo.weatherIds;
  const shapes=['balanced','straight','curve'];
  const outfits={
    casual:['demo-top','demo-pants','demo-shoes'],
    'casual-layer':['demo-top','demo-pants','demo-blazer','demo-shoes'],
    dress:['demo-dress','demo-shoes'],
    'dress-layer':['demo-dress','demo-blazer','demo-shoes']
  };
  const names={
    casual:'Cherry Tee & Trousers',
    'casual-layer':'Cherry Tee & Ivory Blazer',
    dress:'Satin Midi & Sneakers',
    'dress-layer':'Satin Midi & Ivory Blazer'
  };
  const styles = {
    casual: {
      occasions:['Casual'], temperatures:['mild','hot'], shelteredRain:true,
      when:'Coffee runs, weekend errands, or a casual lunch. On hotter days, wear it for a short outing or indoors.'
    },
    'casual-layer': {
      occasions:['Work','Casual'], temperatures:['cold','mild'], shelteredRain:true,
      when:'Casual-office days, a daytime meeting, or lunch when you want a light layer. Best for cool weather or an air-conditioned room.'
    },
    dress: {
      occasions:['Going out'], temperatures:['mild','hot'], shelteredRain:false,
      when:'Dinner with friends, a casual date, or an evening out where sneakers fit the dress code.'
    },
    'dress-layer': {
      occasions:['Going out'], temperatures:['cold','mild'], shelteredRain:false,
      when:'A gallery opening, dinner reservation, or a cool evening indoors. The blazer adds a light layer.'
    }
  };
  const fittedLooks = [
    {
      key:'espresso-rain-trench',name:'Espresso Trench, Kayla Shirt & Chelsea Boots',
      itemIds:[demo.denimIds.kaylaWhite,'demo-pants',rainTrench,rainBoots],
      style:{occasions:['Work','Casual'],temperatures:['cold'],rainLayer:true,rainOnly:true,
        when:'A cold, rainy commute or a day of errands. An insulated espresso trench and Chelsea boots finish the look.'}
    },
    {
      key:'navy-midi-rain-trench',name:'Midnight Navy Midi, Espresso Trench & Chelsea Boots',
      itemIds:[navyMidi,rainTrench,rainBoots],
      style:{occasions:['Formal','Going out'],temperatures:['cold','mild'],rainLayer:true,rainOnly:true,
        when:'A reception or dinner on a wet evening. Wear the trench and boots in transit and change into dress shoes indoors if the dress code calls for it.'}
    },
    {
      key:'navy-midi-blazer',name:'Midnight Navy Midi, Ivory Blazer & Heels',
      itemIds:[navyMidi,'demo-blazer',demo.capriceHeelId],
      style:{occasions:['Formal','Going out'],temperatures:['cold','mild'],
        when:'An evening reception or cocktail event. The ivory blazer works as an indoor layer.'}
    },
    {
      key:'navy-midi-heels',name:'Midnight Navy Midi & Caprice Heels',
      itemIds:[navyMidi,demo.capriceHeelId],
      style:{occasions:['Formal','Going out'],temperatures:['mild','hot'],
        when:'A dinner or cocktail reception in warm weather. The sleeveless neckline and draped waist keep the look simple.'}
    },
    {
      key:'summer-office-trousers',name:'White Kayla Shirt & Olive Lightweight Trousers',
      itemIds:[demo.denimIds.kaylaWhite,summerTrousers,'demo-shoes'],
      style:{occasions:['Work'],temperatures:['hot'],shelteredRain:true,
        when:'A humid workday or casual office. Carry the light rain jacket for passing showers.'}
    },
    {
      key:'summer-eyelet-trousers',name:'White Eyelet Top & Olive Lightweight Trousers',
      itemIds:[demo.soriyaTopId,summerTrousers,'demo-shoes'],
      style:{occasions:['Casual'],temperatures:['hot'],shelteredRain:true,
        when:'A warm afternoon of errands or coffee. Wear the light rain jacket for the walk if showers are expected.'}
    },
    {
      key:'oatmeal-knit-boots',name:'Oatmeal Sweater, Lexi Jeans & Ankle Boots',
      itemIds:[demo.knitwearIds.sweater,demo.denimIds.lexi,demo.knitwearIds.boots],
      style:{occasions:['Casual','Work'],temperatures:['cold'],shelteredRain:true,
        when:'Weekend brunch, a casual office day, or errands in cool weather.'}
    },
    {
      key:'darden-crewneck-denim', name:'Darden Crewneck, Harper Jeans & Sneakers',
      itemIds:[demo.dardenCrewneckId,demo.denimIds.harper,'demo-shoes'],
      style:{occasions:['Casual'],temperatures:['cold','mild'],
        when:'A class day, campus coffee, or weekend errands in cool, dry weather.'}
    },
    {
      key:'harper-kayla',name:'White Kayla Shirt, Harper Jeans & Sneakers',
      itemIds:[demo.denimIds.kaylaWhite,demo.denimIds.harper,'demo-shoes'],
      style:{occasions:['Casual','Work'],temperatures:['mild'],shelteredRain:true,
        when:'A casual Friday, coffee with a friend, or a day of errands in mild weather.'}
    },
    {
      key:'lexi-kayla',name:'Black Kayla Shirt, Lexi Jeans & Heels',
      itemIds:[demo.denimIds.kaylaBlack,demo.denimIds.lexi,demo.capriceHeelId],
      style:{occasions:['Going out'],temperatures:['mild'],
        when:'Dinner, a casual date, or an evening out in dry weather.'}
    },
    {
      key:'lexi-kayla-layer',name:'Black Kayla Shirt, Lexi Jeans & Ivory Blazer',
      itemIds:[demo.denimIds.kaylaBlack,demo.denimIds.lexi,'demo-blazer','demo-shoes'],
      style:{occasions:['Work','Casual'],temperatures:['cold'],shelteredRain:true,
        when:'A casual-office day or lunch on a cool day, with a light layer for the commute.'}
    },
    {
      key:'warm-office',name:'White Kayla Shirt & Tailored Trousers',
      itemIds:[demo.denimIds.kaylaWhite,'demo-pants','demo-shoes'],
      style:{occasions:['Work'],temperatures:['hot'],shelteredRain:true,
        when:'A warm workday in a casual office where neat sneakers are welcome. Wear the lightweight shirt with no blazer.'}
    },
    {
      key:'soriya-skirt',name:'Soriya Top, Chocolate Skirt & Heels',
      itemIds:[demo.soriyaTopId,demo.paisleighSkirtId,demo.capriceHeelId],
      style:{occasions:['Going out'],temperatures:['mild','hot'],
        when:'An outdoor dinner, date night, or a warm evening with friends.'}
    },
    {
      key:'soriya-eyelet',name:'White Eyelet Set',
      itemIds:[demo.soriyaTopId,demo.soriyaShortsId,'demo-shoes'],
      style:{occasions:['Casual'],temperatures:['mild','hot'],
        when:'A sunny brunch, a weekend market, or a casual afternoon outside.'}
    },
    {
      key:'forest-workout',name:'Forest-Green Workout Set',
      itemIds:['demo-workout-tank','demo-workout-leggings','demo-shoes'],
      style:{occasions:['Workout'],temperatures:['mild','hot'],
        when:'A gym session, a studio class, or an easy walk. On hot days, wear it indoors.'}
    },
    {
      key:'berry-studio-set',name:'Berry Tank & Matching Biker Shorts',
      itemIds:[demo.workoutIds.tank,demo.workoutIds.shorts,'demo-shoes'],
      style:{occasions:['Workout'],temperatures:['mild','hot'],shelteredRain:true,
        when:'Spin, Pilates, or an indoor strength session. The biker shorts also work for a warm, dry walk.'}
    },
    {
      key:'berry-training-layer',name:'White Zip-Up & Forest-Green Set',
      itemIds:['demo-workout-tank','demo-workout-leggings',demo.workoutIds.jacket,'demo-shoes'],
      style:{occasions:['Workout'],temperatures:['cold','mild'],shelteredRain:true,
        when:'A chilly trip to the studio or a warm-up indoors. The white jacket and sneakers frame the matching forest-green set.'}
    },
    {
      key:'indoor-workout',name:'Forest-Green Set for Indoor Training',
      itemIds:['demo-workout-tank','demo-workout-leggings','demo-shoes'],
      style:{occasions:['Workout'],temperatures:['hot'],shelteredRain:true,
        when:'A gym or studio session on a hot, wet day. Use a covered entrance or bring an umbrella for the trip.'}
    },
    {
      key:'rain-workout',name:'Forest-Green Workout Set & Rain Jacket',
      itemIds:['demo-workout-tank','demo-workout-leggings','demo-rain-jacket','demo-shoes'],
      style:{occasions:['Workout','Casual'],temperatures:['cold','mild'],rainLayer:true,
        when:'A cool walk, the trip to the gym, or everyday errands when light rain is expected.'}
    },
    {
      key:'satin-heels',name:'Black Satin Midi & Caprice Heels',
      itemIds:['demo-dress',demo.capriceHeelId],
      style:{occasions:['Going out','Formal'],temperatures:['mild','hot'],shelteredRain:true,
        when:'An indoor dinner, reception, or cocktail event where a satin midi suits the dress code.'}
    },
    {
      key:'satin-blazer-heels',name:'Black Satin Midi, Ivory Blazer & Caprice Heels',
      itemIds:['demo-dress','demo-blazer',demo.capriceHeelId],
      style:{occasions:['Going out','Formal'],temperatures:['cold'],shelteredRain:true,
        when:'An indoor reception or evening event on a chilly day. Wear the blazer inside and add a warm coat for the trip.'}
    }
  ];
  const suggestedOutfits = [
    ...Object.entries(outfits).map(([key,itemIds])=>({key,itemIds,name:names[key],style:styles[key]})),
    ...fittedLooks
  ];
  const rainJacketId = 'demo-rain-jacket';
  const rainyTitles = {
    'summer-office-trousers':'White Kayla Shirt, Olive Trousers & Rain Jacket',
    'summer-eyelet-trousers':'White Eyelet Top, Olive Trousers & Rain Jacket',
    casual:'Cherry Tee, Trousers & Rain Jacket',
    'casual-layer':'Cherry Tee, Trousers & Rain Jacket',
    'oatmeal-knit-boots':'Oatmeal Sweater, Jeans & Rain Jacket',
    'harper-kayla':'White Kayla Shirt, Harper Jeans & Rain Jacket',
    'lexi-kayla-layer':'Black Kayla Shirt, Lexi Jeans & Rain Jacket',
    'warm-office':'White Kayla Shirt, Trousers & Rain Jacket',
    'berry-studio-set':'Berry Workout Set & Rain Jacket',
    'berry-training-layer':'Forest-Green Workout Set & Rain Jacket',
    'indoor-workout':'Forest-Green Workout Set & Rain Jacket',
    'satin-heels':'Black Satin Midi, Heels & Rain Jacket',
    'satin-blazer-heels':'Black Satin Midi, Heels & Rain Jacket'
  };
  const temperatureLabels = {cold:'Chilly',mild:'Mild',hot:'Hot'};
  function styleSummary(style) {
    const occasions = style.occasions.map(value=>value==='Casual'?'Everyday':value).join(' / ');
    const temperatures = style.temperatures.map(value=>temperatureLabels[value]).join(' / ');
    return [occasions, temperatures, style.rainOnly?'Rain':style.rainLayer?'Light rain or dry':style.shelteredRain?'Dry or covered in light rain':'Dry or indoors'].join(' · ');
  }
  const expected=demo.wardrobe();
  const standardRainJacket=Object.freeze(expected.find(item=>item.id===rainJacketId));
  const fittedSourceId = item=>item.origin==='sample' ? item.id.slice('sample-'.length) : item.id;
  function samePlacement(a,b) {
    return !!a && !!b && ['imageKey','x','y','width','height','rotation'].every(key=>a[key]===b[key]) && JSON.stringify(a.points)===JSON.stringify(b.points);
  }
  function matchesOriginal(item,allowSample=false) {
    const original=expected.find(piece=>piece.id===fittedSourceId(item));
    return !!original && (item.origin==='demo' || (allowSample && item.origin==='sample')) &&
      item.category===original.category && item.image===original.image && samePlacement(item.fitting,original.fitting);
  }

  // Trace the worn garments in the 984 × 1599 outfit photo. It shares the base model's frame.
  const balancedTeeOutline = [
    [420,251],[425,266],[439,280],[459,290],[482,295],[501,294],[521,289],[536,280],[546,268],[552,251],
    [574,261],[600,271],[628,279],[651,289],[666,303],[676,318],[688,348],[697,378],[710,415],
    [694,420],[673,428],[652,435],[625,442],[620,454],[615,468],[609,487],[605,519],[610,546],
    [612,565],[618,581],[625,601],[634,620],[641,640],[647,661],[654,681],[660,702],
    [642,708],[608,714],[564,719],[520,722],[479,723],[435,720],[377,714],[338,708],[317,702],
    [324,680],[330,660],[337,640],[345,620],[353,601],[360,581],[366,561],[366,541],[369,519],
    [368,500],[364,480],[358,466],[356,453],[352,442],[334,438],[313,432],[291,424],[267,416],
    [274,391],[281,368],[286,351],[294,329],[301,314],[311,302],[326,289],[350,279],[380,270],[403,261]
  ];
  const balancedTrousersOutline = [
    [318,703],[339,708],[377,714],[435,720],[479,722],[520,721],[564,718],[608,713],[642,707],[659,702],
    [666,728],[671,760],[675,800],[674,820],[672,842],[668,870],[665,890],[661,930],[657,975],[654,1030],
    [653,1100],[654,1150],[656,1200],[657,1250],[657,1300],[655,1350],[654,1400],[652,1420],[649,1440],
    [646,1455],[643,1471],[638,1475],[629,1469],[613,1463],[599,1462],[583,1468],[574,1475],[562,1481],
    [552,1481],[547,1477],[543,1465],[540,1455],[537,1440],[534,1420],[531,1400],[530,1380],[529,1350],
    [527,1300],[525,1250],[523,1200],[521,1150],[516,1100],[512,1060],[509,1030],[506,1000],[504,975],
    [501,950],[498,930],[496,910],[493,890],[490,869],[489,857],[486,872],[482,910],[479,930],
    [477,950],[475,975],[473,1000],[470,1030],[467,1060],[464,1100],[460,1150],[456,1200],[452,1250],
    [448,1300],[445,1350],[443,1380],[441,1400],[438,1420],[432,1440],[428,1455],[424,1472],[420,1479],
    [411,1479],[402,1475],[391,1470],[376,1466],[363,1466],[347,1470],[336,1477],[330,1476],[326,1465],
    [322,1440],[319,1420],[318,1400],[316,1350],[314,1300],[315,1250],[317,1200],[320,1150],[322,1100],
    [321,1060],[319,1030],[318,1000],[317,975],[316,950],[314,930],[312,910],[310,890],[308,870],
    [304,842],[302,820],[301,800],[302,780],[305,760],[309,740],[312,722]
  ];
  const balancedBlazerLeft = [
    [438,234],[436,245],[434,259],[432,274],[428,300],[425,323],[421,350],[418,380],[417,419],[417,450],
    [416,479],[415,506],[414,532],[412,555],[409,577],[404,599],[400,620],[394,648],[390,670],
    [384,691],[378,712],[373,733],[367,751],[359,768],[350,779],[340,784],[328,785],[312,781],[294,774],
    [298,746],[303,716],[309,690],[314,666],[320,644],[325,624],[330,601],[335,582],[341,567],[347,555],
    [352,541],[356,529],[357,517],[356,503],[354,490],[351,503],[349,529],[346,546],[341,567],[334,589],
    [328,607],[322,625],[316,647],[308,673],[302,701],[296,728],[291,748],[287,768],[284,784],[280,792],
    [270,785],[258,783],[245,782],[233,783],[223,787],[226,765],[230,740],[233,722],[237,690],[241,659],
    [243,637],[247,615],[251,592],[256,573],[261,555],[265,533],[270,513],[274,489],[274,459],[275,430],
    [276,402],[279,376],[283,354],[289,333],[294,316],[301,297],[309,289],[339,280],[365,273],[387,267],
    [404,259],[417,251],[430,240]
  ];
  const balancedBlazerRight = [
    [535,232],[546,244],[556,253],[574,261],[594,267],[618,272],[644,280],[671,289],[679,302],[685,328],
    [691,354],[694,379],[697,409],[698,434],[700,457],[700,479],[703,501],[706,526],[710,548],[714,570],
    [719,592],[724,613],[728,638],[732,665],[737,689],[740,715],[744,738],[747,758],[750,778],[752,789],
    [743,785],[732,783],[719,783],[707,785],[697,788],[693,794],[688,784],[685,765],[681,745],[677,721],
    [672,701],[667,680],[661,658],[655,638],[649,616],[643,596],[636,574],[630,557],[626,542],[623,526],
    [621,512],[620,501],[616,510],[614,524],[616,541],[620,558],[628,575],[634,593],[641,615],[648,638],
    [655,663],[662,688],[669,713],[675,738],[682,765],[680,772],[668,777],[654,781],[638,784],[628,783],
    [619,777],[611,766],[605,751],[599,730],[593,710],[587,688],[582,668],[577,646],[573,624],[569,603],
    [565,585],[562,568],[560,550],[559,526],[559,497],[560,469],[560,441],[561,417],[561,393],[559,366],
    [556,337],[553,311],[550,288],[546,263],[541,248]
  ];
  // Include the neckline skin so the standing model’s tank does not show beneath the straps.
  const balancedDressOutline = [
    [358,276],[370,263],[389,255],[414,251],[444,250],[483,251],[522,250],[553,251],[586,254],[609,265],
    [618,278],[620,301],[621,326],[624,349],[628,373],[633,399],[633,425],[629,449],[622,475],[612,500],
    [607,521],[606,543],[607,558],[611,577],[618,592],[630,612],[639,632],[646,651],[654,676],[661,701],
    [666,725],[670,751],[672,776],[672,800],[669,826],[665,850],[661,876],[657,902],[654,930],[653,960],
    [652,1000],[651,1050],[652,1100],[653,1150],[654,1200],[656,1250],[657,1270],[657,1282],
    [649,1287],[635,1291],[610,1296],[568,1301],[522,1303],[483,1304],[441,1303],[403,1301],[364,1296],
    [338,1291],[323,1286],[316,1281],[316,1268],[317,1250],[319,1200],[320,1150],[322,1100],[322,1050],
    [322,1000],[321,960],[319,930],[316,900],[313,876],[309,851],[305,826],[302,801],[301,777],[303,751],
    [308,725],[314,700],[321,675],[328,650],[336,630],[344,611],[353,591],[359,575],[363,558],[365,543],
    [364,522],[361,500],[356,475],[349,450],[345,424],[345,399],[347,371],[354,349],[358,326],[359,301]
  ];
  const balancedSneakerLeft = [
    [356,1441],[367,1437],[378,1438],[387,1442],[394,1451],[400,1457],[406,1465],[411,1475],
    [412,1499],[411,1514],[410,1530],[407,1545],[406,1558],[401,1566],[390,1573],[374,1576],
    [349,1576],[332,1573],[318,1568],[309,1560],[305,1551],[305,1540],[311,1527],[319,1514],
    [326,1502],[329,1488],[329,1474],[333,1465],[339,1457],[347,1448]
  ];
  const balancedSneakerRight = [
    [587,1443],[596,1438],[608,1437],[618,1440],[625,1446],[632,1455],[638,1463],[643,1471],
    [646,1485],[647,1500],[653,1514],[663,1527],[669,1540],[671,1551],[668,1562],[660,1569],
    [644,1574],[626,1577],[606,1576],[589,1573],[577,1569],[571,1563],[569,1553],[570,1542],
    [563,1524],[562,1511],[562,1491],[563,1476],[565,1466],[571,1457],[579,1450]
  ];
  const sneakersWithTrousersLeft = [
    [338,1472],[348,1469],[362,1465],[375,1465],[389,1468],[402,1472],[413,1478],[418,1485],
    [418,1502],[417,1515],[413,1531],[413,1546],[411,1560],[403,1568],[389,1573],[373,1576],
    [350,1575],[332,1572],[320,1567],[312,1559],[311,1548],[314,1536],[321,1522],[327,1510],
    [331,1498],[333,1484]
  ];
  const sneakersWithTrousersRight = [
    [555,1478],[569,1475],[582,1468],[598,1463],[614,1464],[627,1469],[636,1474],[641,1483],
    [644,1497],[649,1511],[656,1524],[662,1536],[665,1548],[664,1557],[660,1566],[650,1572],
    [634,1576],[615,1577],[597,1575],[582,1571],[572,1564],[568,1555],[567,1543],[561,1531],
    [556,1516],[555,1496]
  ];
  const paisleighSkirtOutline = [
    [354,570],[381,576],[410,579],[444,581],[479,582],[514,581],[548,579],[574,576],[598,569],
    [603,585],[610,601],[621,625],[631,650],[638,675],[645,700],[652,725],[658,750],[661,775],
    [662,800],[661,826],[657,851],[653,880],[652,910],[652,940],[655,970],[658,1000],[663,1050],
    [669,1100],[675,1150],[682,1200],[688,1250],[693,1290],[696,1312],[689,1320],[673,1324],
    [658,1331],[652,1338],[641,1343],[619,1343],[605,1343],[590,1348],[570,1349],[551,1346],
    [533,1343],[518,1349],[497,1351],[477,1347],[466,1340],[452,1342],[432,1345],[410,1343],
    [398,1343],[381,1345],[360,1343],[344,1339],[329,1333],[314,1331],[295,1328],[277,1324],[262,1318],
    [263,1290],[267,1250],[272,1200],[278,1150],[284,1100],[290,1050],[296,1000],[299,970],
    [302,940],[305,910],[304,880],[299,851],[294,826],[292,800],[293,775],[297,750],[303,725],
    [309,700],[316,675],[323,650],[331,625],[343,600],[349,587]
  ];
  // Include the upper chest so the base tank stays covered around the wide lace straps.
  const soriyaTopOutline = [
    [351,278],[368,267],[393,262],[421,256],[455,255],[488,255],[524,255],[555,256],
    [582,259],[605,264],[620,271],[633,280],[632,289],[628,307],[624,322],[619,340],
    [618,353],[617,370],[622,393],[624,420],[623,448],[624,476],[625,504],[627,528],
    [630,552],[635,577],[640,601],[645,627],[650,652],[657,676],[662,693],[666,707],
    [657,713],[644,719],[627,723],[610,727],[587,730],[560,731],[532,733],[498,734],
    [465,734],[432,732],[403,730],[376,727],[351,722],[331,717],[313,711],[313,699],
    [317,686],[321,671],[325,650],[331,625],[337,600],[343,574],[349,549],[352,526],
    [353,501],[353,477],[352,451],[349,424],[350,398],[353,379],[357,361],[357,340],
    [355,320],[352,302],[350,287]
  ];
  // The generated shorts photograph has a 1004 × 1567 canvas. Map its outline onto the model frame.
  const soriyaShortsOutline = [
    [370,588],[394,593],[424,597],[456,600],[486,601],[514,601],[544,599],[574,596],[604,592],[636,587],
    [640,599],[642,612],[651,626],[656,638],[661,651],[668,675],[675,700],[680,725],[685,750],[688,775],
    [690,800],[691,815],[690,825],[679,831],[663,836],[636,841],[607,845],[578,847],[547,849],[519,848],
    [505,845],[502,838],[500,824],[497,843],[487,847],[466,849],[436,848],[406,847],[375,844],[350,840],
    [329,833],[316,825],[314,815],[315,800],[317,775],[320,750],[325,725],[330,700],[337,675],[345,650],
    [351,635],[356,625],[364,612]
  ].map(([x,y]) => [x*984/1004,y*1599/1567]);
  const rainJacketLeft = [
    [438,231],[433,244],[425,257],[418,274],[420,292],[428,311],[435,335],[438,355],[438,391],
    [437,420],[436,450],[436,480],[435,510],[434,540],[434,570],[433,600],[432,625],[431,650],
    [430,680],[430,710],[429,739],[428,760],[427,782],[432,792],[430,798],[423,797],[421,784],
    [390,783],[357,780],[326,777],[303,775],[304,763],[310,736],[317,708],[325,680],[332,650],
    [339,625],[345,602],[352,577],[358,556],[362,537],[361,521],[357,506],[354,494],[350,512],
    [347,531],[345,552],[342,571],[337,591],[332,610],[326,630],[318,659],[311,686],[303,707],
    [298,731],[294,758],[289,776],[285,795],[271,795],[256,793],[242,794],[230,798],[232,776],
    [232,754],[234,729],[237,707],[241,680],[245,653],[249,628],[253,600],[256,579],[259,560],
    [263,541],[258,525],[257,505],[261,483],[265,462],[268,438],[271,414],[274,390],[278,365],
    [285,341],[293,322],[301,307],[312,294],[325,285],[329,272],[336,258],[344,248],[361,240],
    [383,232],[399,231],[416,229]
  ];
  const rainJacketRight = [
    [536,229],[555,232],[578,232],[599,234],[619,243],[632,252],[640,265],[645,285],[660,296],
    [672,307],[680,323],[687,347],[691,371],[695,393],[699,420],[705,447],[707,474],[707,500],
    [712,525],[716,550],[720,577],[723,601],[727,626],[730,652],[734,682],[737,708],[742,736],
    [745,761],[748,785],[748,795],[733,796],[718,795],[704,795],[696,799],[692,785],[688,764],
    [682,742],[676,720],[670,700],[663,678],[656,655],[650,635],[643,614],[637,592],[631,572],
    [625,550],[621,531],[620,511],[616,498],[612,517],[613,539],[619,562],[628,590],[636,620],
    [644,649],[653,678],[661,706],[668,733],[673,756],[675,772],[649,777],[621,780],[592,783],
    [570,784],[555,784],[552,761],[550,733],[549,706],[547,679],[546,652],[545,623],[543,594],
    [542,568],[541,540],[540,511],[540,482],[539,454],[538,425],[537,398],[537,372],[538,347],
    [545,326],[550,308],[556,291],[560,275],[557,259],[548,244]
  ];
  const workoutOutline = outline => outline.map(([x,y]) => [x*984/1004,y*1599/1567]);
  const workoutTankOutline = workoutOutline([
    [359,270],[372,257],[402,251],[440,250],[485,252],[529,250],[568,252],[605,261],[615,272],
    [612,295],[613,322],[618,350],[626,377],[627,405],[623,431],[617,461],[612,490],[612,520],
    [614,550],[622,580],[631,610],[641,640],[650,670],[653,686],[639,692],[613,696],[581,699],
    [545,700],[509,701],[475,701],[438,700],[403,699],[368,696],[342,692],[327,687],[330,670],
    [338,640],[347,610],[355,580],[363,550],[365,524],[363,495],[358,469],[351,442],[348,416],
    [348,391],[351,365],[356,338],[360,312],[362,290]
  ]);
  const workoutLeggingsOutline = workoutOutline([
    [328,685],[352,691],[382,696],[420,698],[456,700],[489,700],[523,699],[560,698],[600,695],
    [628,690],[650,685],[657,711],[665,740],[671,771],[673,801],[672,827],[669,851],[665,876],
    [660,901],[656,926],[650,951],[644,980],[639,1011],[635,1041],[635,1070],[637,1101],[646,1131],
    [653,1161],[657,1201],[653,1250],[647,1301],[639,1351],[633,1390],[633,1412],[627,1418],[613,1420],
    [596,1420],[581,1418],[574,1414],[575,1390],[571,1351],[561,1300],[550,1250],[543,1200],[543,1160],
    [540,1130],[532,1100],[523,1070],[518,1040],[516,1010],[514,980],[511,950],[506,925],[501,900],
    [499,875],[493,849],[490,829],[489,817],[486,830],[484,852],[482,875],[477,900],[473,925],
    [467,950],[463,980],[461,1010],[459,1040],[453,1070],[443,1100],[434,1130],[431,1160],[430,1200],
    [421,1250],[410,1300],[399,1350],[397,1390],[399,1412],[393,1417],[379,1419],[362,1419],[348,1416],
    [342,1411],[342,1390],[336,1351],[328,1300],[322,1250],[319,1200],[323,1160],[331,1130],[339,1100],
    [343,1070],[342,1040],[340,1010],[335,980],[329,950],[323,925],[318,900],[314,875],[310,850],
    [307,826],[306,800],[309,770],[314,740],[322,710]
  ]);
  const harperOutline = workoutOutline([
    [360,585],[386,593],[426,600],[468,602],[502,603],[535,599],[571,596],[607,588],[624,582],
    [631,612],[640,641],[650,680],[660,715],[668,749],[673,780],[673,821],[670,850],[667,880],
    [664,920],[662,960],[661,1000],[660,1040],[659,1080],[658,1120],[660,1160],[662,1200],
    [665,1250],[666,1300],[669,1350],[670,1400],[672,1416],[664,1424],[644,1430],[620,1434],
    [591,1436],[566,1433],[545,1428],[530,1422],[532,1400],[530,1350],[528,1300],[527,1250],
    [525,1200],[523,1160],[521,1120],[519,1080],[517,1040],[512,1000],[508,960],[504,920],
    [500,880],[497,850],[493,820],[492,784],[488,819],[486,850],[484,880],[479,920],[474,960],
    [470,1000],[466,1040],[462,1080],[459,1120],[457,1160],[455,1200],[452,1250],[450,1300],
    [449,1350],[449,1400],[451,1420],[442,1426],[423,1431],[397,1436],[369,1437],[345,1434],
    [325,1427],[314,1420],[313,1400],[315,1350],[317,1300],[319,1250],[321,1200],[323,1160],
    [324,1120],[324,1080],[324,1040],[324,1000],[323,960],[320,920],[316,880],[313,850],
    [311,820],[310,780],[313,750],[321,715],[331,680],[343,644],[353,612]
  ]);
  const lexiOutline = [
    [355,600],[382,608],[414,615],[450,620],[484,624],[519,622],[553,616],[588,610],[614,600],
    [625,627],[634,652],[644,681],[653,710],[661,747],[665,780],[667,815],[666,850],[664,880],
    [661,920],[657,960],[654,1000],[651,1040],[650,1080],[651,1120],[650,1160],[653,1200],
    [653,1250],[653,1300],[653,1350],[652,1400],[654,1438],[644,1443],[619,1450],[590,1450],
    [561,1447],[541,1443],[524,1439],[532,1400],[529,1350],[527,1300],[525,1250],[523,1200],
    [521,1160],[519,1120],[518,1080],[517,1040],[510,1000],[506,960],[501,920],[495,880],
    [492,850],[489,823],[486,804],[482,823],[477,850],[473,880],[469,920],[464,960],[459,1000],
    [456,1040],[452,1080],[450,1120],[448,1160],[448,1200],[448,1250],[447,1300],[447,1350],
    [446,1400],[451,1438],[441,1443],[421,1448],[396,1450],[371,1450],[345,1447],[325,1444],
    [318,1438],[320,1400],[318,1350],[317,1300],[317,1250],[317,1200],[320,1160],[322,1120],
    [324,1080],[323,1040],[319,1000],[316,960],[314,920],[311,880],[308,850],[306,815],
    [308,780],[313,753],[322,716],[333,680],[343,650],[349,625]
  ];
  const whiteKaylaOutline = [
    [437,218],[443,234],[454,255],[466,271],[486,279],[504,272],[519,257],[531,235],[535,218],
    [545,235],[555,250],[588,265],[632,280],[657,295],[673,320],[684,350],[693,390],[707,460],
    [717,510],[724,550],[730,580],[742,640],[746,695],[743,740],[746,770],[749,793],
    [723,796],[694,797],[689,770],[684,740],[667,695],[649,640],[631,580],[626,550],[620,510],
    [614,510],[613,550],[621,580],[638,640],[654,695],[667,740],[656,770],[646,785],[632,800],
    [620,810],[604,820],[581,829],[556,835],[526,838],[482,839],[447,838],[422,835],[396,830],
    [374,820],[358,810],[345,800],[331,785],[321,770],[308,740],[321,695],[337,640],
    [353,580],[357,550],[359,510],[350,510],[345,550],[339,580],[324,640],[305,695],[289,740],
    [285,770],[282,794],[255,795],[229,796],[230,770],[232,740],[228,695],[232,640],
    [244,580],[250,550],[257,510],[263,460],[276,390],[286,350],[298,320],[307,305],[316,295],
    [331,285],[357,275],[386,265],[417,250],[428,235]
  ];
  const blackKaylaOutline = [
    [439,222],[446,253],[455,272],[469,287],[490,305],[510,287],[527,274],[534,251],[536,225],
    [552,245],[574,266],[609,275],[637,285],[659,295],[680,320],[691,350],[699,390],[711,460],
    [721,510],[729,550],[735,580],[742,640],[752,695],[748,740],[748,770],[750,805],
    [721,806],[691,807],[687,770],[677,740],[663,695],[650,640],[625,557],[623,576],[628,610],
    [645,640],[657,695],[666,740],[673,770],[664,785],[649,800],[637,810],[621,820],[590,835],
    [566,841],[538,845],[491,845],[441,845],[413,842],[380,835],[345,820],[331,810],[321,800],
    [311,785],[304,770],[311,740],[320,695],[334,640],[348,605],[357,580],[360,553],[349,598],
    [329,640],[312,695],[297,740],[287,770],[285,805],[254,805],[227,806],[229,770],[226,740],
    [224,695],[241,640],[240,580],[246,550],[254,510],[264,460],[277,390],[286,350],[297,320],
    [307,305],[319,295],[342,285],[369,275],[405,261],[423,243]
  ];
  function fittedPhotoLayer(src, ...outlines) {
    // Return to the start of each outline so the two open blazer fronts share a zero-width edge.
    const points = outlines.flatMap(outline => [...outline, outline[0]]);
    return {
      src,
      clipPath: `polygon(${points.map(([x,y])=>`${x/984*100}% ${y/1599*100}%`).join(', ')})`
    };
  }
  const oatmealSweaterOutline = [
    [422,251],[429,267],[444,278],[464,285],[487,288],[511,285],[529,278],[542,267],[549,251],
    [570,263],[598,271],[632,280],[659,293],[677,320],[688,350],[695,400],[696,450],[698,500],
    [705,550],[718,600],[726,650],[732,700],[739,745],[743,775],[744,794],[720,795],[695,797],
    [690,758],[683,730],[672,700],[653,650],[637,600],[625,550],[621,509],[623,466],[614,467],
    [607,500],[610,550],[625,600],[642,650],[654,700],[660,729],[658,746],[627,751],[578,758],
    [528,762],[485,763],[441,762],[395,758],[347,754],[317,747],[316,730],[322,700],[333,650],
    [349,600],[366,550],[364,500],[356,468],[353,466],[352,505],[347,550],[333,600],[320,650],
    [302,700],[292,730],[284,770],[282,797],[257,796],[232,799],[233,770],[236,745],[240,700],
    [247,650],[256,600],[268,550],[275,500],[276,450],[277,400],[285,350],[295,320],[307,300],
    [330,285],[363,275],[391,268],[406,259]
  ];
  const ankleBootLeft = [
    [336,1399],[349,1404],[373,1404],[394,1400],[400,1398],[404,1413],[402,1430],[400,1450],
    [402,1471],[408,1498],[410,1519],[410,1538],[387,1545],[385,1564],[372,1573],[351,1577],
    [331,1577],[312,1571],[306,1562],[305,1543],[311,1527],[322,1509],[329,1487],[334,1468],
    [335,1443],[335,1416]
  ];
  const ankleBootRight = [
    [576,1399],[596,1404],[620,1405],[637,1400],[641,1405],[639,1429],[641,1458],[644,1485],
    [654,1508],[665,1529],[671,1546],[671,1565],[660,1574],[642,1577],[620,1577],[603,1573],
    [592,1565],[588,1546],[567,1539],[566,1514],[569,1497],[573,1473],[574,1450],[572,1429],[571,1413]
  ];
  const casualPhoto = 'assets/studio/photos/balanced-casual.png';
  const dressPhoto = 'assets/studio/photos/balanced-dress.png';
  const soriyaPhoto = 'assets/studio/photos/balanced-soriya-top.png';
  const workoutPhoto = 'assets/studio/photos/balanced-forest-workout.png';
  const workoutTransform = 'translateX(0.7%) scaleX(1.02)';
  // Hide the base toes and its foot shadow once fitted shoes have loaded.
  const shoeBaseClip = 'inset(0 0 7.45% 0)';
  const sneakersWithTrousers = {
    ...fittedPhotoLayer(casualPhoto,sneakersWithTrousersLeft,sneakersWithTrousersRight),baseClipPath:shoeBaseClip
  };
  const capriceHeels = {
    src:'assets/studio/photos/balanced-caprice-heels.png',
    clipPath:'inset(88.2% 0 0)',
    baseClipPath:'inset(0 0 11.8%)',
    behindClothes:true
  };
  const whiteKaylaPhoto='assets/studio/photos/balanced-kayla-white.png';
  const blackKaylaPhoto='assets/studio/photos/balanced-kayla-black.png';
  const oatmealSweaterPhoto='assets/studio/photos/balanced-oatmeal-sweater.png';
  const berryWorkoutPhoto='assets/studio/photos/balanced-berry-workout.png';
  const berryWorkoutTransform='scaleX(1.012)';
  const berryTankOutline = [
    [365,274],[383,269],[398,263],[400,284],[402,318],[405,341],[413,353],[426,358],
    [451,360],[486,362],[522,361],[550,357],[562,351],[568,338],[572,312],[574,284],[575,262],
    [593,268],[612,273],[608,295],[606,318],[607,340],[613,365],[619,390],[622,414],[620,434],
    [615,459],[609,482],[606,510],[603,539],[608,559],[618,588],[628,618],[639,650],[648,681],
    [649,693],[633,701],[610,706],[575,710],[537,712],[488,714],[447,713],[407,710],[375,707],
    [350,703],[331,698],[325,692],[329,673],[337,645],[349,610],[360,571],[366,541],[367,513],
    [363,489],[357,463],[353,441],[352,414],[355,390],[360,366],[368,342],[371,322],[370,299]
  ];
  const berryShortsOutline = [
    [326,689],[351,692],[398,695],[444,696],[490,698],[534,697],[580,695],[623,692],[649,689],
    [658,726],[665,754],[669,779],[671,807],[670,835],[665,866],[660,891],[655,919],[650,938],
    [641,947],[622,952],[593,955],[559,955],[532,953],[513,948],[506,941],[502,921],[498,896],
    [494,868],[491,843],[490,818],[489,810],[487,835],[487,856],[483,884],[477,910],[472,936],
    [466,946],[450,951],[427,954],[393,955],[366,954],[344,951],[331,944],[325,931],[321,908],
    [316,883],[310,855],[306,829],[305,801],[307,775],[311,751],[318,723]
  ];
  const lavenderJacketOutline = [
    [436,233],[445,245],[458,251],[474,256],[489,258],[507,255],[522,249],[533,241],[538,232],
    [547,247],[561,260],[581,269],[605,276],[633,283],[654,291],[669,304],[681,325],[689,350],
    [695,380],[698,411],[698,462],[698,493],[701,522],[709,552],[718,586],[725,620],[729,653],
    [733,690],[737,724],[740,751],[744,774],[744,793],[721,792],[701,794],[698,771],[692,746],
    [684,716],[675,686],[664,654],[652,623],[641,592],[631,561],[626,531],[621,501],[616,475],
    [614,460],[609,485],[606,514],[605,548],[612,575],[624,607],[637,641],[646,671],[655,699],
    [654,707],[640,713],[614,719],[583,724],[549,726],[491,727],[443,727],[404,724],[367,720],
    [341,714],[324,707],[323,700],[332,669],[344,635],[357,602],[366,565],[369,535],[367,503],
    [363,480],[357,460],[352,483],[348,510],[345,538],[339,568],[328,605],[316,641],[307,672],
    [298,703],[290,731],[281,766],[278,793],[258,793],[233,796],[232,777],[235,751],[240,723],
    [244,689],[247,655],[250,622],[255,589],[262,557],[270,525],[275,495],[276,464],[275,421],
    [276,389],[282,360],[290,334],[301,312],[314,299],[332,287],[358,281],[382,275],[404,268],
    [420,255],[430,241]
  ];
  // Stretch from the cuff line so the collar and shoulders reach the base model's neckline.
  const whiteKaylaTransform='scale(1.012, 1.028)';
  const blackKaylaTransform='scaleY(1.025)';
  const dardenCrewneckStyle = { className: 'studio-darden-crewneck', lettering: 'DARDEN', transform: 'scaleX(1.025)' };
  // These points isolate the four new garments on the shared 984 × 1599 model frame.
  const rainTrenchLeft = [
    [393,236],[438,233],[426,256],[420,289],[427,324],[448,376],[452,420],[451,550],
    [452,649],[450,762],[446,845],[435,913],[385,914],[324,906],[289,897],[286,874],
    [296,810],[306,749],[321,675],[334,615],[347,550],[350,502],[345,542],[330,613],
    [313,695],[298,757],[291,810],[268,811],[222,816],[220,786],[226,710],[233,654],
    [247,582],[258,515],[265,450],[278,373],[291,321],[310,299],[333,274],[365,257]
  ];
  const rainTrenchRight = [
    [548,233],[588,235],[620,251],[646,274],[670,299],[685,320],[695,364],[705,424],[714,501],
    [724,562],[734,625],[743,696],[750,750],[756,801],[755,816],[719,811],[687,812],
    [678,760],[667,705],[650,638],[631,571],[622,517],[624,559],[636,616],[657,687],
    [672,744],[685,810],[694,876],[683,895],[642,906],[590,913],[548,915],[542,872],
    [534,813],[530,752],[528,664],[527,558],[527,440],[532,368],[547,331],[556,298],[554,269]
  ];
  const rainBootLeft = [
    [336,1405],[356,1409],[379,1409],[401,1405],[401,1443],[405,1470],[410,1494],[411,1529],
    [405,1542],[394,1549],[390,1563],[378,1574],[345,1578],[320,1573],[307,1564],
    [304,1549],[309,1530],[319,1511],[328,1485],[334,1458]
  ];
  const rainBootRight = [
    [574,1405],[596,1408],[622,1409],[640,1405],[640,1442],[644,1470],[651,1495],[663,1520],
    [672,1536],[675,1552],[671,1568],[655,1576],[626,1579],[605,1574],[589,1565],
    [584,1550],[568,1542],[565,1523],[566,1496],[572,1463]
  ];
  const summerTrousersOutline = [
    [319,705],[354,714],[400,720],[454,725],[491,725],[542,724],[594,719],[654,704],
    [666,733],[672,759],[675,790],[674,822],[670,860],[664,892],[660,928],[654,994],
    [651,1060],[650,1102],[654,1188],[657,1267],[655,1342],[654,1397],[650,1430],[644,1466],
    [628,1477],[603,1471],[578,1473],[550,1480],[542,1460],[535,1422],[531,1370],[527,1300],
    [523,1220],[520,1143],[515,1085],[510,1040],[505,995],[501,955],[498,917],[495,887],[492,856],
    [491,836],[488,845],[484,877],[480,915],[476,957],[472,994],[468,1030],[465,1068],[461,1117],
    [457,1165],[453,1220],[449,1275],[445,1338],[440,1398],[434,1437],[426,1466],[422,1480],
    [397,1474],[372,1473],[351,1476],[332,1478],[325,1462],[321,1434],[316,1365],[315,1290],
    [316,1220],[319,1168],[324,1113],[323,1047],[319,986],[315,932],[308,874],[304,843],
    [301,813],[302,783],[305,754],[311,727]
  ];
  const navyMidiOutline = [
    [355,278],[379,273],[384,292],[392,308],[448,312],[489,311],[540,310],[581,307],[588,289],
    [592,273],[621,279],[615,322],[620,368],[624,393],[623,425],[617,454],[608,478],[600,508],
    [594,539],[599,565],[612,589],[628,618],[641,645],[649,669],[659,700],[668,748],[670,788],
    [665,832],[658,874],[655,916],[652,961],[651,1008],[652,1077],[653,1137],[656,1197],
    [657,1254],[656,1285],[617,1296],[557,1301],[489,1303],[427,1302],[366,1299],
    [317,1291],[315,1264],[318,1215],[320,1170],[321,1111],[323,1047],[322,995],[319,943],
    [314,893],[308,852],[303,816],[300,783],[302,754],[310,716],[320,679],[333,643],
    [346,612],[361,587],[372,562],[375,538],[371,512],[363,482],[355,454],[350,424],
    [348,392],[355,361],[362,328],[363,306]
  ];
  const weatherLayer = (file,bounds,...outlines) => ({
    ...fittedPhotoLayer(`assets/studio/photos/${file}.png`,...outlines), thumbnailBounds: bounds
  });
  const balancedLayers = {
    [rainTrench]:weatherLayer('balanced-insulated-trench',[218,229,757,916],rainTrenchLeft,rainTrenchRight),
    [rainBoots]:{
      ...weatherLayer('balanced-chelsea-rain-boots',[303,1403,676,1580],rainBootLeft,rainBootRight),
      behindClothes:true,baseClipPath:'inset(0 0 11.75%)'
    },
    [summerTrousers]:{
      ...weatherLayer('balanced-lightweight-trousers',[300,703,676,1481],summerTrousersOutline),
      legMaskEnd:'92.5%'
    },
    [navyMidi]:weatherLayer('balanced-navy-cocktail-midi',[299,272,671,1304],navyMidiOutline),
    [demo.denimIds.harper]:{
      ...fittedPhotoLayer('assets/studio/photos/balanced-harper-jeans.png',harperOutline),
      transform:'translateX(.8%) scaleX(1.065)',
      legMaskEnd:'89.7%'
    },
    [demo.denimIds.lexi]:{
      ...fittedPhotoLayer('assets/studio/photos/balanced-lexi-jeans.png',lexiOutline),
      transform:'scaleX(1.07)',
      legMaskEnd:'90.5%'
    },
    [demo.denimIds.kaylaWhite]:{...fittedPhotoLayer(whiteKaylaPhoto,whiteKaylaOutline),transform:whiteKaylaTransform},
    [demo.denimIds.kaylaBlack]:{...fittedPhotoLayer(blackKaylaPhoto,blackKaylaOutline),transform:blackKaylaTransform},
    [demo.knitwearIds.sweater]:fittedPhotoLayer(oatmealSweaterPhoto,oatmealSweaterOutline),
    [demo.dardenCrewneckId]:{
      ...fittedPhotoLayer(oatmealSweaterPhoto,oatmealSweaterOutline), ...dardenCrewneckStyle
    },
    [demo.knitwearIds.boots]:{
      ...fittedPhotoLayer('assets/studio/photos/balanced-black-ankle-boots.png',ankleBootLeft,ankleBootRight),
      baseClipPath:'inset(0 0 12.05%)',
      behindClothes:true
    },
    'demo-rain-jacket':fittedPhotoLayer('assets/studio/photos/balanced-rain-jacket.png',rainJacketLeft,rainJacketRight),
    'demo-workout-tank':{...fittedPhotoLayer(workoutPhoto,workoutTankOutline),transform:workoutTransform},
    'demo-workout-leggings':{
      ...fittedPhotoLayer(workoutPhoto,workoutLeggingsOutline),
      transform:workoutTransform,
      legMaskEnd:'90.65%'
    },
    [demo.workoutIds.tank]:{...fittedPhotoLayer(berryWorkoutPhoto,berryTankOutline),transform:berryWorkoutTransform},
    [demo.workoutIds.shorts]:{...fittedPhotoLayer(berryWorkoutPhoto,berryShortsOutline),transform:berryWorkoutTransform},
    [demo.workoutIds.jacket]:{
      ...fittedPhotoLayer('assets/studio/photos/balanced-lavender-training-jacket.png',lavenderJacketOutline),
      transform:'translateX(-.2%) scaleX(1.035)',
      coversArms:true
    },
    [demo.capriceHeelId]:capriceHeels,
    [demo.soriyaTopId]:fittedPhotoLayer(soriyaPhoto,soriyaTopOutline),
    [demo.soriyaShortsId]:fittedPhotoLayer('assets/studio/photos/balanced-soriya-shorts.png',soriyaShortsOutline),
    [demo.paisleighSkirtId]:{
      ...fittedPhotoLayer('assets/studio/photos/balanced-paisleigh-skirt.png',paisleighSkirtOutline),
      transform:'translateX(1.12%)'
    },
    'demo-top':fittedPhotoLayer(casualPhoto,balancedTeeOutline),
    'demo-pants':fittedPhotoLayer(casualPhoto,balancedTrousersOutline),
    'demo-dress':fittedPhotoLayer(dressPhoto,balancedDressOutline),
    'demo-shoes':{...fittedPhotoLayer(dressPhoto,balancedSneakerLeft,balancedSneakerRight),baseClipPath:shoeBaseClip},
    'demo-blazer':fittedPhotoLayer('assets/studio/photos/balanced-casual-layer.png',balancedBlazerLeft,balancedBlazerRight)
  };
  // Under the blazer, show the center of each top through the opening between the lapels.
  const blazerOpening = (outline,hem=1599) => outline.map(([x,y]) => [Math.max(375, Math.min(x,600)),Math.min(y,hem)]);
  const topsUnderBlazer = {
    [demo.denimIds.kaylaWhite]:{...fittedPhotoLayer(whiteKaylaPhoto,blazerOpening(whiteKaylaOutline,745)),transform:whiteKaylaTransform},
    [demo.denimIds.kaylaBlack]:{...fittedPhotoLayer(blackKaylaPhoto,blazerOpening(blackKaylaOutline,745)),transform:blackKaylaTransform},
    [demo.knitwearIds.sweater]:fittedPhotoLayer(oatmealSweaterPhoto,blazerOpening(oatmealSweaterOutline,745)),
    [demo.dardenCrewneckId]:{
      ...fittedPhotoLayer(oatmealSweaterPhoto,blazerOpening(oatmealSweaterOutline,745)), ...dardenCrewneckStyle
    },
    [demo.workoutIds.tank]:{...fittedPhotoLayer(berryWorkoutPhoto,blazerOpening(berryTankOutline)),transform:berryWorkoutTransform},
    'demo-top':fittedPhotoLayer(casualPhoto,blazerOpening(balancedTeeOutline)),
    [demo.soriyaTopId]:fittedPhotoLayer(soriyaPhoto,blazerOpening(soriyaTopOutline)),
    'demo-workout-tank':{...fittedPhotoLayer(workoutPhoto,blazerOpening(workoutTankOutline)),transform:workoutTransform}
  };
  function fittedLayer(presetId,item,{underBlazer=false,withTrousers=false}={}) {
    const id = fittedSourceId(item);
    if (presetId!=='balanced' || !Object.hasOwn(balancedLayers,id) || !matchesOriginal(item,true)) return null;
    if (underBlazer && Object.hasOwn(topsUnderBlazer,id)) return topsUnderBlazer[id];
    if (id==='demo-shoes' && withTrousers) return sneakersWithTrousers;
    return balancedLayers[id];
  }

  const graphiteAlignOutline = [
    [344,642],[368,650],[405,657],[446,661],[488,663],[530,662],[572,657],[608,651],[634,642],
    [639,665],[644,685],[651,710],[663,745],[669,775],[672,805],[671,832],[669,847],[665,870],
    [658,902],[652,934],[647,968],[642,1000],[639,1033],[639,1066],[639,1099],[645,1132],
    [654,1165],[660,1198],[661,1231],[658,1264],[654,1297],[648,1330],[643,1363],[637,1396],
    [634,1419],[633,1441],[619,1444],[601,1444],[586,1442],[579,1439],[578,1419],[575,1396],
    [569,1363],[562,1330],[555,1297],[548,1264],[544,1231],[543,1198],[543,1165],[539,1132],
    [529,1099],[522,1066],[518,1033],[514,1000],[510,968],[503,934],[497,902],[491,870],[489,847],
    [488,840],[486,847],[484,870],[478,902],[472,934],[465,968],[461,1000],[457,1033],[453,1066],
    [446,1099],[435,1132],[430,1165],[430,1198],[429,1231],[424,1264],[418,1297],[411,1330],
    [404,1363],[399,1396],[396,1419],[397,1442],[385,1445],[366,1446],[351,1444],[342,1441],
    [341,1419],[337,1396],[331,1363],[326,1330],[321,1297],[318,1264],[316,1231],[317,1198],
    [322,1165],[331,1132],[337,1099],[337,1066],[336,1033],[332,1000],[328,968],[322,934],
    [316,902],[311,870],[308,847],[307,832],[307,805],[310,775],[317,745],[328,710],[335,685],[341,665]
  ];
  const graphiteAlignLayer = {
    ...fittedPhotoLayer('assets/studio/photos/balanced-align-28-graphite-grey.png',graphiteAlignOutline),
    transform:'scaleX(1.012)',
    legMaskEnd:'90.2%'
  };

  function fittedProductLayer(presetId,item,options) {
    if (item?.origin!=='owned' || item.image!=='' || !item.productUrl) return null;
    const reference = demo.productReference(item.productUrl);
    if (reference?.category!==item.category) return null;
    if (reference.id===demo.graphiteAlignId) return presetId==='balanced' ? graphiteAlignLayer : null;
    const original = expected.find(piece=>piece.id===reference.id);
    return original ? fittedLayer(presetId,original,options) : null;
  }

  function lookup(profile,items,{allowDemo=false,allowSamples=false,overrides={}}={}) {
    if((!allowDemo && !allowSamples) || Object.keys(overrides).length || !shapes.includes(profile.shape || 'balanced'))return null;
    const origin = allowSamples ? 'sample' : 'demo';
    if(!items.every(item => item.origin===origin && matchesOriginal(item,allowSamples)))return null;
    const ids = new Set(items.map(fittedSourceId));
    const key=Object.keys(outfits).find(name=>outfits[name].length===items.length && outfits[name].every(id=>ids.has(id)));
    if(!key)return null;
    return {src:`assets/studio/photos/${profile.shape || 'balanced'}-${key}.png`,key,name:names[key],style:styles[key]};
  }
  function isFittedOutfit(items) {
    if (!items.every(item=>item && fittedLayer('balanced',item))) return false;
    const categories = new Set(items.map(item=>item.category));
    const hasBase = categories.has('Dresses')
      ? !categories.has('Tops') && !categories.has('Bottoms')
      : categories.has('Tops') && categories.has('Bottoms');
    return categories.size===items.length && categories.has('Shoes') && hasBase;
  }

  function suggest(items,{occasion,weather,rain=false,rediscover=false,useSamples=false},underused) {
    const rainy = rain || weather==='rain';
    const band = weather==='rain' ? 'mild' : weather;
    const origin = useSamples ? 'sample' : 'demo';
    const available = new Map(items.filter(item=>item.origin===origin && item.availability!=='laundry')
      .map(item=>[fittedSourceId(item),item]));
    const options = rainy ? [...suggestedOutfits].sort((a,b)=>Number(!!b.style.rainLayer)-Number(!!a.style.rainLayer)) : suggestedOutfits;
    const seen = new Set();
    const looks = options.flatMap(({key,name,itemIds,style})=>{
      if (style.rainOnly && !rainy) return [];
      if(!style.occasions.includes(occasion) || !style.temperatures.includes(band) || (rainy && !style.shelteredRain && !style.rainLayer)) return [];
      if (rainy && !style.rainLayer) {
        if (!available.has(rainJacketId)) return [];
        itemIds = [...itemIds.filter(id=>expected.find(item=>item.id===id)?.category!=='Layers'),rainJacketId];
        name = rainyTitles[key] || 'Outfit with a rain jacket';
        style = {...style,rainLayer:true,when:occasion==='Formal' || occasion==='Going out'
          ? 'Wear the rain jacket on the way to your event, then take it off indoors.'
          : 'Wear the rain jacket while outdoors and remove it once you’re inside.'};
      }
      const pieces=itemIds.map(id=>available.get(id));
      if(pieces.some(item=>!item || !fittedLayer('balanced',item))) return [];
      if (rainy) {
        const signature = [...itemIds].sort().join('|');
        if (seen.has(signature)) return [];
        seen.add(signature);
      }
      const score=rediscover ? pieces.filter(item=>underused(item)).length/pieces.length : 0;
      return [{key,name,style,itemIds:pieces.map(item=>item.id),occasion,weather,rain:rainy,score}];
    }).sort((a,b)=>b.score-a.score);
    const message = looks.length
      ? `${looks.length} outfit ${looks.length===1?'match':'matches'}. Select a piece to try it on.`
      : 'No demo outfits match these filters. Try a different occasion or conditions.';
    return {looks,message};
  }
  const images=shapes.flatMap(shape=>Object.keys(outfits).map(key=>`assets/studio/photos/${shape}-${key}.png`));
  function missingWardrobeSamples(items) {
    const ids = new Set(items.map(item=>item.id));
    return demo.wardrobe().filter(item=>!ids.has(`sample-${item.id}`) && fittedLayer('balanced',item))
      .map(item=>({...item,id:`sample-${item.id}`,origin:'sample'}));
  }
  function thumbnailFor(item) {
    return fittedSourceId(item)===rainJacketId && matchesOriginal(item,true)
      ? 'assets/demo/black-hooded-rain-jacket.png'
      : item.image;
  }
  const api={lookup,fittedLayer,fittedSourceId,fittedProductLayer,isFittedOutfit,missingWardrobeSamples,thumbnailFor,outfits,images,suggest,styleSummary,standardRainJacket};root.FitCheckPhotoStudio=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
