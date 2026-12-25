const g=(n,x,y,s)=>{const p={name:n,w:s[2]/2,h:s[3]/2,fills:[{type:"IMAGE",visible:true,opacity:1,color:{r:0,g:0,b:0,a:1},imageScaleMode:"CROP",imageHash:"cd5adfa14cd58f629c319e1354c3307049db4dd4",imageTransform:[[s[2]/3316,0,s[0]/3316],[0,s[3]/1970,s[1]/1970]]}]};return x===null?<Rectangle {...p} />:<Rectangle x={x} y={y} {...p} />}
const nth=(s,k)=>[s[0]+k*(s[2]+4),s[1],s[2],s[3]]
const t=(s,z,c,l,k,p)=><Text font="Signika" size={z} color={c} lineHeight={l} weight={k||"bold"} {...(p||{})}>{s}</Text>
const f=(n,p,...k)=><Frame name={n} {...p}>{k}</Frame>
const c=(n,s,k)=><Icon name={n.includes(':')?n:'lucide:'+n} size={s} color={k} />
const W="#F9FAFF",G="#FFCE51",K="#141821",mid={flex:"row",justify:"center",items:"center"}
const M=["Smile","Laugh","Happy","Wink","Cheeky","Smirk","Calm","Shy","Surprised","Sleepy","Sad","Angry"]
return f("M7 · Twelve faces",{w:1586,h:704,bg:"#241722",overflow:"hidden"},t("Twelve faces to choose from",34,W,44,0,{x:40,y:28}),...M.map((m,k)=>f(m,{x:40+k%6*254,y:92+Math.floor(k/6)*292,w:236,h:276,bg:"#2C5878",rounded:20,overflow:"hidden"},t(m,20,k?W:G,26,0,{x:20,y:12}),...(k?[]:[f("Default",{x:142,y:12,...mid,w:78,h:26,bg:G,rounded:13},t("Default",13,K,17))]),g("Face",50,46,nth([4,872,272,272],k)),...[[4,1468,102,102],[4,1574,102,102],[4,1680,102,102]].map((s,n)=>g("Face",29+n*63.5,206,nth(s,k))))))
