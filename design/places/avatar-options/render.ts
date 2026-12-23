// PROPOSAL (not approved): builds Avatar.fig and the review PNGs from source/*.jsx with OpenPencil's own engine.
// In a folder with @open-pencil/core 0.18 installed: ROOT=<repository> bun <this file, copied there>
import {SceneGraph} from '@open-pencil/scene-graph'
import {renderJSX} from '@open-pencil/core/design-jsx'
import {exportFigFile} from '@open-pencil/core/io/formats/fig'
import {headlessRenderNodes} from '@open-pencil/core/io/formats/raster'
import fs from 'node:fs'
const root=process.env.ROOT+'/',dir=root+'design/places/avatar-options/',g=new SceneGraph(),p=g.getPages()[0]
p.name='Avatar options · for review'
for(const [k,v] of Object.entries(JSON.parse(fs.readFileSync(dir+'source/images.json','utf8'))))g.images.set(k,fs.readFileSync(root+v))
for(const f of ['avatar-a','avatar-b','avatar-board'])await renderJSX(g,fs.readFileSync(dir+`source/${f}.jsx`,'utf8'),{parentId:p.id,pageId:p.id})
const only=process.env.ONLY?.split(','),frames:any[]=[]
for(const row of g.getChildren(p.id))for(const n of row.name.startsWith('M')?[row]:g.getChildren(row.id)){
  const key=n.name.split(' · ')[0]
  frames.push({key,title:n.name.slice(key.length+3),frameId:n.id,export:`review/${key}.png`})
  if(!only||only.includes(key))fs.writeFileSync(dir+`review/${key}.png`,(await headlessRenderNodes(g,p.id,[n.id],{scale:2}))!)
}
fs.writeFileSync(dir+'Avatar.fig',await exportFigFile(g))
fs.writeFileSync(dir+'screens.json',JSON.stringify({status:'Proposal for review, 23 December 2026',page:p.name,frames},null,1)+'\n')
// the overview is only a picture of the phone frames, so it stays out of the editable file
const o=new SceneGraph(),op=o.getPages()[0],phones=frames.filter(f=>!f.key.startsWith('M'))
const pic=(f:any,x:number,y:number)=>{o.images.set(f.key,fs.readFileSync(dir+f.export));return `<Rectangle name="${f.key}" x={${x}} y={${y}} w={350} h={757.5} fills={[{type:"IMAGE",visible:true,opacity:1,color:{r:0,g:0,b:0,a:1},imageScaleMode:"FILL",imageHash:"${f.key}"}]} />`}
const say=(t:string,x:number,y:number)=>`<Text x={${x}} y={${y}} color="#E3C4C0" size={17} weight={800} lineHeight={22}>{${JSON.stringify(t)}}</Text>`
await renderJSX(o,`<Frame name="Overview" w={1580} h={1660} bg="#241722" overflow="hidden">${phones.map((f,i)=>say(`${f.key}  ${f.title}`,40+i%4*384,28+Math.floor(i/4)*816)+pic(f,40+i%4*384,60+Math.floor(i/4)*816)).join('')}</Frame>`,{parentId:op.id,pageId:op.id})
fs.writeFileSync(dir+'overview.png',(await headlessRenderNodes(o,op.id,[o.getChildren(op.id)[0].id],{scale:1}))!)
console.log(frames.length,'frames');process.exit(0)
