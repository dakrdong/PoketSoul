import test from 'node:test';
import assert from 'node:assert/strict';
import {actorColors,bakePalette,courtColors,lutSize,oklab} from '../src/souls-palette.js';
import {sceneryTag,sparkTag,wetTag} from '../src/souls-air.js';
import {spriteColors} from '../src/sprite-ink.js';

const hex=(data,i)=>[0,1,2].map(k=>data[i+k].toString(16).padStart(2,'0')).join('');
const pick=(data,r,g,b)=>{
  const [x,y,z]=[r,g,b].map(v=>Math.round(Math.sqrt(v)*(lutSize-1)));
  return hex(data,(z*lutSize*lutSize+y*lutSize+x)*4);
};

test('the lookups only hand out swatches of their own palette',()=>{
  for(const [colors,hue] of [[courtColors,1.5],[actorColors,2.2]]){
    const data=bakePalette(colors,hue),own=new Set(colors);
    for(let i=0;i<data.length;i+=4)assert.ok(own.has(hex(data,i)),hex(data,i));
  }
});

test('Pikachu yellow stays yellow through the lit range',()=>{
  const data=bakePalette(actorColors,2.2);
  const yellow=spriteColors.yellow??Object.values(spriteColors).find(h=>{
    const [r,g,b]=h.match(/../g).map(v=>parseInt(v,16));return r>230&&g>190&&b<120;});
  assert.ok(yellow,'sheet yellow');
  const rgb=yellow.match(/../g).map(v=>parseInt(v,16)/255);
  for(const light of [1,.92,.84,.76]){
    const got=pick(data,...rgb.map(v=>v*light)).match(/../g).map(v=>parseInt(v,16)/255);
    const [,a,b]=oklab(...got);
    assert.ok(b>.12&&Math.abs(a)<.09,`${light}: ${got}`);
  }
});

test('material tags stay apart from fighters and from each other',()=>{
  const spark=Number(sparkTag),scenery=Number(sceneryTag);
  assert.equal(typeof wetTag,'string');
  assert.ok(spark>.93&&spark<.965&&scenery>.965&&scenery<.9965);
});
