const im=(n,x,y,w,h,k,s,W,H)=>{const p={name:n,w,h,fills:[{type:"IMAGE",visible:true,opacity:1,color:{r:0,g:0,b:0,a:1},imageScaleMode:"CROP",imageHash:k,imageTransform:[[s[2]/W,0,s[0]/W],[0,s[3]/H,s[1]/H]]}]};return x===null?<Rectangle {...p} />:<Rectangle x={x} y={y} {...p} />}
const g=(n,x,y,s,w,h)=>im(n,x,y,w||s[2]/2,h||s[3]/2,"f1bf01afe637684dc3436be0f0e1876899e429c7",s,4096,1384)
const q=(n,x,y,s,w,h)=>im(n,x,y,w||s[2]/2,h||s[3]/2,"ce321d6b15c7b2638c629f5da98cb4e6ddc189a6",s,1288,120)
const t=(s,z,c,l,k,p)=><Text font="Signika" size={z} color={c} lineHeight={l} weight={k||"bold"} {...(p||{})}>{s}</Text>
const f=(n,p,...k)=><Frame name={n} {...p}>{k}</Frame>
const W="#F9FAFF",S="#E3C4C0",G="#FFCE51",B="#33202E",C="#472D3E",O="#6A4258",R="#5A3A4A",mid={flex:"row",justify:"center",items:"center"}
const N="#E4EFF6",D="#C9DDEA",P="#2C5878"
const panel=(n,x,y,w,h,...k)=>f(n,{x,y,w,h,bg:P,rounded:20,overflow:"hidden"},t(n,20,W,26,0,{x:24,y:14}),...k)
const cap=(x,y,w,s,k)=>f("Name",{x,y,flex:"row",w,h:18,justify:"center"},t(s,13,k||N,17))
return f("M5 · Mix and match",{w:1586,h:432,bg:"#241722",overflow:"hidden"},t("Mix and match",34,W,44,0,{x:40,y:28}),...[["Climbing top","Jeans","Sneakers",[2044,4,252,360]],["Breeze shirt","Trail skirt","Trail boots",[2300,4,252,360]],["Puffer jacket","Jeans","Snow boots",[2556,4,252,360]],["Trail blouse","Linen pants","Climbing shoes",[2812,4,252,360]],["Ridgeline jacket","Climbing pants","Climbing shoes",[3068,4,252,360]],["Spark shirt","Running shorts","Spark shoes",[3324,4,252,360]],["Star coat","Linen pants","Sneakers",[3580,4,252,360]],["Rain slicker","Khaki pants","Rain boots",[3836,4,252,360]]].map(([a,b,c,s],k)=>f("Look "+(k+1),{x:40+k*190,y:92,w:176,h:300,bg:P,rounded:20,overflow:"hidden"},g("Worn",25,28,s),cap(0,226,176,a),cap(0,245,176,b),cap(0,264,176,c))))
