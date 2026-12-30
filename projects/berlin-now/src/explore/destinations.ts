import city from './berlin.json' with { type: 'json' }
import plazaURL from './plaza-c.png?inline'
import { drawPlaza } from './plaza'
import { animatePlaza } from './plaza-life'
import { paintScene, illustrations, type SiteId } from './scenes'
import type { Paint } from './motion'
import { featherScene } from './fringe'
import { drawTegel } from './tegel'

export type Place={
  id:SiteId, name:string, caption:string, close:string, art:HTMLCanvasElement,
  paint:Paint, width:number, height:number, origin:number[], focus:number[], detail:number[],
}

const canvas=(id:string)=>document.getElementById(id) as HTMLCanvasElement
async function decode(src:string) {
  const img=new Image()
  img.src=src
  await img.decode()
  return img
}

export async function destinations():Promise<Place[]> {
  const station=canvas('blocks')
  const plaza=await decode(plazaURL)
  drawPlaza(station,canvas('plaza-edge'),plaza)
  const places:Place[]=[{
    id:'alexanderplatz',name:'Alexanderplatz',caption:'알렉산더플라츠',art:station,
    paint:animatePlaza(station,plaza),width:10.4,height:10.4*941/1672,
    origin:[.737,.455],focus:[836,470],detail:[487.10,371.55],close:'역 앞 광장',
  }]
  drawTegel(canvas('shore'))
  const studies=Object.entries(illustrations).map(async ([key,s])=>{
    const id=key as keyof typeof illustrations
    const img=await decode(s.image)
    const art=s.canvas?canvas(s.canvas):document.createElement('canvas')
    if(!s.canvas) {
      art.id='art-'+id
      document.getElementById('land')!.append(art)
    }
    art.className='painting'
    art.width=img.naturalWidth
    art.height=img.naturalHeight
    const g=art.getContext('2d')!
    g.drawImage(img,0,0)
    featherScene(g)
    const [x,y]=city.anchors[id]
    const origin=id==='tegel'?[.45,.52]:[.5,.5]
    return {id,name:s.name,caption:s.caption,close:s.close,art,paint:paintScene(id,art),
      width:16,height:9,origin,focus:s.focus,
      detail:[x+16*(s.detail[0]/art.width-origin[0]),y+9*(s.detail[1]/art.height-origin[1])]}
  })
  return places.concat(await Promise.all(studies))
}
