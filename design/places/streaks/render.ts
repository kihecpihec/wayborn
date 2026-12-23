// Builds Streaks.fig and the review PNGs from source/*.jsx with OpenPencil's own engine.
// In a folder with @open-pencil/core 0.18 installed: ROOT=<repository> bun <this file, copied there>
import {SceneGraph} from '@open-pencil/scene-graph'
import {renderJSX} from '@open-pencil/core/design-jsx'
import {exportFigFile} from '@open-pencil/core/io/formats/fig'
import {headlessRenderNodes} from '@open-pencil/core/io/formats/raster'
import fs from 'node:fs'
const root=process.env.ROOT+'/',dir=root+'design/places/streaks/',g=new SceneGraph(),p=g.getPages()[0]
p.name='Streaks · for review'
for(const [k,v] of Object.entries(JSON.parse(fs.readFileSync(dir+'source/images.json','utf8'))))g.images.set(k,fs.readFileSync(root+v))
for(const f of ['streaks-a','streaks-b','streaks-board'])await renderJSX(g,fs.readFileSync(dir+`source/${f}.jsx`,'utf8'),{parentId:p.id,pageId:p.id})
const only=process.env.ONLY?.split(','),frames:any[]=[]
for(const row of g.getChildren(p.id))for(const n of row.name.startsWith('M')?[row]:g.getChildren(row.id)){
  const key=n.name.split(' · ')[0]
  frames.push({key,title:n.name.slice(key.length+3),frameId:n.id,export:`review/${key}.png`})
  if(!only||only.includes(key))fs.writeFileSync(dir+`review/${key}.png`,(await headlessRenderNodes(g,p.id,[n.id],{scale:2}))!)
}
fs.writeFileSync(dir+'Streaks.fig',await exportFigFile(g))
fs.writeFileSync(dir+'screens.json',JSON.stringify({status:'Proposal for review, 23 December 2026',page:p.name,frames},null,1)+'\n')
// the review sheet is only a picture of the frames, so it stays out of the editable file
const o=new SceneGraph(),op=o.getPages()[0],put=(k:string)=>{o.images.set(k,fs.readFileSync(dir+`review/${k}.png`));return k}
const pic=(k:string,x:number,y:number,w:number,h:number)=>`<Rectangle name="${k}" x={${x}} y={${y}} w={${w}} h={${h}} fills={[{type:"IMAGE",visible:true,opacity:1,color:{r:0,g:0,b:0,a:1},imageScaleMode:"FILL",imageHash:"${put(k)}"}]} />`
const say=(t:string,x:number,y:number,size:number,lh:number,c='#F9FAFF')=>`<Text x={${x}} y={${y}} color="${c}" size={${size}} weight={800} lineHeight={${lh}}>{${JSON.stringify(t)}}</Text>`
const eight=(from:number,y:number)=>frames.filter(f=>f.key!=='M01').slice(from,from+8).map((f,i)=>say(`${f.key}  ${f.title}`,32+i*302,y,15,20,'#D9CCEB')+pic(f.key,32+i*302,y+30,282,610.3)).join('')
await renderJSX(o,`<Frame name="Overview" w={2460} h={1936} bg="#1F1833" overflow="hidden">${say('The daily loop',32,28,30,38)}${eight(0,80)}${say('Looking back, missed days and the rest',32,756,30,38)}${eight(8,808)}${say('Eight mornings',32,1484,30,38)}<Frame name="Strip" x={-14} y={1536} w={2488} h={390} overflow="hidden">${pic('M01',0,-146,2488,1732.2)}</Frame></Frame>`,{parentId:op.id,pageId:op.id})
fs.writeFileSync(dir+'overview.png',(await headlessRenderNodes(o,op.id,[o.getChildren(op.id)[0].id],{scale:1}))!)
console.log(frames.length,'frames');process.exit(0)
