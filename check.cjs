// Local visual regression fixture, isolated from the portfolio origin.
const http=require('node:http'),fs=require('node:fs')
const script=`
(async()=>{
 persist=()=>{}
 prefs={ink:{},favs:[]};let errors=[],count=0,min=1
 const check=(x,t)=>{if(!x)errors.push(t)}
 try{
 await document.fonts.ready
 render(3,false)
 const shelf=()=>all('.minis button').map(b=>getComputedStyle(b).backgroundImage)
 const initial=shelf()
 check(new Set(initial).size===3,'duplicate editions')
 const desk=getComputedStyle(document.getElementById('desk')).backgroundImage
 for(const bg of [...initial,desk]){
  const url=bg.split('url("')[1]?.split('")')[0]
  if(!url)throw Error('No background artwork: '+bg.slice(0,50))
  const img=new Image();img.src=url;await img.decode()
  check(img.naturalWidth>=900,'art dimensions')
 }
 for(let j=0;j<3;j++){
 edition(j,false)
 render(0,false)
 check(getComputedStyle(sheets.firstElementChild).backgroundImage===initial[j],'wrong cover '+j)
 check(shelf().every((v,i)=>v===initial[i]),'thumbnail changed')
 for(let n=1;n<last;n+=single?1:2){
 render(n,false)
 check(document.getElementById('position').textContent===spread(n).join(' – ')+' / 22','counter '+n)
 await Promise.all(all('#sheets img').map(img=>img.decode()))
 for(const content of all('#sheets .content')){
 const r=content.getBoundingClientRect(),f=content.nextElementSibling.getBoundingClientRect()
 check(r.bottom<=f.top+1,'overflow '+n+' theme '+j)
 min=Math.min(min,r.width/scale/480)
 count++
 }
 }
 }
 render(7,false);edition(1,false);check(page===7,'theme position')
 const first=focusPage
 showTools()
 const box=el=>el.getBoundingClientRect()
 if(body.classList.contains('compact')){
 const r=box(book),t=box(tray)
 check(r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,'book bounds')
 check(r.right<=t.left||r.bottom<=t.top,'tray overlap')
 check(tray.scrollWidth<=tray.clientWidth&&tray.scrollHeight<=tray.clientHeight,'tray overflow')
 const target=$('#sheets canvas'),a=box(target)
 const xy=point({target,clientX:a.left+a.width/2,clientY:a.top+a.height/2})
 check(xy[0]===240&&xy[1]===360,'pen calibration')
 }
 setTool('Note')
 editNote(first,[465,695])
 document.getElementById('stick').click()
 check(modal.open&&notes().length===0,'blank note')
 document.getElementById('noteText').value='Saved <message>'
 document.getElementById('stick').click()
 check(modal.open&&notes().length===0&&document.getElementById('noteStatus').textContent.includes('Not saved'),'failed write')
 persist=()=>true
 document.getElementById('stick').click()
 check(!modal.open&&notes().length===1,'retry')
 listNotes()
 check(document.querySelector('.savedRow p').textContent==='Saved <message>','message list')
 document.querySelectorAll('.savedRow button')[1].click()
 document.getElementById('noteText').value='Edited'
 document.getElementById('stick').click()
 check(notes().length===1&&notes()[0].s.text==='Edited','edit')
 listNotes()
 const remove=document.querySelectorAll('.savedRow button')[2]
 remove.click();remove.click()
 check(!notes().length,'delete')
 modal.close();hideTools()
 prefs.snow=0;snowfall();check(document.querySelector('#dust canvas').hidden,'snow off')
 prefs.snow=2;snowfall();check(!document.querySelector('#dust canvas').hidden,'snow on')
 begin(step(1));bend(.4);finish(false);check(page===7,'cancel')
 const kept=sheets.lastElementChild;begin(step(1));bend(.75);const landing=turn.back;check(turn.front===kept,'front replaced');finish(true);check(sheets.firstElementChild===landing,'landing replaced');check(page===(single?8:9),'turn')
 begin(step(-1));bend(.5);finish(true);check(page===7,'reverse')
 showTools();for(let tool of names){
 setTool(tool)
 commit({tool,color:'#143272',size:5,pts:[[10,20,.5],[300,250,.5]],text:'Note'})
 }
 check(prefs.ink[focusPage].length>=7,'tools')
 $('#undo').click();$('#redo').click();$('#clear').click();check(!prefs.ink[focusPage].length,'clear')
 hideTools();options();$('#mark').click();check(prefs.mark===focusPage,'mark')
 options();$('#fav').click();check(prefs.favs.includes(focusPage),'clip')
 options();$('#plain').click();check(!reader.hidden,'reader');$('#exit').click()
 render(0,false);edition(0,false);begin(1);bend(.56);finish(true);check(page===1,'open');begin(0);bend(.75);finish(true);check(page===0,'close');render(7,false);begin(step(1));bend(.63)
 }catch(err){errors.push(err.stack)}
 parent.postMessage(innerWidth+'px / '+count+' checked / minimum scale '+min.toFixed(2)+' / '+(errors.join(',')||'PASS'),'*')
})()
`
const html=fs.readFileSync('index.html','utf8')
http.createServer((req,res)=>{
 if(req.headers.host!=='127.0.0.1:4319'||req.method!=='GET'){res.writeHead(403);return res.end()}
 res.setHeader('Content-Security-Policy',"default-src 'none'; img-src data: blob:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-src 'self'; connect-src 'none'")
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type','text/html; charset=utf-8')
 let p=req.url.slice(1)
 if(p==='phones'||p==='land'||p==='suite'){
 const sizes=p==='phones'?[[320,568,'cover'],[390,800,'read'],[375,667,'draw']]:p==='land'?[[667,375,'draw'],[844,390,'read']]:[[320,568],[390,844],[667,375],[844,390],[768,1024],[1280,780]]
 return res.end('<body style="margin:0"><div id="report"></div><script>onmessage=e=>{if(e.origin===location.origin&&typeof e.data==="string")document.getElementById("report").innerText+=e.data+" | "}</script>'+sizes.map(([w,h,view])=>'<iframe style="border:0;vertical-align:top" width="'+w+'" height="'+h+'" src="'+(view||'test')+'"></iframe>').join(''))
 }
 if(['cover','read','draw'].includes(p))return res.end(html.replace('</body>',()=>'<script>persist=()=>true;prefs={ink:{},favs:[]};edition('+['cover','read','draw'].indexOf(p)+',false);render('+(p==='cover'?0:3)+',false);'+(p==='draw'?'showTools()':'')+'</script></body>'))
 if(p==='book')return res.end(html)
 if(!p){res.setHeader('content-type','text/html');return res.end('<body style="margin:0"><div id="report"></div><script>onmessage=e=>{if(e.origin===location.origin&&typeof e.data==="string")document.getElementById("report").innerText+=String(e.data)+" | "}</script><iframe width="390" height="830" src="test"></iframe><iframe width="1280" height="780" src="test"></iframe>')}
 if(p==='test')return res.end(html.replace('</body>',()=>'<script>'+script+'</script></body>'))
 res.writeHead(404);res.end()
}).listen(4319,'127.0.0.1')



