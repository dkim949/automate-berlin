import { test } from 'node:test'
import assert from 'node:assert/strict'
import { constrain, fit, flight, limit, move, project, unproject } from '../src/explore/camera.ts'

const city={width:1000,height:824}
const desktop={width:1440,height:900}
const mobile={width:390,height:844}
const view={x:488.07,y:371.15,scale:6.25}

test('A cursor stays over the same coordinate through a wheel zoom',()=>{
  const cursor={x:182,y:576}
  const ground=unproject(view,desktop,cursor.x,cursor.y)
  const next=move(view,desktop,city,0,0,Math.exp(.6),cursor)
  const point=project(next,desktop,ground.x,ground.y)
  assert.ok(Math.hypot(point.x-cursor.x,point.y-cursor.y)<1e-8)
})

test('Pinching while moving carries the original midpoint with the fingers',()=>{
  const touch={x:121,y:281}
  const ground=unproject(view,mobile,touch.x,touch.y)
  const next=move(view,mobile,city,39,-75,2,touch)
  const point=project(next,mobile,ground.x,ground.y)
  assert.ok(Math.hypot(point.x-160,point.y-206)<1e-8)
  assert.equal(next.scale,view.scale*2)
})

test('Repeated zoom and pan cycles through the detail boundary do not drift',()=>{
  const a={x:331,y:420}, b={x:370,y:345}
  let next=view
  for(let i=0;i<100;i++){
    next=move(next,desktop,city,39,-75,6,a)
    next=move(next,desktop,city,-39,75,1/6,b)
  }
  assert.ok(Math.hypot(next.x-view.x,next.y-view.y)*next.scale<1e-8)
  assert.equal(next.scale,view.scale)
})

test('The full extent fits in portrait and landscape, and is the zoom-out limit',()=>{
  for(const size of [desktop,mobile,{width:844,height:390},{width:320,height:568}]){
    const home=fit(size,city)
    const start=project(home,size,0,0), end=project(home,size,city.width,city.height)
    assert.ok(start.x>=0 && start.y>=0 && end.x<=size.width && end.y<=size.height)
    assert.deepEqual(move(view,size,city,-55,142,.001),home)
    assert.deepEqual(constrain(view,size,city),view)
    assert.equal(move(view,size,city,0,0,999).scale,limit)
  }
})

test('The shortcut flight zooms out between distant points and lands exactly',()=>{
  const destination={x:284.47,y:209.46,scale:120}
  const start={...view,scale:98}
  assert.deepEqual(flight(start,destination,mobile,0),start)
  assert.deepEqual(flight(start,destination,mobile,1),destination)
  const mid=flight(start,destination,mobile,.5)
  assert.ok(mid.scale>0 && mid.scale<3 && mid.x<start.x && mid.x>destination.x)
})
