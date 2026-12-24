import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const port=Number(process.argv[2] || process.env.PORT || 4317);
const comparison='artifacts/pikachu-smooth/comparison/index.html';
const pages={
  '/':'index.html','/index.html':'index.html',
  '/turnaround.html':'artifacts/pikachu-smooth/agy-redraw/index.html',
  '/model.html':'artifacts/pikachu-smooth/fit/index.html',
  '/held.html':'artifacts/pikachu-smooth/held/index.html',
  '/compare.html':comparison,'/tools/tripo/compare.html':'tools/tripo/compare.html',
  ['/'+comparison]:comparison
};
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
