// Procedural dusk panorama. Regenerate from the web directory with node landscape.cjs.
const sharp=require('sharp'),W=2320,H=1160,B=Buffer.alloc(W*H*3)
let seed=913
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const table=Float32Array.from({length:65536},()=>rnd()-.5)
const at=(x,y)=>table[(x+257*y)&65535]
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
 return (1-v)*(at(i,j)*(1-u)+at(i+1,j)*u)+v*(at(i,j+1)*(1-u)+at(i+1,j+1)*u)
}
const clamp=x=>Math.max(0,Math.min(x,1))
function set(x,y,r,g,b,a=1){
 const k=3*(x+W*y)
 if(y<0||y>=H||x<0||x>=W)return
 B[k]=Math.min(255,Math.max(0,B[k]*(1-a)+r*a))
 B[k+1]=Math.min(255,Math.max(0,B[k+1]*(1-a)+g*a))
 B[k+2]=Math.min(255,Math.max(0,B[k+2]*(1-a)+b*a))
}
for(let x=0;x<W;x++)for(let y=0;y<H;y++){
 let u=x/W,v=y/H,p=Math.abs(u-.48),cloud=noise(x/300,y/40)+noise(x/120,y/18)*.4+noise(x/30,y/6)*.2
 let l=Math.exp(-((v-.56)**2)*13)*(1.1-p*.9)*(1+cloud*.29)
 let aur=Math.exp(-Math.abs(v-.28-.19*Math.sin(u*5+2)-noise(x/430,0)*.1)*16)*(.84+noise(x/14,10)*.37+noise(x/160,8))*(.16+p)
 let t=6*noise(x/2,y/2)
 set(x,y,4+l*39+aur*15+t,10+l*118+aur*93+t,24+l*160+aur*108+t)
}
for(let i=0;i<1300;i++){let x=~~(rnd()*W),y=~~(rnd()*640),r=rnd()**6*1.4+.25
 for(let a=-5;a<=5;a++)for(let j=-5;j<=5;j++)set(x+a,y+j,203,237,255,.85*Math.exp(-(a*a+j*j)/r/r))}
for(let z=0;z<4;z++){
 let curve=[]
 for(let x=0;x<W;x++){
 let edge=Math.abs(x/W-.5)*2
 let h=660+z*100-edge*(190+85*z)-130*Math.exp(-(((edge-.77)*6)**2))*(z===1?1:.36)
 for(let k=250;k>=1;k/=2)h+=noise(x/k,z*173)*k*.72
 curve.push(Math.round(h))
 }
 const sample=x=>curve[Math.max(0,Math.min(W-1,Math.round(x)))]
 for(let x=0;x<W;x++){
 for(let y=curve[x];y<Math.min(H,1040);y++){
 let d=y-curve[x],side=x<W/2?1:-1,warp=noise(x/64,y/88)*48+noise(x/12,y/22)*11
 let u=x+warp-d*.19*side
 let slope=0
 for(let i=2;i<85;i*=2)slope+=(sample(u+i)-sample(u-i))/i
 let light=clamp(.16+side*slope*.059+.25*noise(u/8,y/24))
 let haze=clamp(d/240)*.55,ice=clamp((550+z*28-y+warp*2)/125)
 let lum=(light*(.72+ice*1.2)+haze+noise(x/3,y/4)*.12)*(1-z*.23),base=[.69,.37,.18,.04][z]
 set(x,y,4+29*base+58*lum,10+95*base+100*lum,22+117*base+118*lum)
 }
 }
}
for(let x=0;x<W;x++)for(let y=0;y<H;y++){
 let t=clamp((y/H-.46)/.39);set(x,y,6,12,22,t*t*(3-2*t))
}
sharp(B,{raw:{width:W,height:H,channels:3}}).webp({quality:91}).toFile('public/summit.webp')
