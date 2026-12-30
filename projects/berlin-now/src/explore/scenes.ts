import type city from './berlin.json'
import type { Paint } from './motion'
import { windCloth } from './breeze'
import { cinema, ducks, kite, teaGarden } from './outdoors'
import { walk } from './walkers'
import { fountain, butterflies, gardenBackdrop } from './palace'
import { cyclists } from './field'
import { boats } from './watercraft'
import { uBahn, windmill } from './vehicles'
import tegel from './art/tegel.webp?inline'
import palace from './art/charlottenburg.webp?inline'
import field from './art/tempelhof.webp?inline'
import citadel from './art/spandau.webp?inline'
import bridge from './art/oberbaum.webp?inline'
import brewery from './art/kulturbrauerei.webp?inline'
import garden from './art/botanischer-garten.webp?inline'
import mill from './art/britz.webp?inline'
import zoo from './art/friedrichsfelde.webp?inline'
import pavilion from './art/marzahn.webp?inline'
import island from './art/koepenick.webp?inline'

export type SiteId=keyof typeof city.anchors
type Pair=[number,number]
type Illustration={
  name:string, caption:string, close:string, image:string, canvas?:string
  focus:Pair, detail:Pair, lights:Pair[], walks:ReturnType<typeof walk>[]
  flowers?:Pair[], water?:Pair[], foreground?:string
}

