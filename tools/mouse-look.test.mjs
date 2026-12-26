import test from 'node:test';
import assert from 'node:assert/strict';
import {createMouseLook} from '../src/mouse-look.js';

function fixture(){
  const listeners=new Map();
  const doc={
    addEventListener(type,listener){listeners.set(type,listener);},
    exitPointerLock(){lock(null);}
  };
  const emit=(type,fields={})=>listeners.get(type)?.(fields);
  const canvas={ownerDocument:doc,dataset:{},requestPointerLock(){calls.requests++;}};
  const calls={requests:0,unlocks:0,fallbacks:0,turns:[]};
  const look=createMouseLook(canvas,{
    turn:(dx,dy)=>calls.turns.push([dx,dy]),
    onUnlock:()=>calls.unlocks++,
    onFallback:()=>calls.fallbacks++
  });
  function lock(target=canvas){
    doc.pointerLockElement=target;
    emit('pointerlockchange');
  }
  function move(target=canvas){
    const event={buttons:0,target,movementX:-25,movementY:18,clientX:640,clientY:360};
    emit('pointermove',event);
    emit('mousemove',event);
  }
  return {doc,canvas,look,calls,lock,move,emit};
}

test('mouse look waits for consent, consumes each relative delta once and ignores cursor position',()=>{
  const {canvas,look,calls,lock,move}=fixture();
  move();
  look.request();
  look.request();
  move();
  assert.equal(calls.requests,1);
  assert.deepEqual(calls.turns,[]);
  lock();
  assert.equal(canvas.dataset.mouseLook,'locked');
  move();
  move();
  assert.deepEqual(calls.turns,[[-25,18],[-25,18]]);
});

test('browser Escape signals one unlock and allows a fresh click to capture again',()=>{
  const {look,calls,lock,move}=fixture();
  look.request();
  lock();
  lock(null);
  lock(null);
  move();
  assert.equal(calls.unlocks,1);
  assert.equal(look.active,false);
  look.request();
  lock();
  move();
  assert.equal(calls.requests,2);
  assert.equal(calls.turns.length,1);
});

test('opening options or leaving the tab releases silently even if capture arrives late',()=>{
  const {doc,look,calls,lock,move}=fixture();
  look.request();
  lock();
  look.release();
  move();
  look.request();
  look.release();
  lock();
  move();
  assert.equal(doc.pointerLockElement,null);
  assert.equal(calls.unlocks,0);
  assert.equal(calls.turns.length,0);
  assert.equal(look.active,false);
});

test('denial via event and Promise gives one fallback, limited to canvas movement',async()=>{
  const {canvas,look,calls,move,emit}=fixture();
  canvas.requestPointerLock=()=>Promise.reject(new Error('denied'));
  look.request();
  emit('pointerlockerror');
  await Promise.resolve();
  move({});
  move();
  look.release();
  move();
  assert.equal(calls.fallbacks,1);
  assert.deepEqual(calls.turns,[[-25,18]]);
});

test('unsupported API, synchronous refusal and rejected promises keep mouse look usable',async()=>{
  for(const request of [undefined,()=>{throw Error();},()=>Promise.reject(Error())]){
    const {canvas,look,calls,move}=fixture();
    canvas.requestPointerLock=request;
    look.request();
    await Promise.resolve();
    move();
    assert.equal(calls.fallbacks,1);
    assert.equal(calls.turns.length,1);
  }
});

test('late rejection from a cancelled request cannot change the next session',async()=>{
  const {canvas,look,calls,lock}=fixture();
  canvas.requestPointerLock=()=>Promise.reject(new Error('cancelled'));
  look.request();
  look.release();
  canvas.requestPointerLock=()=>Promise.resolve();
  look.request();
  await Promise.resolve();
  assert.equal(calls.fallbacks,0);
  lock();
  assert.equal(canvas.dataset.mouseLook,'locked');
});
