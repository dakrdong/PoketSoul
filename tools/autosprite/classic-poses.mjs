import {readdirSync,readFileSync,existsSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {PNG} from 'pngjs';

process.chdir(fileURLToPath(new URL('../../',import.meta.url)));
const spec=JSON.parse(readFileSync('tools/autosprite/classic-poses.json'));
const dir='sprites/autosprite/classic/';
const refs=p=>spec.references.filter((_,i)=>i>1||i===Number(p!=='00')).map(f=>f.replace('{pitch}',p));
const mode=process.argv[2]??'check';
assert.ok(['prompt','check','record','generate'].includes(mode));
const native='raw/pikachu/screw-native/';
const prompt=readFileSync('tools/autosprite/screw-prompt.txt','utf8');
if(mode==='prompt'){console.log(prompt);process.exit()}
if(mode==='generate'){
  assert.ok(!existsSync(native+'strip.png'),'기존 원화 보호');
  const r=spawnSync('agy',['-p',prompt],{stdio:'inherit'});
  assert.equal(r.status,0);
  assert.ok(existsSync(native+'strip.png'));
  process.exit();
}
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const read=f=>PNG.sync.read(readFileSync(f));
const [w,h]=spec.cell;
function measure(image,slot,cols,colors,source=false){
  let count=0,top=h,bottom=0,left=w,right=0;
  const digest=createHash('sha256');
  for(let y=0;y<h;y++){
    const offset=4*((Math.floor(slot/cols)*h+y)*image.width+slot%cols*w);
    const row=image.data.subarray(offset,offset+w*4);
    digest.update(row);
    for(let x=0;x<w;x++){
      if(!row[x*4+3])continue;
      const color=row.readUInt32BE(x*4);
      if(source)colors.add(color);
      else assert.ok(colors.has(color),'기준 팔레트 외 색 '+color.toString(16));
      count++;top=Math.min(top,y);bottom=y;left=Math.min(left,x);right=Math.max(right,x);
    }
  }
  return {count,top,bottom,left,right,id:digest.digest('hex')};
}
const record={spec,files:{}};
for(const pitch of spec.pitches){
  const colors=new Set(),files=refs(pitch),output=dir+'poses_'+pitch+'.png';
  const base=files.map((file,i)=>{
    const image=read(file),n=[56,38,18][i];
    for(let j=0;j<image.data.length;j+=4)if(image.data[j+3])colors.add(image.data.readUInt32BE(j));
    return Array.from({length:n},(_,j)=>measure(image,n*spec.direction+j,16,colors,true));
  });
  const image=read(output);
  assert.equal(image.width,w*8);assert.equal(image.height,h*4);
  for(const [row,name] of Object.keys(spec.actions).entries()){
    const frames=Array.from({length:8},(_,i)=>measure(image,row*8+i,8,colors));
    const ref=base[row<2?1:0],median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
    const mass=median(ref.map(f=>f.count)),floor=median(ref.map(f=>f.bottom));
    const scales=frames.map(f=>Math.round(100*Math.sqrt(f.count/mass)));
    console.log(pitch,name,Math.min(...scales),Math.max(...scales),frames.map(f=>f.bottom).join('/'));
    assert.ok(new Set(frames.map(f=>f.id)).size>=4,name+' 반복');
    for(const [i,f] of frames.entries()){
      assert.ok(f.left>0&&f.right<w-1&&f.top>0&&f.bottom<h-1,name+' 경계');
      assert.ok((name==='back'&&[3,4].includes(i)?f.bottom<=floor+2&&f.bottom>=floor-10:Math.abs(f.bottom-floor)<=3),name+' 접지선');
      assert.ok(Math.abs(scales[i]-100)<=10,name+' 배율');
    }
  }
  for(const path of [...files,output])record.files[path]=hash(path);
}
const strip=read(dir+'screw.png');
assert.equal(strip.width,w*6);
assert.equal(strip.height,h*4);
const axis=JSON.parse(readFileSync(dir+'screw-axis.json'));
assert.equal(axis.length,24);
const colors=new Set();
const original=read(refs('00')[0]);
for(let i=0;i<original.data.length;i+=4)if(original.data[i+3])colors.add(original.data.readUInt32BE(i));
for(const start of [0,12]){
  const poses=Array.from({length:12},(_,i)=>measure(strip,start+i,6,colors));
  assert.equal(new Set(poses.map(f=>f.id)).size,12);
  for(const [i,f] of poses.entries()){
    assert.ok(f.left>0&&f.right<w-1&&f.top>0&&f.bottom===80,'스크류 정렬');
    assert.ok(f.count>=1200&&f.count<=1400,'스크류 면적');
    assert.ok(axis[start+i]>f.top&&axis[start+i]<f.bottom);
  }
  console.log(start?'왼쪽':'오른쪽',poses.map(f=>f.count).join('/'));
}
for(const path of ['screw.png','screw-axis.json'].map(f=>dir+f))record.files[path]=hash(path);
for(const name of readdirSync(native).filter(name=>name.endsWith('.png')||name==='sources.json'))record.files[native+name]=hash(native+name);
const file=dir+'reference.json';
if(mode==='record')writeFileSync(file,JSON.stringify(record,null,2)+'\n',{flag:'wx'});
if(mode==='check'&&existsSync(file))assert.deepEqual(record,JSON.parse(readFileSync(file)));