// Painting coordinates in a 1672 by 941 frame. The camera, in contrast,
// always uses the same projected Berlin units. The two meet at the anchor.
export const illustrations:Record<Exclude<SiteId,'alexanderplatz'>,Illustration>={
  tegel:{name:'Tegeler See',caption:'테겔 호수',close:'선착장',image:tegel,canvas:'lake',
    focus:[735,470],detail:[599,605],lights:[[320,173],[634,279],[871,462],[1527,577],[1126,343],[993,241],[1377,292]],
    water:[[112,402],[134,683],[338,854],[690,799],[897,772],[1174,866]],
    foreground:'M864 452h15v151h-15Z M322 147h8v169h-16V166Z M749 529l25 -19 20 25v50l-44 20Z M310 663L838 551L852 626L432 754L315 697Z',
    walks:[walk(3,55,19,[85,226],[758,494],[1520,808]), walk(7,58,5,[1415,796],[892,584]),
      walk(14,56,13,[193,296],[744,516]),walk(20,55,11,[1019,574],[1398,722]),
      walk(16,46,23,[244,302],[688,481]),walk(6,50,9,[1190,652],[852,524])]},
  charlottenburg:{name:'Schloss Charlottenburg',caption:'샤를로텐부르크 궁전',image:palace,canvas:'palace',
    focus:[836,470],detail:[825,601],close:'분수 정원',lights:[[163,509],[1510,509],[351,471],[1324,468],[835,444]],
    flowers:[[454,606],[1118,606],[512,837],[1380,804]],
    walks:[walk(7,46,10,[175,511],[621,514]),walk(1,48,13,[1058,517],[1478,510]),
      walk(20,46,7,[1346,530],[827,530],[854,589]),walk(8,53,27,[273,524],[792,528],[804,594]),
      walk(6,57,9,[189,706],[594,710],[665,664]),walk(14,59,4,[1416,714],[1072,718],[998,656]),
      walk(5,60,7,[824,909],[808,813],[688,777],[649,730]),walk(9,60,5,[897,912],[912,820],[1023,749])]},
  tempelhof:{name:'Tempelhofer Feld',caption:'템펠호퍼 펠트',image:field,canvas:'field',
    focus:[850,470],detail:[873,704],close:'활주로',lights:[[331,483],[614,432],[717,352],[817,341],[902,331],[1077,313],[1182,300],[1353,303]],
    walks:[walk(21,38,29,[368,532],[857,461]),walk(0,44,7,[902,502],[642,540]),walk(2,38,8,[684,440],[956,413]),
      walk(9,38,14,[1095,505],[1322,457])]},
  spandau:{name:'Zitadelle Spandau',caption:'슈판다우 요새',image:citadel,
    focus:[828,470],detail:[905,500],close:'성문',lights:[[196,440],[88,615],[945,446],[1118,474],[1464,732]],
    water:[[478,602],[264,729],[1088,810],[1248,724]],flowers:[[1505,843],[327,582]],
    walks:[walk(7,55,12,[362,869],[624,722],[1016,523]),walk(3,51,21,[1051,534],[752,703],[427,893]),
      walk(18,50,5,[424,837],[777,662]),walk(10,54,6,[969,603],[672,758])]},
  oberbaum:{name:'Oberbaumbrücke',caption:'오버바움 다리',image:bridge,
    focus:[842,470],detail:[844,404],close:'고가철도',lights:[[147,676],[416,745],[615,813],[641,475],[1082,475]],
    water:[[444,683],[774,765],[941,881],[1198,727],[1381,829],[1508,747]],
    foreground:'M208 697H330V849H208Z M408 719h15v136h-15Z M607 793h15v124h-15Z',
    walks:[walk(3,47,6,[76,832],[278,916]),walk(1,51,4,[358,839],[563,924]),walk(17,47,6,[428,876],[229,803])]},
  kulturbrauerei:{name:'Kulturbrauerei',caption:'쿨투어브라우어라이',image:brewery,
    focus:[858,470],detail:[438,500],close:'야외 영화관',lights:[[164,762],[495,579],[625,787],[1048,437],[1041,705],[1496,644]],
    foreground:'M612 755h24v167h-24Z M1028 673h25v160h-25Z M154 737h18v136h-18Z',
    walks:[walk(0,59,0,[1020,538],[1132,455],[1134,369]),walk(12,55,13,[1347,574],[1022,589],[431,751]),
      walk(16,62,15,[286,786],[598,765],[1336,623]),walk(21,55,0,[702,681],[996,581]),
      walk(3,61,17,[853,713],[1373,619],[1576,622]),walk(6,61,11,[291,825],[679,829]),
      walk(26,49,8,[1254,554],[1132,462],[1135,384]),walk(7,59,23,[1415,569],[997,652])]},
  'botanischer-garten':{name:'Botanischer Garten',caption:'베를린 식물원',image:garden,
    focus:[921,470],detail:[940,528],close:'온실',lights:[[116,622],[278,767],[737,764],[833,568],[1142,562],[1278,763],[1619,624]],
    flowers:[[307,147],[254,572],[1352,495],[1524,545],[1432,873]],
    walks:[walk(24,69,7,[252,768],[741,751],[931,690],[937,551]),walk(1,67,12,[280,712],[679,709]),
      walk(2,70,8,[896,549],[993,697],[1422,704]),walk(4,73,15,[1340,770],[632,760]),
      walk(27,61,18,[1537,733],[1137,734]),walk(11,62,17,[726,723],[1088,699])]},
  britz:{name:'Britzer Mühle',caption:'브리츠 풍차',image:mill,
    focus:[850,470],detail:[850,300],close:'풍차',lights:[[229,615],[558,635],[669,809],[1187,685],[1262,572],[1132,513]],
    flowers:[[325,891],[1330,765]],foreground:'M656 779H684V941H656Z',
    walks:[walk(5,59,20,[101,744],[710,809],[1533,892]),walk(8,58,10,[1418,892],[811,831],[413,794]),
      walk(12,54,4,[858,701],[624,738],[419,768]),walk(14,59,9,[792,764],[1077,712],[1196,630]),
      walk(19,55,8,[831,680],[863,765],[951,829])]},
  friedrichsfelde:{name:'Schloss Friedrichsfelde',caption:'프리드리히스펠데 궁전',image:zoo,
    focus:[852,470],detail:[891,543],close:'궁전',lights:[[136,483],[607,498],[809,402],[963,388],[1393,399]],
    water:[[343,833],[598,887],[1168,791],[1317,847]],
    walks:[walk(16,59,11,[279,724],[824,664],[1495,566]),walk(8,56,15,[1347,557],[944,614],[904,535]),
      walk(3,56,17,[171,753],[686,683]),walk(7,64,6,[1046,635],[1495,580]),
      walk(2,55,10,[772,667],[969,612],[1175,610])]},
  marzahn:{name:'Gärten der Welt',caption:'세계의 정원',image:pavilion,
    focus:[790,470],detail:[856,389],close:'찻집',lights:[[685,312],[768,336],[865,362],[1001,350],[1098,330],[1207,309],[196,721],[737,704],[1182,757],[601,824],[1296,873]],
    water:[[1002,589],[1190,644],[1357,501]],flowers:[[301,566],[1446,765],[497,817]],
    walks:[walk(14,66,10,[130,628],[468,752],[949,834],[1458,896]),
      walk(4,57,20,[1272,883],[736,823],[357,710]),walk(2,52,3,[1017,828],[710,793],[492,730]),
      walk(21,54,6,[801,794],[597,761],[408,707]),walk(18,54,4,[299,692],[464,743])]},
  koepenick:{name:'Schloss Köpenick',caption:'쾨페니크 궁전',image:island,
    focus:[922,470],detail:[903,470],close:'궁전',lights:[[40,509],[123,561],[485,510],[779,451],[1028,437],[1551,356]],
    water:[[412,834],[768,818],[929,753],[1213,858],[1324,763]],
    walks:[walk(7,61,23,[167,668],[831,617],[1111,568]),walk(4,64,9,[1212,592],[940,614],[778,639]),
      walk(26,64,14,[1185,583],[1514,535]),walk(20,64,4,[674,632],[912,573],[920,505]),
      walk(12,61,16,[1061,590],[734,641],[288,684])]},
}

