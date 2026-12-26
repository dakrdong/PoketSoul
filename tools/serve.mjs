import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const port=Number(process.argv[2] || process.env.PORT || 4317);
const pages={'/':'index.html','/index.html':'index.html','/sprite.html':'sprite.html'};
createServer(async(req,res)=>{
  const route=new URL(req.url,'http://localhost').pathname;
  if(pages[route]){
    const html=await readFile(pages[route]).catch(()=>null);
    if(!html) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
    res.end(html);
  } else if(route==='/favicon.ico') res.writeHead(204).end();
  else res.writeHead(404).end();
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
