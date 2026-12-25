const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d')
const title = document.querySelector('h1'), control = document.querySelector('button')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const layers = ['meadow','garden'].map(name => {
  const img = new Image()
  img.src = name + '.webp'
  return img
})
const ease = t => (t=Math.min(1,Math.max(0,t)), t*t*(3-2*t))
let elapsed=0, paused=false, last, frame
function draw(){
  const w=canvas.width, h=canvas.height, t=elapsed/1000
  const scale=Math.min(w,h)/32
  const end=h/1580
  // Hold on the smile before revealing the arms and the bow.
  const middle=Math.min(w,h)/310
  const zoom=scale*(middle/scale)**ease((t-5)/14)*(end/middle)**ease((t-19)/11)
  ctx.save()
  ctx.translate(w/2,h/2)
  ctx.scale(zoom,zoom)
  const span=Math.max(w,h)/zoom
  if(span>310){
    ctx.drawImage(layers[1],-1200,-800,2400,1600)
    for(let i=1;i*2400-1200<w/zoom/2;i++){
      ctx.scale(-1,1)
      for(const side of [-1,1])ctx.drawImage(layers[1],side*i*2400-1200,-800,2400,1600)
    }
  }
  if(span>38 && span<399){
    ctx.globalAlpha=1-ease((span-310)/89)
    ctx.drawImage(layers[0],-200,-200,400,400)
  }
  ctx.restore()
  if(t<12){
    ctx.globalAlpha=1-ease((t-6)/6)
    ctx.fillStyle='#092522';ctx.fillRect(0,0,w,h)
    for(let i=0;i<26;i++){
      glow(w*(.5+.51*sin(i*7+t*.03)),h*(.5+.5*cos(i*13+t*.04)),w*.17,'#98ac583e')
    }
    ctx.save();ctx.translate(w/2,h/2)
    ctx.save()
    ctx.scale(zoom,zoom)
    for(let i=0;i<74;i++){
      ctx.rotate(2.4)
      ctx.save()
      ctx.translate(5+i*.54,0)
      ctx.rotate(.54*sin(i*7+t*.7))
      const leaf=ctx.createLinearGradient(0,-2,0,2)
      leaf.addColorStop(0,'#0a2925')
      leaf.addColorStop(.49,'#396647')
      leaf.addColorStop(.5,'#799348')
      leaf.addColorStop(.56,'#244936')
      leaf.addColorStop(1,'#0a2925')
      ctx.fillStyle=leaf
      ctx.beginPath();ctx.moveTo(0,0)
      ctx.bezierCurveTo(4,-2,11,-2,16,0)
      ctx.bezierCurveTo(10,.5,7,3,0,0);ctx.fill()
      ctx.restore()
    }
    ctx.restore()
    for(let i=0;i<18;i++){
      const a=i*2.4,r=(16+i*1.6)*zoom
      narcissus(r*cos(a),r*sin(a),zoom*(5+2*sin(i)),t-.3-i*.13,i)
    }
    narcissus(0,0,zoom*10,t,0)
    ctx.restore();ctx.globalAlpha=1
  }
  sunlight(w,h,t)
  breeze(w,h,t)
  magic(w,h,t)
  dedication(w,h,t)
}
const tau=Math.PI*2, {sin,cos}=Math
function sunlight(w,h,t){
  ctx.save()
  ctx.globalCompositeOperation='screen'
  ctx.translate(w*(.15+.09*sin(t*.32)),-h*.13)
  const light=ctx.createLinearGradient(0,0,0,h*.92)
  light.addColorStop(0,'#ffcb71aa')
  light.addColorStop(1,'#ffbc5000')
  ctx.fillStyle=light
  for(let i=0;i<9;i++){
    ctx.save()
    ctx.rotate(.38-i*.16+.055*sin(i+t*.42))
    ctx.globalAlpha=.07+.06*sin(i+t*.62)
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-h*.09,h);ctx.lineTo(h*.05,h);ctx.fill()
    ctx.restore()
  }
  glow(0,0,h*.58,'#ffb45177')
  ctx.restore()
}
const driftingPetal=new Path2D('M-1 0 Q-.65 -1 .47 -.48 Q.9 -.4 1 0 Q.13 .98 -1 0')
function breeze(w,h,t){
  const m=Math.min(w,h)
  ctx.save()
  for(let i=0;i<19;i++){
    const p=(i*.618+t*(.036+.002*i))%1
    const x=w*(.5+.46*sin(i*7+p*3)+.075*sin(t+i)),y=h*(1.2*p-.1)
    const r=m*(.008+.024*(i%4)/3)
    ctx.save()
    ctx.globalAlpha=(.28+.58*Math.abs(cos(t+i)))*ease((t-3)/3)*ease((Math.abs(x/w-.5)-.12)/.15)
    ctx.translate(x,y);ctx.rotate(i+t*(.5+i*.06))
    ctx.scale(r,r*(.58+.42*sin(t*2+i)))
    const g=ctx.createLinearGradient(0,-.55,0,.5)
    g.addColorStop(0,'#fffbe8');g.addColorStop(.55,'#ffdfaf');g.addColorStop(1,'#cc7764')
    ctx.fillStyle=g;ctx.fill(driftingPetal)
    ctx.restore()
  }
  ctx.restore()
}
const strokes=[...title.querySelectorAll('path')].map(path=>({path,size:path.getTotalLength()}))
const pen=title.querySelector('circle')
const total=strokes.reduce((sum,s)=>sum+s.size,0)
function dedication(w,h,t){
  const f=ease((t-30)/5)
  title.style.opacity=ease((t-29.85)/.55)
  let distance=total*f, p
  for(const {path,size} of strokes){
    path.style.strokeDashoffset=1-Math.max(0,Math.min(distance/size,1))
    path.style.visibility=distance>0?'visible':'hidden'
    if(!p && distance<=size)p=path.getPointAtLength(distance)
    distance-=size
  }
  if(!p)p=strokes.at(-1).path.getPointAtLength(total)
  if(t<29 || t>=36){pen.style.opacity=0;return}

  pen.setAttribute('cx',p.x);pen.setAttribute('cy',p.y)
  pen.style.opacity=1-ease((t-34.6)/.4)
  const b=title.getBoundingClientRect(),ratio=w/innerWidth
  const x=(b.left+p.x*b.width/300)*ratio,y=(b.top+p.y*b.height/90)*ratio
  const a=ease(t-29)
  ctx.save()
  ctx.globalAlpha=1-ease((t-34)/1.5)
  for(let j=0;j<44;j++){
    const r=Math.min(w,h)*(.015+.08*(1-a))*sin(j*3.1+t)
    const px=w*.5+(x-w*.5)*a+r*cos(j+t*3),py=h*.605+(y-h*.605)*a+r*sin(j+t*3)
    glow(px,py,w*.012,'#ffcc54aa')
  }
  ctx.restore()
}
function oval(x,y,a,b,color){
  ctx.fillStyle=color
  ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,tau);ctx.fill()
}
function glow(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'transparent')
  oval(x,y,r,r,g)
}
function narcissus(x,y,size,t,phase){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(.13+phase+.045*sin(t+phase))
  ctx.scale(size,size)
  const open=ease(t/3.6)
  glow(0,0,1.35,'#ffd96c88')
  for(let i=0;i<6;i++){
    ctx.save()
    const f=ease((t-.18*i)/2.75)
    ctx.rotate(i*2.0944+(i>=3?1.047:0)+.16*(1-f))
    ctx.scale(.21+.79*f,.24+.76*f+.018*sin(t*2+i))
    const petal=new Path2D('M0 0 C-.22 -.15 -.49 -.49 -.23 -.79 Q-.08 -.91 0 -1 Q.06 -.93 .21 -.86 C.56 -.5 .16 -.13 0 0')
    const g=ctx.createLinearGradient(-.33,0,.33,0)
    ;['#b98652','#f4e3ba','#fffff6','#fff9ec','#dfbf8c','#fffcec'].forEach((v,j)=>g.addColorStop(j/5,v))
    ctx.fillStyle=g
    ctx.shadowColor='#43221a85';ctx.shadowBlur=size*.065
    ctx.fill(petal);ctx.shadowBlur=0
    ctx.lineWidth=.004;ctx.strokeStyle='#c3985e44'
    for(let k=-6;k<=6;k++){
      ctx.beginPath();ctx.moveTo(0,-.12);ctx.quadraticCurveTo(k*.064,-.6,k*.024,-.92+.021*Math.abs(k));ctx.stroke()
    }
    if(i%2===0){
      const x=.09,y=-.64
      oval(x,y,.044,.049,'#99643166')
      oval(x,y-.009,.04,.043,'#fffdea99')
      oval(x-.014,y-.026,.013,.012,'white')
    }
    ctx.restore()
  }
  ctx.scale(.32+.68*open,.32+.68*open)
  glow(0,0,.64,'#ffb000')
  const cup=ctx.createRadialGradient(0,.04,.02,0,0,.31)
  ;['#7c2804','#b84900','#fa8600','#ffcb23','#fff594'].forEach((v,i)=>cup.addColorStop(i/4,v))
  ctx.beginPath()
  for(let i=0;i<=180;i++){
    const a=tau*i/180,r=.29+.019*sin(13*a)+.012*sin(23*a)
    ctx.lineTo(r*cos(a),r*sin(a))
  }
  ctx.fillStyle=cup;ctx.fill();ctx.strokeStyle='#fff7af';ctx.lineWidth=.011;ctx.stroke()
  for(let i=0;i<7;i++){
    ctx.rotate(tau/7)
    ctx.fillStyle='#ffbc43';ctx.fillRect(-.006,0,.012,.12)
    oval(0,.12,.018,.036,'#fff99c')
  }
  ctx.restore()
}
const wing=new Path2D('M0 0 C.18 -.65 1.24 -1.32 1.15 -.77 Q1.09 -.13 .72 .03 C1.04 .36 .62 .88 .32 .66 Q.08 .48 0 0')
function butterfly(x,y,size,angle,t,i){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle*.74+.15*sin(t*4+i));ctx.scale(size,size)
  for(const side of [-1,1]){
    const rest=i===0?ease((t-3.5)/.5)*(1-ease((t-5)/.4)):0
    ctx.save();ctx.scale(side*(.63+.34*sin(17*t+i+2*sin(4*t))*(1-rest)+rest*.25),1)
    const g=ctx.createLinearGradient(.08,0,1,0)
    g.addColorStop(0,'#472331');g.addColorStop(.4,['#ff921b','#ffefc3','#f78d8c','#92e9df'][i%4]);g.addColorStop(1,'#ffedac')
    ctx.fillStyle=g;ctx.fill(wing);ctx.strokeStyle='#321c26';ctx.lineWidth=.085;ctx.stroke(wing)
    ctx.clip(wing);ctx.lineWidth=.023
    for(let j=-4;j<=4;j++){
      ctx.beginPath();ctx.moveTo(0,.02);ctx.quadraticCurveTo(.52,j*.1,1.2,j*.36);ctx.stroke()
    }
    for(let j=0;j<5;j++)oval(1.05-.049*j,-.77+.15*j,.037,.046,'ivory')
    ctx.restore()
    ctx.strokeStyle='#311826';ctx.lineWidth=.022;ctx.beginPath();ctx.moveTo(0,-.22);ctx.quadraticCurveTo(.1*side,-.58,.24*side,-.53);ctx.stroke()
  }
  oval(0,0,.06,.36,'#301923');ctx.restore()
}
function magic(w,h,t){
  const m=Math.min(w,h)
  for(let i=0;i<88;i++){
    const x=w*(.5+.49*sin(75*i+t*.09)),y=h*(1-(i*.618+t*.026)%1)
    ctx.globalAlpha=.42+.35*sin(i+t*2)
    glow(x,y,m*.022,'#ffcc55');oval(x,y,m*.0025,m*.0025,'#fff7bf')
  }
  ctx.globalAlpha=1
  // The two leading butterflies trace opposite halves of a heart.
  for(let i=0;i<6;i++){
    const side=i%2?1:-1
    const path=time=>{
      let x=w*(.5+side*(.35+.095*sin(time*.8+i*2))),y=h*(.45+.32*cos(time*.59+i*2))
      if(i===0){
        const land=ease((time-1)/3),leave=ease((time-5)/4)
        x=(w*(1.15-.48*land)+m*.06*sin(time*3)*(1-land))*(1-leave)+x*leave
        y=(h*.47-m*(.45-.29*land))*(1-leave)+y*leave
      }
      if(i<2){
        const a=Math.PI*ease((time-23)/6),f=ease((time-21)/2)*(1-ease((time-29)/3))
        x+=(w/2+side*m*.4*sin(a)**3-x)*f
        y+=(h*.46-m*.026*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))-y)*f
      }
      return [x,y]
    }
    if(i<2 && t>23 && t<32){
      ctx.save()
      ctx.globalAlpha=.92*ease((t-23)/2)*(1-ease((t-29)/3))
      ctx.beginPath()
      for(let j=0;j<=120;j++){
        const [u,v]=path(23+Math.min(6,t-23)*j/120)
        ctx.lineTo(u,v)
      }
      ctx.shadowColor='#ffad25';ctx.shadowBlur=m*.017
      ctx.strokeStyle='#ffae4077';ctx.lineWidth=m*.011;ctx.stroke()
      ctx.strokeStyle='#fff9cb';ctx.lineWidth=m*.0035;ctx.stroke()
      ctx.restore()
    }
    const [x,y]=path(t), [px,py]=path(t-.06)
    const size=m*(i===0?.045+.067*(1-ease((t-5)/5)):i===1?.047:.031)*(i?ease((t-6-i*2)/3):1)
    if(!size)continue
    if(i<2)for(let k=1;k<96;k++){
      const [u,v]=path(t-k*(.012+.046*ease((t-23)/3)))
      ctx.globalAlpha=(1-k/96)*.84
      oval(u+m*.006*sin(k*7+t),v+m*.006*cos(k*8),m*.003,m*.003,'#fff2a1')
    }
    ctx.globalAlpha=1
    butterfly(x,y,size,Math.atan2(x-px,py-y+.1),t,i)
  }
}
function tick(now){
  if(last!=null)elapsed+=Math.min(100,now-last)
  last=now
  draw()
  if(elapsed>=36000)control.textContent='replay'
  frame=requestAnimationFrame(tick)
}
function run(){
  cancelAnimationFrame(frame)
  last=null
  if(reduced.matches){elapsed=36000;control.hidden=true;draw();return}
  control.hidden=false
  if(!paused&&!document.hidden)frame=requestAnimationFrame(tick)
}
control.onclick=()=>{
  if(elapsed>=36000){elapsed=0;paused=false}
  else paused=!paused
  control.textContent=paused?'play':'pause'
  run()
}
function resize(){
  const ratio=Math.min(2,devicePixelRatio)
  canvas.width=innerWidth*ratio
  canvas.height=innerHeight*ratio
  draw()
}
try {
  await Promise.all(layers.map(img=>img.decode()))
  resize();run()
  addEventListener('resize',resize)
  reduced.onchange=run
  document.onvisibilitychange=run
}catch{
  title.textContent='Please reload the garden'
  title.style.opacity=1
}
