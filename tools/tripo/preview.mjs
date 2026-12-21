import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
const folder='artifacts/pikachu-smooth/fit';
await mkdir(folder,{recursive:true});
const {outputFiles}=await build({entryPoints:['tools/tripo/preview.js'],bundle:true,write:false,format:'iife',minify:true,target:'es2020',loader:{'.glb':'binary','.png':'dataurl'}});
const html=`<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>피카츄 · 새 3D 모델</title>
<style>
*{box-sizing:border-box}
body{background:#f5f5f1;color:#262924;font:600 14px/1.45 system-ui,sans-serif;margin:0}
main{margin:auto;padding:clamp(14px,3vw,34px);height:100dvh;max-width:1650px;display:flex;flex-direction:column;gap:18px}
h1{font-size:clamp(21px,2vw,30px);letter-spacing:-.045em;margin:0}
header,footer,.group{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
.group{background:#fff;border:1px solid #dedfda;border-radius:13px;padding:4px;gap:2px}
button{font:inherit;border:0;background:none;color:#62675f;padding:8px 15px;cursor:pointer;border-radius:9px;white-space:nowrap}
button:hover{background:#eaece9}
button[aria-pressed=true]{background:#ffda53;color:#272314}
section{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:14px}
figure{margin:0;position:relative;min-width:0;min-height:0;border-radius:20px;border:1px solid #dfdfda;overflow:hidden;background:#fff}
figcaption{position:absolute;left:17px;top:14px;z-index:1;color:#616464;pointer-events:none}
#degree{position:absolute;right:18px;top:14px;font-variant-numeric:tabular-nums;color:#8c7946}
img,canvas{width:100%;height:100%;display:block;object-fit:contain}
canvas{cursor:grab;touch-action:none}canvas:active{cursor:grabbing}
#status{position:absolute;left:0;right:0;top:45%;text-align:center}
#transport{gap:6px;align-self:center;flex-wrap:nowrap;max-width:100%;padding-inline:7px}
#transport[hidden]{display:none}
#transport button{padding:6px 9px;min-width:32px}
#frame{min-width:42px;width:clamp(80px,30vw,330px);accent-color:#a07814}
#count{min-width:5ch;font-variant-numeric:tabular-nums;font-size:13px}
#speed{width:52px}
@media(max-width:500px){#transport{gap:2px}#transport button{padding:5px}#frame{width:23vw}}
@media(max-width:800px){main{gap:10px}footer,.group{justify-content:center}button{font-size:13px;padding:7px 10px}}
@media(max-width:690px) and (orientation:portrait){section{grid-template-columns:1fr;grid-template-rows:1fr 1fr;gap:8px}figcaption,#degree{font-size:12px;top:9px}button{padding:7px 9px}footer{gap:5px}}
</style><main>
<header><h1>피카츄 · 3D 모델</h1><div class="group" id="model"><button>이전 모델</button><button aria-pressed="true">새 모델</button></div></header>
<section><figure><figcaption id="caption">AGY 새 시안</figcaption><img alt="AGY 새 3면도"></figure>
<figure><figcaption id="version">새 모델</figcaption><output id="degree"></output><canvas aria-label="피카츄 3D 회전"></canvas><div id="status">불러오는 중</div></figure></section>
<div class="group" id="transport" hidden>
<button id="prev" aria-label="이전 프레임">‹</button><button id="pause" aria-label="일시정지">Ⅱ</button><button id="next" aria-label="다음 프레임">›</button>
<input id="frame" type="range" aria-label="프레임" min="0" value="0"><output id="count"></output><button id="speed" aria-label="재생 속도">1×</button>
</div>
<footer><div class="group" id="angle"><button>정면</button><button>시안 각도</button><button>측면</button><button>뒷면</button></div>
<div class="group" id="motion"><button>정지</button><button>대기</button><button>걷기</button><button>달리기</button><button>구르기</button></div></footer></main>
<script>/* ${await readFile('node_modules/three/LICENSE','utf8')} */
${outputFiles[0].text.replaceAll('</script','<\\/script')}</script></html>`;
await writeFile(folder+'/index.html',html);
