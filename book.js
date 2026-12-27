const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s)), body=document.body
const book=$('#book'),sheets=$('#sheets'),modal=$('#modal'),panel=$('#panel'),tray=$('#tray'),reader=$('#reader')
const last=pages.length-1, clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
let prefs={}
try{prefs=JSON.parse(localStorage.getItem('semicolon-v1'))||{}}catch{}
prefs.ink ||= {};prefs.favs ||= []
let single,scale,page=0,focusPage=1,active='',turn=null,drag=null,stroke=null,timer,audio,ambient,muted=true
const reduced=()=>prefs.reduced??matchMedia('(prefers-reduced-motion: reduce)').matches
function persist(verify=false){
 try{
  const value=JSON.stringify(prefs)
  localStorage.setItem('semicolon-v1',value)
  if(verify && localStorage.getItem('semicolon-v1')!==value)throw Error('Write failed')
  return true
 }catch{
  if(!verify)toast('Browser storage full or disabled. Changes are temporary.')
  return false
 }
}
function toast(t){$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',2400)}
function popup(html,wide=false){panel.innerHTML=html;modal.classList.toggle('wide',wide);modal.showModal()}
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
function edition(n,save=true){
 if(!Number.isInteger(n)||n<0||n>2)n=0
 body.dataset.theme=n
 fitText(sheets)
 if(save)updatePosition()
 all('.minis button').forEach((b,i)=>{b.setAttribute('aria-pressed',n===i);b.onclick=()=>edition(i)})
 if(save){prefs.theme=n;persist();toast(all('.minis button')[n].title);noise(.33,.1,900)}
}
edition(prefs.theme||0,false)
const grain=document.createElement('canvas');grain.width=grain.height=190
let ctx=grain.getContext('2d')
for(let i=0;i<20000;i++){ctx.fillStyle=Math.random()<.5?'#6236060b':'#ffffff29';ctx.fillRect(Math.random()*190,Math.random()*190,Math.random()*2,1)}
body.style.setProperty('--grain','url('+grain.toDataURL()+')')
const snowfall=(()=>{
 const el=document.createElement('canvas'),c=el.getContext('2d')
 $('#dust').replaceChildren(el)
 const flakes=Array.from({length:410},()=>({x:Math.random(),y:Math.random(),depth:Math.random(),phase:Math.random()*6.28}))
 let frame,prev=0,time=0
 function draw(now){
  const dt=prev?Math.min(.05,(now-prev)/1000):0
  prev=now;time+=dt
  const w=innerWidth,h=innerHeight,ratio=Math.min(devicePixelRatio,1.5)
  if(el.width!==Math.round(w*ratio)||el.height!==Math.round(h*ratio)){
   el.width=Math.round(w*ratio);el.height=Math.round(h*ratio)
   el.style.width=w+'px';el.style.height=h+'px';c.setTransform(ratio,0,0,ratio,0,0)
  }
  c.clearRect(0,0,w,h)
  const count=Math.min(flakes.length,Math.round(Math.max(100,w*h/5200)*(prefs.snow===1?.45:1)))
  c.fillStyle='#fffefa'
  for(let i=0;i<count;i++){
   const f=flakes[i],d=f.depth
   f.y=(f.y+dt*(23+58*d)/(h+14))%1
   f.x=(f.x+dt*(9+14*d)/(w+96))%1
   const x=f.x*(w+96)-48+Math.sin(time*.85+f.phase)*(9+23*d)
   const y=f.y*(h+14)-7
   c.globalAlpha=.35+.45*d+.12*Math.sin(time*1.3+f.phase)
   c.beginPath();c.arc(x,y,.8+2.45*d*d,0,2*Math.PI);c.fill()
  }
  if(!reduced())frame=requestAnimationFrame(draw)
 }
 function restart(){
  cancelAnimationFrame(frame);prev=0;el.hidden=prefs.snow===0
  if(!document.hidden&&!el.hidden)draw(performance.now())
 }
 document.addEventListener('visibilitychange',restart)
 window.addEventListener('resize',restart)
 matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',restart)
 restart()
 return restart
})()
function noise(duration=.34,volume=.15,hz=1400,delay=0){
 if(muted||!audio)return
 const a=audio,src=a.createBufferSource(),buf=a.createBuffer(1,Math.ceil(a.sampleRate*duration),a.sampleRate),data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const gain=a.createGain(),filter=a.createBiquadFilter(),t=a.currentTime+delay
 src.buffer=buf;filter.type='bandpass';filter.frequency.value=hz;filter.frequency.exponentialRampToValueAtTime(hz*.45,t+duration)
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume,t+duration*.21);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
 src.connect(filter).connect(gain).connect(a.destination);src.start(t)
}
$('#sound').onclick=()=>{
 audio ||= new AudioContext();audio.resume();muted=!muted
 $('#sound').setAttribute('aria-pressed',!muted)
 if(!muted){noise();ambient=setInterval(()=>noise(2,.008,370),1750)}else clearInterval(ambient)
 toast(muted?'Sound off':'Sound on')
}
function fit(){
 const w=innerWidth,h=innerHeight
 const compact=w<=900||h<=540||w<h
 const sideways=compact&&w>h&&h<=540
 single=compact&&(!sideways||w<740)
 body.classList.toggle('single',single)
 body.classList.toggle('compact',compact)
 body.classList.toggle('sideways',sideways)
 const stage=$('#stage')
 const availableWidth=compact?stage.clientWidth-18:w-Math.max(152,w*.14)
 const availableHeight=compact?stage.clientHeight-26:h-100
 scale=Math.max(.1,Math.min(availableWidth/(single?480:960),availableHeight/720,2.6))
 body.style.setProperty('--scale',scale);body.style.setProperty('--half',360*scale+'px')
}
function normalized(n){return n===0||n===last||single?n:n-(1-n%2)}
function spread(n){return single||n===0||n===last?[n]:[n,n+1]}
function shift(n){return single?0:n===0?-240:n===last?240:0}
function make(n,right=false){
 let el=document.createElement('article'),p=pages[n]
 el.className='page'+(right?' right':'');el.dataset.n=n
 el.setAttribute('aria-label',p.title||p.label)
 if(!n||n===last){
 el.classList.add('hard');el.tabIndex=0
 if(n===last){el.classList.add('end');el.innerHTML='<h2>'+p.title+'</h2>'+p.html}
 else{el.setAttribute('role','button');el.setAttribute('aria-label','Open Beyond the Semicolon by Dev Kumar Pal')}
 }else{
 el.style.setProperty('--stack',Math.round(2+15*(right?1-n/last:n/last))+'px')
 el.innerHTML='<div class="stack"></div><div class="paper"><div class="content"><div class="label">'+p.label+'</div>'+(p.title?'<h2>'+p.title+'</h2>':'')+p.html+'</div><div class="folio">— '+n+' —</div><canvas width="960" height="1440"></canvas></div>'+(prefs.favs.includes(n)?'<i class="corner"></i>':'')+(single||!right?'<span class="edge back"></span>':'')+(single||right?'<span class="edge forward"></span>':'')
 paint(el.querySelector('canvas'),n)
 }
 return el
}
function fitText(scope){
 for(const el of scope.querySelectorAll('.content')){
  el.style.transform=''
  el.classList.remove('tight')
  if(el.offsetHeight>667)el.classList.add('tight')
  if(el.offsetHeight>667)el.style.transform='scale('+(667/el.offsetHeight)+')'
 }
}
function drawBook(n){
 sheets.replaceChildren(...spread(n).map((v,i)=>make(v,i===1||v===0)))
 fitText(sheets);sheets.style.transform='translateX('+shift(n)+'px)'
}
function updatePosition(){
 const pos=$('#position')
 pos.textContent=spread(page).join(' – ')+' / '+(last-1)
 pos.setAttribute('aria-label','Jump to page. Current page '+pos.textContent)
}
function render(n,write=true,landed=false){
 page=normalized(clamp(n,0,last));focusPage=spread(page).includes(n)?n:page
 const closed=!page||page===last
 body.classList.toggle('closed',closed)
 if(landed)sheets.style.transform='translateX('+shift(page)+'px)'
 else drawBook(page)
 updatePosition()
 syncTray()
 $('#open').firstChild.nodeValue=page===last?'Open again ':prefs.progress?'Resume reading ':'Open the book '
 if(!closed){prefs.progress=focusPage;persist()}else hideTools()
 if(write){try{history.replaceState(null,'','#'+pages[focusPage].id)}catch{}}
}
function fromURL(){let n=pages.findIndex(p=>p.id===location.hash.slice(1));return Math.max(0,n)}
function step(dir){return dir>0?Math.min(last,page+spread(page).length):Math.max(0,page-1)}
function openTo(){return page===last?1:prefs.progress||1}
function go(n){
 n=clamp(Number(n),0,last)
 if(turn||stroke||Number.isNaN(n))return
 if(modal.open)modal.close()
 if(!reader.hidden){$('#read-'+n)?.scrollIntoView();return}
 if(normalized(n)===page){render(n);return}
 if(reduced()){render(n);return}
 begin(n);settle(true)
}
// Keep the actual faces mounted from lift to landing. The stationary leaves
// under the turn are the previous spread's near page and the new far page.
function begin(n){
 const dest=normalized(n),forward=dest>page,old=[...sheets.children]
 const hard=!page||page===last||!dest||dest===last
 const next=spread(dest).map((v,i)=>make(v,i===1||v===0))
 const front=forward?old.at(-1):old[0],back=forward?next[0]:next.at(-1)
 sheets.append(...next)
 fitText(sheets)
 const layer=document.createElement('div')
 layer.className='leaf-motion'
 layer.inert=true
 const shadow=document.createElement('div')
 shadow.className='cast'
 const sheen=document.createElement('div')
 sheen.className='sheen'
 const edge=document.createElement('div')
 edge.className='board-edge'
 if(hard)layer.classList.add('board')
 layer.append(shadow,front,back,edge)
 back.append(sheen)
 sheets.append(layer)
 body.classList.add('moving')
 turn={n,dest,forward,old,next,front,back,hard,layer,shadow,sheen,edge,t:0,
  corner:drag&&drag.y<innerHeight/2?-1:1}
 bend(0)
}
function bend(t){
 const {dest,forward,front,back,hard,layer,shadow,sheen,edge,corner}=turn
 turn.t=t
 const s=forward?1:-1,lift=Math.sin(Math.PI*t)
 const spine=single?(forward?t:1-t)*480:480
 sheets.style.transform='translateX('+(shift(page)*(1-t)+shift(dest)*t)+'px)'
 layer.style.left=spine+'px'
 front.style.left=(forward?0:-480)+'px'
 back.style.left=(forward?-480:0)+'px'
 if(hard){
  // Rigid boards turn about a common hinge. A narrow thickness remains
  // visible even at the instant the board is seen exactly edge-on.
  const angle=-s*t*180
  front.style.transformOrigin=forward?'left center':'right center'
  back.style.transformOrigin=forward?'right center':'left center'
  front.style.transform='perspective(2500px) rotateY('+angle+'deg) translateZ(3px)'
  back.style.transform='perspective(2500px) rotateY('+(angle+s*180)+'deg) translateZ(3px)'
  edge.style.transform='perspective(2500px) rotateY('+angle+'deg) translateX('+(s*480)+'px) rotateY(90deg)'
  edge.style.opacity=lift
  shadow.style.cssText='left:-160px;width:320px;background:linear-gradient(90deg,transparent,#20110080,transparent);opacity:'+lift
  sheen.style.background='rgba(46,24,5,'+lift*.2+')'
  return
 }
 // Reflect the reverse side across a tilted crease x = f + m*y.
 // Each side is one continuous image, even when the crease crosses a photo.
 const m=-corner*.115*lift,f=480*(1-t)-360*m,g=f+720*m
 const a=(1-m*m)/(1+m*m),b=2*m/(1+m*m)
 const clip=(left,top,bottom)=>'polygon('+left+'px 0,'+top+'px 0,'+bottom+'px 100%,'+left+'px 100%)'
 front.style.clipPath=forward?clip(0,f,g):clip(480,480-f,480-g)
 back.style.clipPath=forward?clip(0,480-f,480-g):clip(480,f,g)
 back.style.transformOrigin=forward?'right top':'left top'
 back.style.transform='matrix('+[a,-s*b,s*b,a,s*2*f/(1+m*m),-b*f].join(',')+')'
 const crease=s*(f+g)/2
 shadow.style.cssText='width:100px;left:'+(crease-50)+'px;transform:skewX('+Math.atan(s*m)+'rad);opacity:'+lift+';background:linear-gradient(90deg,transparent,#391d0877,transparent)'
 const degree=s*(90+Math.atan(m)*180/Math.PI)
 const offset=480*t/Math.sqrt(1+m*m)+360*Math.abs(m)/Math.sqrt(1+m*m)
 sheen.style.background='linear-gradient('+degree+'deg,transparent '+(offset-126)+'px,#3e210828 '+(offset-64)+'px,#fff9e977 '+(offset-19)+'px,#4b2b1466 '+offset+'px)'
 sheen.style.opacity=lift
 back.style.filter='drop-shadow('+(-s*lift*9)+'px 5px 8px rgba(40,19,4,'+lift*.34+'))'
}
function finish(ok){
 const {front,back,sheen,old,next,n}=turn
 sheen.remove()
 for(const el of [front,back]){
  for(const prop of ['left','transform','transform-origin','clip-path','filter'])el.style.removeProperty(prop)
 }
 const leaves=ok?next:old
 sheets.replaceChildren(...leaves)
 turn=null;body.classList.remove('moving')
 render(ok?n:focusPage,true,true)
}
function settle(ok){
 if(!turn||turn.busy)return
 turn.busy=true
 const current=turn,start=performance.now(),t0=turn.t,end=ok?1:0,duration=(turn.hard?960:820)*Math.abs(end-t0)
 noise(.47,.21,turn.hard?560:1800);noise(.18,.21,turn.hard?170:600,duration*.00084)
 if(reduced()||duration<5){finish(ok);return}
 function frame(now){if(turn!==current)return
 const t=clamp((now-start)/duration,0,1)
 bend(t0+(end-t0)*(.5-.5*Math.cos(Math.PI*t)))
 if(t<1)requestAnimationFrame(frame);else finish(ok)}
 requestAnimationFrame(frame)
}
$('#open').onclick=()=>go(openTo());$('#next').onclick=()=>go(step(1));$('#prev').onclick=()=>go(step(-1));$('#ribbon').onclick=()=>go(2)
$('#position').onclick=()=>popup('<h2>Turn to a page</h2>'+pages.map((p,i)=>'<button data-go="'+i+'">'+i+' &nbsp; '+(p.title||p.label)+'</button>').join(''))
let suppress=false
book.addEventListener('pointerdown',e=>{
 if(turn||e.button!==0||e.target.closest('a,button,input')||active||!reader.hidden)return
 const el=e.target.closest('.page');if(!el)return
 if(drag){if(turn)finish(false);drag=null;return}
 focusPage=+el.dataset.n
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),edge:!!e.target.closest('.edge'),hard:el.classList.contains('hard'),right:el.classList.contains('right'),type:e.pointerType}
 if(drag.edge||drag.hard||e.pointerType!=='mouse')book.setPointerCapture(e.pointerId)
})
book.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId||turn?.busy)return
 const dx=e.clientX-drag.x
 if(!turn&&Math.abs(dx)>7&&(drag.edge||drag.hard||drag.type!=='mouse')){
 const dir=dx<0?1:-1
 if((!single&&drag.right!==(dir>0))||step(dir)===page)return
 begin(step(dir))
 }
 if(turn)bend(clamp(dx*(turn.forward?-1:1)/(scale*(single?505:825)),0,1))
})
function release(e){
 if(!drag||e.pointerId!==drag.id)return
 const d=drag;drag=null
 if(turn&&!turn.busy){
 const v=Math.abs(e.clientX-d.x)/(performance.now()-d.time)
 settle(e.type!=='pointercancel'&&(turn.t>.32||turn.t>.055&&v>.4))
 suppress=true;setTimeout(()=>suppress=false,120)
 }else if(e.type!=='pointercancel'&&Math.abs(e.clientX-d.x)<7){
 if(d.hard)go(openTo());else if(d.edge)go(step(d.right||single&&d.x>innerWidth/2?1:-1))
 }
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
document.addEventListener('click',e=>{
 if(suppress)return
 const t=e.target.closest('button');if(!t)return
 if(t.dataset.go!==undefined)go(t.dataset.go)
 if(t.dataset.img)popup('<img src="'+t.querySelector('img').src+'" alt="'+t.querySelector('img').alt+'">',true)
 if(t.hasAttribute('data-badges'))popup('<h2>Hacktoberfest</h2>'+[...badges].reverse().map(badgeLink).join(''))
 if(t.hasAttribute('data-answer'))t.parentNode.nextElementSibling.textContent=t.textContent==='7 + 11'?'Exactly! Store each number as you go and look up its complement.':'That makes '+t.textContent.split(' + ').reduce((s,n)=>s+Number(n),0)+'. Try again.'
})
document.addEventListener('keydown',e=>{
 if(modal.open||!reader.hidden||e.target.matches('input,textarea'))return
 if(e.key==='Escape'){hideTools();return}
 if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('hard')){e.preventDefault();go(openTo())}
 if(active)return
 const keys={ArrowLeft:step(-1),ArrowRight:step(1),Home:0,End:last,PageUp:step(-1),PageDown:step(1)}
 if(e.key in keys){e.preventDefault();go(keys[e.key])}
})
function resize(){stroke=null;drag=null;turn=null;body.classList.remove('moving');fit();render(focusPage,false)}
window.addEventListener('resize',resize)
window.addEventListener('hashchange',()=>{if(!turn)render(fromURL(),false)})


