import type { Reading, Sky } from '../weather'
import { clamp } from './camera'

export type Preview=Sky|'wind'|'fog'|'storm'|'night'
export type WeatherEffect={
  sky?:Sky, mist:boolean, storm:boolean, breezy:boolean, cloud:number,
  amount:number, speed:number, gust:number, from:number,
}

// Visual thresholds only. A wind effect is never a weather warning.
export function effectFor(value:Reading|Preview|undefined):WeatherEffect {
  const reading=typeof value==='object'?value:undefined
  const mist=value==='fog'||reading?.code===45||reading?.code===48
  const storm=value==='storm'||!!reading&&[95,96,99].includes(reading.code)
  const sky=storm?'rain':mist||value==='wind'?'cloudy':typeof value==='string'&&value!=='night'?value as Sky:reading?.sky
  const speed=reading?.wind?.speed??(value==='wind'?46:storm?38:sky==='rain'?14:sky==='snow'?9:7)
  const gust=reading?.wind?.gust??(value==='wind'?75:storm?64:speed*1.35)
  const breezy=value==='wind'||value==='storm'||!!reading?.wind&&(speed>=35||gust>=55)
  // The model supplies accumulated precipitation for one interval. This is a
  // visual scale, not a conversion to an observed snow depth or water level.
  const amount=sky!=='rain'&&sky!=='snow'?0:reading?.precipitation===undefined?
    (storm?1.32:1):clamp(.72*Math.log1p(2.1*Math.sqrt(reading.precipitation)),0,1.52)
  return {sky,mist,storm,breezy,speed,gust,from:reading?.wind?.from??(sky==='rain'&&!storm?65:248),
    cloud:reading?.cloud??(value==='wind'?55:sky==='cloudy'?88:90),amount}
}

export function maxCover(effect:WeatherEffect){
  return Math.min(1,effect.amount)
}

// Wind direction describes the direction of origin. Project the east and
// south components separately, retaining the same drift across gusts.
export function airflow(fx:WeatherEffect,time:number) {
  const radians=fx.from*Math.PI/180
  const gust=.5-.5*Math.cos(time*1.33+.65*Math.sin(time*.49))
  const strength=Math.min(94,fx.speed+Math.max(0,fx.gust-fx.speed)*gust**3)
  return {east:-strength*Math.sin(radians),south:strength*Math.cos(radians)}
}
