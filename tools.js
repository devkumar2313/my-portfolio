const redo={},names=['Pen','Pencil','Brush','Highlight','Eraser','Ruler','Note']
function setTool(name){
 active=name;body.classList.toggle('drawing',!!name)
 all('#tools button').forEach(b=>b.classList.toggle('active',b.textContent===name))
}
const penButton=$('#pen')
penButton.classList.toggle('showHint',!prefs.penUsed)
function hideTools(){
 if(tray.hidden)return
 setTool('');tray.hidden=true;body.classList.remove('toolbox')
 penButton.setAttribute('aria-expanded','false')
 fit()
}
function syncTray(){
 const b=$('#targetPage')
 b.textContent='Page '+focusPage+(single?'':' ⇄')
 b.disabled=single
 b.onclick=()=>{focusPage=focusPage===page?page+1:page;syncTray()}
}
function showTools(){
 penButton.setAttribute('aria-expanded','true')
 if(!prefs.penUsed){
  prefs.penUsed=true
  penButton.classList.remove('showHint')
  persist()
 }
 syncTray()
 tray.hidden=false;body.classList.add('toolbox');fit();setTool('Pen')
 toast('Draw on a page · Done puts the pen away')
}
penButton.onclick=()=>{
 if(turn)return
 if(!tray.hidden){hideTools();return}
 if(!page||page===last){go(openTo());const wait=()=>turn?requestAnimationFrame(wait):showTools();wait()}else showTools()
}
$('#done').onclick=hideTools
for(const name of names){
 const b=document.createElement('button');b.textContent=name
 b.onclick=()=>{setTool(name);if(name==='Note')toast('Tap a page to leave a sticky note')}
 $('#tools').append(b)
}
function notes(){
 return Object.entries(prefs.ink).flatMap(([n,items])=>items.filter(s=>s.tool==='Note').map(s=>({n:+n,s}))).sort((a,b)=>(b.s.saved||0)-(a.s.saved||0))
}
function noteCount(){
 const button=$('#messages')
 if(button)button.textContent='Saved ('+notes().length+')'
}
function listNotes(){
 const entries=notes()
 popup('<h2>Saved notes</h2><small>Private to this browser and this copy of the book.</small><div id="savedList"></div><button id="newNote">+ New note on page '+focusPage+'</button>')
 if(!entries.length)$('#savedList').textContent='No notes yet.'
 for(const {n,s} of entries){
  const row=document.createElement('div')
  row.className='savedRow'
  row.innerHTML='<strong>Page '+n+'</strong><p></p><button>Go to page</button><button>Edit</button><button>Delete</button>'
  row.querySelector('p').textContent=s.text
  const [jump,edit,remove]=row.querySelectorAll('button')
  jump.onclick=()=>{hideTools();go(n)}
  edit.onclick=()=>editNote(n,s.pts[0],s)
  remove.onclick=()=>{
   if(!remove.dataset.confirm){remove.textContent='Confirm delete';remove.dataset.confirm='yes';return}
   const items=prefs.ink[n],idx=items.indexOf(s)
   items.splice(idx,1)
   if(!persist(true)){items.splice(idx,0,s);remove.textContent='Delete failed';return}
   redo[n]=[];repaintNotes(n);listNotes()
  }
  $('#savedList').append(row)
 }
 $('#newNote').onclick=()=>editNote(focusPage,[145,246])
}
function repaintNotes(n){
 const canvas=$('#sheets [data-n="'+n+'"] canvas')
 if(canvas)paint(canvas,n)
 noteCount()
}
function editNote(n,p,original){
 popup('<h2>'+(original?'Edit note':'Sticky note')+'</h2><small>Page '+n+' · Saved in this browser</small><form id="noteForm"><textarea id="noteText" maxlength="240" aria-label="Note" placeholder="A thought for later…"></textarea><div class="noteMeta"><span id="noteStatus" role="status"></span><span id="remaining"></span></div><div class="noteActions"><button type="button" id="cancelNote">Cancel</button><button type="submit" id="stick">Save note</button></div></form>')
 const field=$('#noteText'),status=$('#noteStatus')
 field.value=original?.text||''
 field.oninput=()=>{$('#remaining').textContent=field.value.length+' / 240';status.textContent=''}
 field.oninput();field.focus()
 $('#cancelNote').onclick=()=>original?listNotes():modal.close()
 field.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter')$('#noteForm').requestSubmit()}
 $('#noteForm').onsubmit=e=>{
  e.preventDefault()
  const text=field.value.trim()
  if(!text){status.textContent='Write a message first.';field.focus();return}
  const items=prefs.ink[n]||=[],before=items.slice()
  const s={tool:'Note',text,saved:Date.now(),pts:[[clamp(p[0],2,296),clamp(p[1],2,578)]]}
  if(original)items.splice(items.indexOf(original),1)
  items.push(s)
  if(!persist(true)){
   prefs.ink[n]=before
   status.textContent='Not saved. Browser storage is full or blocked. Copy your text before closing.'
   return
  }
  redo[n]=[];repaintNotes(n);modal.close();noise(.16)
  toast('✓ Note saved on page '+n+' · Saved notes')
 }
}
const messages=document.createElement('button')
messages.id='messages';messages.title='Saved notes';messages.onclick=listNotes;$('#tools').append(messages);noteCount()
function paint(canvas,n,preview){
 const c=canvas.getContext('2d');c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,480,720)
 const list=prefs.ink[n]||[]
 for(const s of preview?[...list,preview]:list){
 const p=s.pts;if(!p.length)continue
 c.save();c.strokeStyle=s.color;c.lineJoin=c.lineCap='round';c.fillStyle=s.color
 const w=s.size
 if(s.tool==='Note'){
 const [x,y]=p[0];c.shadowBlur=8;c.shadowOffsetY=4;c.shadowColor='#27170066';c.fillStyle='#ffec90'
 c.fillRect(x,y,182,138);c.shadowColor='transparent';c.font='16px Georgia';c.fillStyle='#372710'
 const lines=[];let line=''
 for(const l of s.text){
  if(c.measureText(line+l).width>160||l==='\n'){lines.push(line);line=''}
  if(l!=='\n')line+=l
 }
 lines.push(line)
 if(lines.length>6)lines.splice(5,Infinity,'… See Saved notes')
 lines.forEach((str,i)=>c.fillText(str,x+10,y+22+i*19,162))
 }else{
 if(s.tool==='Eraser')c.globalCompositeOperation='destination-out'
 if(s.tool==='Highlight'){c.globalAlpha=.32;c.strokeStyle=s.color==='#174b75'?'#ffc000':s.color;c.lineCap='square'}
 if(s.tool==='Pencil')c.globalAlpha=.54
 c.lineWidth=s.tool==='Highlight'?w*2+11:s.tool==='Eraser'?w*4+6:s.tool==='Pencil'?w*.55:w
 c.beginPath();c.moveTo(...p[0].slice(0,2));c.lineTo(p[0][0]+.1,p[0][1])
 for(let i=1;i<p.length;i++){
 const [x,y,f]=p[i]
 if(s.tool==='Brush'||s.tool==='Pen'){
 c.stroke();c.beginPath();c.moveTo(p[i-1][0],p[i-1][1]);c.lineWidth=w*(.35+f*1.3)*(s.tool==='Brush'?2.8:1)
 }
 c.lineTo(x,y)
 }
 c.stroke()
 }
 c.restore()
 }
}
function refreshInk(){
 noteCount()
 const c=$('#sheets [data-n="'+focusPage+'"] canvas');if(c)paint(c,focusPage);persist()
}
function commit(s){(prefs.ink[focusPage]||=[]).push(s);redo[focusPage]=[];refreshInk()}
function point(e){const r=e.target.getBoundingClientRect();return [Math.round((e.clientX-r.x)*480/r.width),Math.round((e.clientY-r.y)*720/r.height),e.pressure||.5]}
sheets.addEventListener('pointerdown',e=>{
 if(!active||turn||stroke||e.target.tagName!=='CANVAS')return
 e.preventDefault();e.stopPropagation();focusPage=+e.target.closest('.page').dataset.n;syncTray()
 const p=point(e),s={tool:active,color:$('#color').value,size:+$('#width').value,pts:[p]}
 if(active==='Note'){
 const existing=notes().find(({n,s})=>n===focusPage&&p[0]>=s.pts[0][0]&&p[0]<=s.pts[0][0]+182&&p[1]>=s.pts[0][1]&&p[1]<=s.pts[0][1]+138)
 editNote(focusPage,existing?.s.pts[0]||p,existing?.s)
 return
 }
 e.target.setPointerCapture(e.pointerId);stroke={id:e.pointerId,s,c:e.target};noise(.24,.07,active==='Eraser'?600:3100)
})
sheets.addEventListener('pointermove',e=>{
 if(stroke?.id!==e.pointerId)return
 const {s,c}=stroke,p=point(e)
 if(s.tool==='Ruler')s.pts[1]=p;else s.pts.push(p)
 paint(c,focusPage,s)
})
for(const evt of ['pointerup','pointercancel'])sheets.addEventListener(evt,e=>{if(stroke?.id===e.pointerId){commit(stroke.s);stroke=null}})
$('#undo').onclick=()=>{const prev=prefs.ink[focusPage]?.pop();if(prev){(redo[focusPage]||=[]).push(prev);refreshInk()}else toast('Nothing to undo on page '+focusPage)}
$('#redo').onclick=()=>{const prev=redo[focusPage]?.pop();if(prev){prefs.ink[focusPage].push(prev);refreshInk()}}
$('#clear').onclick=()=>{let list=prefs.ink[focusPage];if(list?.length){redo[focusPage]=[...list].reverse();prefs.ink[focusPage]=[];refreshInk();toast('Cleared page '+focusPage+' · Undo to restore strokes')}}
function options(){
 const n=focusPage,inside=page>0&&page<last
 popup('<h2>Reading desk</h2><button data-go="2">Table of contents</button><button data-go="21">Résumé</button><button data-go="22">Contact Dev</button>'+
 (inside?'<button id="mark">Bookmark page '+n+'</button><button id="fav">'+(prefs.favs.includes(n)?'Unclip':'Clip')+' page '+n+'</button><button id="zoom">Magnify page '+n+'</button><button data-go="0">Close book</button>':'')+
 (prefs.mark?'<button data-go="'+prefs.mark+'">Go to bookmark · '+prefs.mark+'</button>':'')+
 prefs.favs.map(i=>'<button data-go="'+i+'">↳ '+pages[i].title+' · '+i+'</button>').join('')+
 '<button id="plain">Plain reading mode</button><button id="reduce">Reduced motion · '+(reduced()?'On':'Off')+'</button><button id="full">Toggle fullscreen</button><p><small>Drag an outer edge or use ← →. Select a page before clipping it. Pick up the pen to annotate. Notes stay in this browser.</small></p>')
 if(inside){
 $('#mark').onclick=()=>{prefs.mark=n;persist();modal.close();noise(.2);toast('Bookmarked page '+n)}
 $('#fav').onclick=()=>{prefs.favs=prefs.favs.includes(n)?prefs.favs.filter(i=>i!==n):[...prefs.favs,n];persist();render(n);modal.close();noise(.13)}
 $('#zoom').onclick=()=>{popup('<div class="enlarge"></div>',true);const el=make(n);el.querySelectorAll('.edge,.stack').forEach(e=>e.remove());$('.enlarge').append(el);fitText(panel)}
 }
 const snow=document.createElement('button')
 snow.textContent='Snowfall · '+['Off','Light','Heavy'][prefs.snow??2]
 snow.onclick=()=>{prefs.snow=((prefs.snow??2)+1)%3;persist();snowfall();options()}
 $('#reduce').before(snow)
 const saved=document.createElement('button')
 saved.textContent='Saved notes ('+notes().length+')'
 saved.onclick=()=>{if(!inside)focusPage=prefs.progress||1;listNotes()}
 snow.before(saved)
 $('#reduce').onclick=()=>{prefs.reduced=!reduced();persist();snowfall();options()}
 $('#full').onclick=async()=>{modal.close();try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Fullscreen unavailable')}}
 $('#plain').onclick=()=>{
 modal.close();hideTools()
 reader.innerHTML='<button id="exit">← Back to the book</button><h1>Beyond the Semicolon</h1>'+pages.slice(1,-1).map((p,i)=>'<article id="read-'+(i+1)+'"><small>'+p.label+'</small><h2>'+p.title+'</h2>'+p.html+'</article>').join('')
 reader.hidden=false;$('#exit').onclick=()=>{reader.hidden=true;reader.innerHTML=''}
 if(inside)$('#read-'+n).scrollIntoView()
 }
}
$('#options').onclick=options
$('#save').onclick=async()=>{
 const n=focusPage,el=$('#sheets [data-n="'+n+'"]'),out=document.createElement('canvas')
 out.width=960;out.height=1440
 const c=out.getContext('2d'),root=el.getBoundingClientRect()
 c.scale(2,2);c.fillStyle=getComputedStyle(el).backgroundColor;c.fillRect(0,0,480,720)
 const rect=r=>[(r.left-root.left)/(root.width/480),(r.top-root.top)/(root.width/480),r.width/(root.width/480),r.height/(root.width/480)]
 const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),range=new Range()
 for(let t=walker.nextNode();t;t=walker.nextNode()){
 const style=getComputedStyle(t.parentElement);c.font=style.fontStyle+' '+style.fontWeight+' '+style.fontSize+' '+style.fontFamily;c.fillStyle=style.color;c.textBaseline='middle'
 for(const m of t.textContent.matchAll(/\S+/g)){
 range.setStart(t,m.index);range.setEnd(t,m.index+m[0].length)
 const [x,y,w,h]=rect(range.getBoundingClientRect());if(w)c.fillText(m[0],x,y+h/2,w+2)
 }
 }
 let omitted=false
 for(const img of el.querySelectorAll('img')){
 const [x,y,w,h]=rect(img.getBoundingClientRect()),k=Math.min(w/img.naturalWidth,h/img.naturalHeight)
 try{const test=document.createElement('canvas');test.getContext('2d').drawImage(img,0,0,1,1);test.toDataURL();c.drawImage(img,x+(w-img.naturalWidth*k)/2,y+(h-img.naturalHeight*k)/2,img.naturalWidth*k,img.naturalHeight*k)}catch{omitted=true}
 }
 c.drawImage(el.querySelector('canvas'),0,0,480,720)
 const a=document.createElement('a');a.href=out.toDataURL();a.download='Dev-Pal-page-'+n+'.png';a.click()
 if(omitted)toast('Local image blocked. Use the local server to export photos.')
}
fit();render(fromURL(),false)


