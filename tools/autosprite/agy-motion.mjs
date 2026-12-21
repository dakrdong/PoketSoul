import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {PNG} from 'pngjs';
import assert from 'node:assert/strict';

process.chdir(fileURLToPath(new URL('../../',import.meta.url)));
const spec=JSON.parse(readFileSync('tools/autosprite/agy-motion.json'));
const refs=spec.references.map(f=>'raw/pikachu/'+f);
const [mode='check',...names]=process.argv.slice(2);
const keys=names.length?names:Object.keys(spec.actions);
const dir='raw/pikachu/agy-frames/';
const file=k=>dir+k+'.png';
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const prompt=[
  'Read these local user-provided art references as visual conditioning: '+refs.join(', '),
  spec.style,
  '각 동작은 가로 8칸 한 행 2048x256 RGBA 네이티브 투명 PNG, 256x256 셀, 중앙 x128, 발끝 y217±2, 가장자리 여백 3px 이상. 전부 카메라에 등을 보인 정후면. 다음 파일만 프로젝트에 순서대로 저장하고 실제 결과 직접 검수. 임시 파일은 프로젝트 밖에서 관리. 다른 에이전트 금지.',
  ...keys.map(k=>{assert.ok(Object.hasOwn(spec.actions,k));return file(k)+' '+spec.actions[k]})
].join('\n');
if(mode==='prompt'){console.log(prompt);process.exit();}
assert.ok(['generate','check','record'].includes(mode));
if(mode==='generate'){
  refs.forEach(hash);
  for(const k of keys)assert.ok(!existsSync(file(k)),'이미 존재하는 시트 '+file(k));
  const resume=process.env.AGY_CONVERSATION;
  const args=resume?['--conversation',resume]:[];
  const batch='기존에 이 작업에서 완성한 개별 프레임은 보존하고 누락된 포즈만 그린다. 한 번에 2×2 구성으로 서로 다른 4개 포즈를 생성하고 분리해서 호출 횟수를 줄인다. 각 포즈마다 별도 생성 호출 불필요.';
  const r=spawnSync('agy',[...args,'-p',prompt+'\n'+batch],{stdio:'inherit'});
  if(r.status!==0)throw r.error??Error('AGY '+r.status);
}
const missing=keys.filter(k=>!existsSync(file(k)));
assert.ok(!missing.length,'미완성 시트 '+missing.join(', '));
for(const k of keys){
  const {width,height,data}=PNG.sync.read(readFileSync(file(k)));
  assert.ok(data.some((a,i)=>i%4===3&&a===0),'투명 배경 누락 '+k);
  assert.equal(width,2048);assert.equal(height,256);
  const unique=new Set(),bounds=[];
  for(let f=0;f<8;f++){
    let bottom=0,top=256,left=256,right=0,count=0;
    const digest=createHash('sha256');
    for(let y=0;y<256;y++){
      const i=4*(y*width+f*256);
      digest.update(data.subarray(i,i+1024));
      for(let x=0;x<256;x++)if(data[i+4*x+3]>100){
        count++;bottom=y;top=Math.min(top,y);left=Math.min(left,x);right=Math.max(right,x);
      }
    }
    unique.add(digest.digest('hex'));
    assert.ok(Math.abs((left+right)/2-128)<20&&count>3500&&count<42000&&left>=3&&right<253&&top>=3&&Math.abs(bottom-217)<=2,k+' '+f+' '+[left,top,right,bottom,count]);
    bounds.push([left,top,right,bottom]);
  }
  assert.equal(unique.size,8,k);
  console.log(k,JSON.stringify(bounds));
  const record=JSON.stringify({prompt:spec.actions[k],style:spec.style,inputs:Object.fromEntries(refs.map(p=>[p,hash(p)])),output:hash(file(k))},null,2)+'\n';
  const path=dir+k+'.json';
  if(mode==='record')writeFileSync(path,record,{flag:'wx'});
  else if(existsSync(path))assert.equal(readFileSync(path,'utf8'),record,'원화 또는 시트 변경 '+k);
}
