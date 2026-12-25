const im=(n,x,y,w,h,k,s,W,H)=>{const p={name:n,w,h,fills:[{type:"IMAGE",visible:true,opacity:1,color:{r:0,g:0,b:0,a:1},imageScaleMode:"CROP",imageHash:k,imageTransform:[[s[2]/W,0,s[0]/W],[0,s[3]/H,s[1]/H]]}]};return x===null?<Rectangle {...p} />:<Rectangle x={x} y={y} {...p} />}
const g=(n,x,y,s,w,h)=>im(n,x,y,w||s[2]/2,h||s[3]/2,"f1bf01afe637684dc3436be0f0e1876899e429c7",s,4096,1384)
const q=(n,x,y,s,w,h)=>im(n,x,y,w||s[2]/2,h||s[3]/2,"ce321d6b15c7b2638c629f5da98cb4e6ddc189a6",s,1288,120)
const t=(s,z,c,l,k,p)=><Text font="Signika" size={z} color={c} lineHeight={l} weight={k||"bold"} {...(p||{})}>{s}</Text>
const f=(n,p,...k)=><Frame name={n} {...p}>{k}</Frame>
const W="#F9FAFF",S="#E3C4C0",G="#FFCE51",B="#33202E",C="#472D3E",O="#6A4258",R="#5A3A4A",mid={flex:"row",justify:"center",items:"center"}
return g("Member",164,291,[3330,792,126,180])
