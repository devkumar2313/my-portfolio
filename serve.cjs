const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const types={html:'text/html',css:'text/css',js:'text/javascript',png:'image/png',jpg:'image/jpeg',pdf:'application/pdf'}
http.createServer((req,res)=>{
 const file=req.url.split('?')[0].slice(1)||'index.html'
 if(!/^(index\.html|book\.css|(book|tools|pages)\.js|assets\/[\w-]+\.(jpg|png|pdf))$/.test(file)||!fs.existsSync(path.join(__dirname,file))){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',types[file.split('.').pop()])
 fs.createReadStream(path.join(__dirname,file)).pipe(res)
}).listen(4317,'127.0.0.1',()=>console.log('http://127.0.0.1:4317'))
