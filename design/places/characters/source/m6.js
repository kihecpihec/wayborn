const im=(n,x,y,w,h,k,s,W,H)=>{const p={name:n,w,h,fills:[{type:"IMAGE",visible:true,opacity:1,color:{r:0,g:0,b:0,a:1},imageScaleMode:"CROP",imageHash:k,imageTransform:[[s[2]/W,0,s[0]/W],[0,s[3]/H,s[1]/H]]}]};return x===null?<Rectangle {...p} />:<Rectangle x={x} y={y} {...p} />}
const g=(n,x,y,s,w,h)=>im(n,x,y,w||s[2]/2,h||s[3]/2,"f1bf01afe637684dc3436be0f0e1876899e429c7",s,4096,1384)
const q=(n,x,y,s,w,h)=>im(n,x,y,w||s[2]/2,h||s[3]/2,"ce321d6b15c7b2638c629f5da98cb4e6ddc189a6",s,1288,120)
const t=(s,z,c,l,k,p)=><Text font="Signika" size={z} color={c} lineHeight={l} weight={k||"bold"} {...(p||{})}>{s}</Text>
const f=(n,p,...k)=><Frame name={n} {...p}>{k}</Frame>
const W="#F9FAFF",S="#E3C4C0",G="#FFCE51",B="#33202E",C="#472D3E",O="#6A4258",R="#5A3A4A",mid={flex:"row",justify:"center",items:"center"}
const N="#E4EFF6",D="#C9DDEA",P="#2C5878"
const panel=(n,x,y,w,h,...k)=>f(n,{x,y,w,h,bg:P,rounded:20,overflow:"hidden"},t(n,20,W,26,0,{x:24,y:14}),...k)
const cap=(x,y,w,s,k)=>f("Name",{x,y,flex:"row",w,h:18,justify:"center"},t(s,13,k||N,17))
const line=(a,x,y,d)=>a.map((s,k)=>g("Worn",x+k*d,y,s))
return f("M6 · Clothes and skin",{w:1586,h:808,bg:"#241722",overflow:"hidden"},t("Clothes that stand out from the skin",34,W,44,0,{x:40,y:28}),
panel("Duster coat today",40,92,745,226,t("Too close to 5 of the 6 skin tones",15,D,20,600,{x:220,y:18}),...line([[3856,488,210,260],[4,792,210,260],[218,792,210,260],[432,792,210,260],[646,792,210,260],[860,792,210,260]],24,70,118)),
panel("Deep teal, recommended",801,92,745,226,t("Stands out from every skin and hair color",15,D,20,600,{x:270,y:18}),...line([[4,488,210,300],[218,488,210,300],[432,488,210,300],[646,488,210,300],[860,488,210,300],[1074,488,210,300]],24,56,118)),
panel("Plum",40,334,745,226,...line([[1288,488,210,300],[1502,488,210,300],[1716,488,210,300],[1930,488,210,300],[2144,488,210,300],[2358,488,210,300]],24,56,118)),panel("Storm blue",801,334,745,226,...line([[2572,488,210,300],[2786,488,210,300],[3000,488,210,300],[3214,488,210,300],[3428,488,210,300],[3642,488,210,300]],24,56,118)),
panel("Smaller cases: a darker edge where these four touch the skin",40,576,1506,192,...[["Rain slicker, tan skin",[1074,792,252,228],[1330,792,252,228]],["Surveyor vest, peach skin",[1586,792,252,228],[1842,792,252,228]],["Rust poncho, tan skin",[2098,792,252,228],[2354,792,252,228]],["Map poncho, deep skin",[2610,792,252,228],[2866,792,252,228]]].flatMap(([n,a,b],k)=>[g("Today",24+k*372,46,a),g("Proposed",160+k*372,46,b),cap(24+k*372,164,126,"Today"),cap(160+k*372,164,126,"Proposed")])))
