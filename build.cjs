// Produce one portable file. Only explicitly referenced assets are included.
const fs=require('node:fs'),path=require('node:path')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
const bytes=name=>fs.readFileSync(path.join(__dirname,'assets',name)).toString('base64')
const data=name=>'data:image/'+(name.endsWith('.jpg')?'jpeg':'png')+';base64,'+bytes(name)
const variables=new Map()
const css=read('book.css').replace(/url\(assets\/([\w-]+\.png)\)/g,(_,name)=>{
 const key='--image-'+name.split('.')[0]
 if(!variables.has(key))variables.set(key,bytes(name))
 return 'var('+key+')'
})
// Large base64 strings can exceed Chromium's CSS variable length limit.
// Keep the image bytes in the document and give CSS only short object URLs.
const styles=css
const art=`for(const [key,encoded] of Object.entries(${JSON.stringify(Object.fromEntries(variables))})){
 const binary=atob(encoded), pixels=new Uint8Array(binary.length)
 for(let i=0;i<binary.length;i++)pixels[i]=binary.charCodeAt(i)
 const url=URL.createObjectURL(new Blob([pixels],{type:'image/png'}))
 document.documentElement.style.setProperty(key,'url("'+url+'")')
}`
new Function(art)
const source=read('pages.js')
const media={}
for(const [,file] of source.matchAll(/shot\('([\w-]+\.(?:png|jpg))'/g))media[file]=data(file)
for(const [,file] of source.matchAll(/^project\('[^']*','[^']*','[^']*','([\w-]+)'/gm))media[file+'.png']=data(file+'.png')
const pdf=source.match(/cv='assets\/([^']+)'/)[1]
const setup='globalThis.bookMedia='+JSON.stringify(media)+';\n'+
 'const localResume=URL.createObjectURL(new Blob([Uint8Array.from(atob("'+bytes(pdf)+'"),c=>c.charCodeAt(0))],{type:"application/pdf"}));'
const code=[setup,source.replace("cv='assets/"+pdf+"'","cv=localResume"),read('book.js'),read('tools.js')].join('\n;\n')
new Function(code)
const html=read('template.html')
 .replace('assets/favicon.jpeg','data:image/jpeg;base64,'+bytes('favicon.jpeg'))
 .replace('assets/favicon-round.svg','data:image/svg+xml;base64,'+bytes('favicon-round.svg'))
 .replace(/<link rel="preload".*?href="book\.css(?:\?[^"]*)?">/,()=>'<style>'+styles+'</style><script>'+art+'</script>')
 .replace(/<script src="pages.js".*?src="tools\.js(?:\?[^"]*)?"><\/script>/,()=>'<script>'+code+'</script>')
if(html.includes('<script src=')||!html.includes('globalThis.bookMedia=')||!html.includes('<style>'))throw Error('Incomplete bundle')
fs.writeFileSync(path.join(__dirname,'index.html'),html)
console.log('Embedded',Object.keys(media).length,'photos and screenshots,',variables.size,'art assets and resume')
