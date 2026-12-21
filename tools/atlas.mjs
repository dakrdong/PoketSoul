// npm run build validates the selected artwork. It must never restore the prototype sprites.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base='sprites/autosprite/';
const clips=JSON.parse(await readFile(base+'clips.json','utf8'));
const hashes=JSON.parse(await readFile('tools/autosprite/approved.json','utf8'));
const poses=JSON.parse(await readFile('raw/autosprite/direct/manifest.json','utf8'));
const takes=JSON.parse(await readFile('raw/autosprite/field/manifest.json','utf8'));
assert.equal(Object.keys(takes).length,64);
assert.equal(new Set(Object.values(takes).map(t=>t.sheet)).size,64);
const walk=JSON.parse(await readFile('sprites/companion/walk.json','utf8'));
const strikes=JSON.parse(await readFile(base+'combat/clips.json','utf8'));
for(const tier of ['m30','00','p30','p60']){
  for(const [name,clip] of Object.entries(clips)){
    const file=base+(tier==='00'&&name==='idle'?'idle.png':'direct/'+name+'_'+tier+'.png');
    for(let d=0;d<8;d++){
      const key=tier+'_'+d;
      if(name==='idle')continue;
      const rec=takes[name+'_'+key];
      assert.equal(rec.frames.length,clip.count,file);
      assert(rec.frames.every(f=>Number.isInteger(f)&&f>=0&&f<56),file);
      if(rec.insert){
        const {tier:source,start,count}=rec.insert;
        assert.equal(takes[name+'_'+source+'_'+d]?.heading,rec.heading,file);
        assert(Number.isInteger(start)&&Number.isInteger(count)&&start>0&&count>0&&start+count<clip.count,file);
      }
      if(tier!=='00')assert.equal(rec.pose,poses[key].pose,file);
      assert.equal(rec.pose,takes['run_'+key].pose,file);
    }
    const bytes=await readFile(file);
    assert.equal(bytes.readUInt32BE(16),144*clip.cols,file);
    assert.equal(bytes.readUInt32BE(20),104*clip.rows,file);
    if(name==='idle')assert.equal(createHash('sha256').update(bytes).digest('hex'),
      tier==='00'?hashes.idle:hashes.directIdle[tier],file);
  }
  for(const [name,clip] of Object.entries(strikes)){
    const file=base+'combat/'+tier+'/'+name+'.png';
    const bytes=await readFile(file);
    assert.equal(bytes.readUInt32BE(16),144*clip.cols,file);
    assert.equal(bytes.readUInt32BE(20),104*clip.rows,file);
  }
  const png=await readFile('sprites/companion/walk_'+tier+'.png');
  assert.equal(png.readUInt32BE(16),walk.w*walk.cols);
  assert.equal(png.readUInt32BE(20),walk.h*walk.rows);
}
const companionDir='sprites/companion/tripo/';
const companion=JSON.parse(await readFile(companionDir+'atlas.json','utf8'));
const {w,h,columns,rows,pitch,directionsPerPitch}=companion;
for(const [name,x,y] of [[companion.image,columns,rows],['idle.png',directionsPerPitch,pitch.length]]){
  const bytes=await readFile(companionDir+name);
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[x*w,y*h],name);
}