export function paintScene(id:keyof typeof illustrations,art:HTMLCanvasElement):Paint {
  const info=illustrations[id]
  const foreground=info.foreground?new Path2D(info.foreground):undefined
  const channel=id==='oberbaum'?new Path2D('M0 0H1672V941H755L0 680Z'):undefined
  const islands=channel?new Path2D('M0 0H1672V941H0Z '+info.foreground):undefined
  const fabric=windCloth(id,art)
  if(id==='botanischer-garten')gardenBackdrop(art.getContext('2d')!)
  return (g,t,night,sky,effect)=>{
    if(effect)fabric?.(g,t,effect)
    const calmDay=!night&&sky!=='rain'&&sky!=='snow'&&!effect?.breezy&&!effect?.mist
    if(id==='tempelhof') {
      cyclists(g,t,night)
      if(calmDay)kite(g,t)
    }
    if(id==='kulturbrauerei')cinema(g,t,night)
    if(id==='spandau'||id==='friedrichsfelde')ducks(g,t,id==='spandau')
    if(id==='marzahn')teaGarden(g,t,night,sky!=='snow'&&sky!=='rain')
    if(id==='britz') windmill(g,t*(effect?.breezy?1.85:1))
    if(id==='oberbaum') uBahn(g,t,night)
    if(id==='charlottenburg') fountain(g,t,836,703,1)
    if(id==='koepenick') fountain(g,t,1509,350,.35)
    if(info.flowers&&calmDay) butterflies(g,t,info.flowers)
    if(info.water){
      // Clip boats to the river rather than repainting the entire quay over
      // its snow cover, puddles and reflections.
      g.save()
      if(channel&&islands){g.clip(channel);g.clip(islands,'evenodd')}
      for(const [x,y] of info.water){
        for(let i=0;i<11;i++){
          const a=t*.95+i*2.7+x
          g.fillStyle=night?'#f7cf8e94':'#f9ffffb8'
          g.fillRect(x+Math.cos(a*.34)*67,y+Math.sin(a*.12)*21,5+Math.sin(a)*4,1+i%2)
        }
      }
      boats(g,t,night,id)
      g.restore()
    }
    for(const [i,w] of info.walks.entries()) if(!night||i%3!==1) w(g,t,sky)
    if(foreground && id!=='oberbaum'){
      g.save()
      g.clip(foreground)
      g.drawImage(art,0,0)
      g.restore()
    }
  }
}
