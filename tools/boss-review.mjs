// Print the score with no browser dependencies. Optional --record uses local
// Playwright and FFmpeg to replay the defense sequence through the real game.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {blastoiseScore,compileScore} from '../src/boss-patterns.js';
import {parryWindow} from '../src/practice-orbs.js';
import {returnDamage} from '../src/water-cannon.js';

const score=compileScore(blastoiseScore);
let time=score.leadIn;
const rounds=score.sequence.map(move=>{
  const start=time;
  time+=move.next;
  return {move,start,fire:start+move.release,contact:start+move.impact};
});
console.table(rounds.map(({move,start,fire,contact})=>({
  '준비':move.tell,'박':move.impact/score.beat,'시작':start,'발사 예고':start+move.signal,
  '발사':fire,'패링 시작':+(contact-parryWindow).toFixed(3),'착탄':contact,'회복 끝':start+move.recover
})));
const far=process.argv.includes('--far');
const shell=process.argv.includes('--shell');
const hydro=process.argv.includes('--hydro');
const iron=process.argv.includes('--iron');
const surf=process.argv.includes('--surf');
const belly=process.argv.includes('--belly');
const boxRead=process.argv.includes('--boxread');
const jabReview=process.argv.includes('--jab');
const boxing=jabReview||boxRead||process.argv.includes('--boxing');
const names={lob:'발사',release:'돌진',impact:'어깨치기',fall:'낙탄',slam:'내려찍기'};
console.table(score.range.move.markers.map(m=>({
  '거리':score.range.min+'m 이상','동작':names[m.event],'초':+m.at.toFixed(3),
  '포신':m.i==null?'':m.i%2?'우':'좌'
})));
if(process.argv.includes('--record'))await replay();

async function replay(){
  const {chromium}=createRequire(import.meta.url)('playwright');
  const path=process.argv[process.argv.indexOf('--record')+1];
  const dir=path&&!path.startsWith('--')?path:'artifacts/water/replay-'+Date.now();
  mkdirSync(dir,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:960,height:620}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,300));});
  const fps=process.argv.includes('--60fps')?60:20;
  const out=spawn('ffmpeg',['-loglevel','error','-n','-framerate',String(fps),'-f','image2pipe','-c:v','png',
    '-i','-','-an','-pix_fmt','yuv420p','-c:v','libx264','-crf','15','-movflags','+faststart',dir+'/water.mp4'],
    {stdio:['pipe','inherit','inherit']});
  const done=once(out,'close');
  const events=[];
  try{
    // Only replace the frame clock. All player inputs go through DOM events.
    await page.addInitScript(()=>{
      let tick,frame=0;
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=cb=>String(cb).includes('requestAnimationFrame')?(tick=cb,1):raf(cb);
      window.reviewReady=()=>!!tick;
      window.advanceFrames=count=>{if(!count)tick(frame*1000/60);while(count--)tick(++frame*1000/60);};
    });
    const url=boxing?'&pattern=boxroll&night=0':surf?'&pattern=surf':belly?'&pattern=iron&night=0':iron?'&pattern=iron&dir=2&night=0':
      hydro?'&pattern=hydro&night=0':shell?'&pattern=shell':'&mind=0';
    await page.goto('http://127.0.0.1:4317/?sprite=1'+url);
    await page.waitForFunction(()=>window.reviewReady(),null,{polling:100});
    const capture=async()=>{
      const bytes=await page.screenshot();
      if(!out.stdin.write(bytes))await once(out.stdin,'drain');
    };
    await (boxing?recordBoxing:surf||belly?recordTideAndFlank:iron?recordIron:hydro?recordHydro:shell?recordShell:far?recordFar:recordNear)(page,fps,events,capture);
    assert.deepEqual(errors,[]);
  }finally{
    out.stdin.end();
    await browser.close();
    writeFileSync(dir+'/events.json',JSON.stringify(events,null,2)+'\n');
  }
  assert.equal((await done)[0],0);
  console.log('영상 및 판정 기록',dir);
}

async function recordBoxing(page,fps,events,capture){
  const {keyboard:k,mouse}=page;
  const views=jabReview?['front','side','trap']:boxRead?['early','answer']:['front','side','defense'];
  for(const view of views)for(const kind of jabReview?['roll']:['roll','spin']){
    const side=view==='side',guard=view==='defense'&&kind==='roll',parry=view==='defense'&&kind==='spin';
    const read=boxRead||view==='trap';
    if(view!==views[0]||kind!=='roll'){
      const params=side?'&night=0&dir=6':view==='defense'?'':'&night=0';
      await page.goto('http://127.0.0.1:4317/?sprite=1&pattern=box'+kind+params);
      await page.waitForFunction(()=>window.reviewReady(),null,{polling:100});
    }
    await mouse.move(500,310);
    if(side)await mouse.wheel(0,640);
    let previous='',state;
    for(let i=0;i<(kind==='roll'?7.25:6.2)*fps;i++){
      const sec=i/fps;
      state=await page.evaluate(n=>{
        window.advanceFrames(n);
        const {pattern,attack,shellHits,parry,locked,motion,stamina}=document.querySelector('canvas').dataset;
        return {pattern,attack,shellHits,parry,locked,motion,stamina,
          hp:document.querySelector('#health').textContent,
          energy:document.querySelector('#electricTrack').getAttribute('aria-valuenow')};
      },i?60/fps:0);
      assert.equal(state.locked,String(!side));
      if(guard||read){
        if(sec===.05)await k.down('y');
        if(sec===(guard?1.45:1.35))await k.up('y');
        if(sec===(guard?1.5:1.4))await mouse.down({button:'right'});
        const punish=view==='answer'&&kind==='spin';
        if(sec===(guard?6.1:punish?4:2.4))await mouse.up({button:'right'});
        if(punish&&sec===4.55){
          assert.equal(state.attack,'kneel');
          await k.press('j');
        }
        if(read&&!punish&&sec===(view==='early'?2.5:3.25)){
          await k.down('d');await k.press('Space');await k.up('d');
        }
      }
      if(parry&&[1.6,2.1,2.6,3.1,3.5].includes(sec)){
        assert.equal(state.parry,'true','패링 '+sec);
        await k.press('Space');
      }
      if(sec===2.5)assert.equal(state.attack,kind==='roll'?'windup':'shoulder');
      if(sec===4.5)assert.equal(state.attack,kind==='roll'?'tumble':'kneel');
      if(sec===5.4&&kind==='roll')assert.equal(state.attack,'rise');
      if(sec===6&&kind==='roll')assert.equal(state.attack,'low');
      const tag=[state.attack,state.shellHits,state.parry,state.motion,state.hp].join('/');
      if(previous!==tag){events.push({view,kind,sec,...state});previous=tag;}
      await capture();
    }
    if(read){
      const results=kind==='roll'?['block,block,miss,hit,hit','block,block,miss,miss,hit']:
        ['block,block,miss,miss,miss','block,block,block,block,block'];
      assert.equal(state.shellHits,results[view==='early'?0:1]);
      if(view==='answer'&&kind==='spin')assert.equal(state.hp,'1990 / 2000');
    }else assert.equal(state.shellHits,Array(5).fill(parry?'parry':guard?'block':'hit').join(','));
    if(parry)assert.deepEqual([state.hp,+state.energy],['1840 / 2000',50]);
    console.log(view,kind,state.shellHits,state.hp,state.energy);
  }
}

async function recordTideAndFlank(page,fps,events,capture){
  const {keyboard:k,mouse}=page;
  const modes=belly?['shell','belly']:['hold','escape','parry'];
  for(const mode of modes){
    if(mode!==modes[0]){
      await page.goto('http://127.0.0.1:4317/?sprite=1&pattern='+(belly?'iron&night=0':mode==='escape'?'surf&night=0':'surf'));
      await page.waitForFunction(()=>window.reviewReady(),null,{polling:100});
    }
    await mouse.move(520,310);
    let previous='',state;
    for(let i=0;i<(belly?4.75:7.5)*fps;i++){
      const sec=i/fps;
      state=await page.evaluate(n=>{
        window.advanceFrames(n);
        const {pattern,attack,shellHits,parry,locked,motion,stamina,bossDir}=document.querySelector('canvas').dataset;
        return {pattern,attack,shellHits,parry,locked,motion,stamina,bossDir,
          hp:document.querySelector('#health').textContent,
          energy:document.querySelector('#electricTrack').getAttribute('aria-valuenow')};
      },i?60/fps:0);
      assert.equal(state.locked,'true');
      if(belly){
        if(mode==='belly'&&sec===1.4){await k.down('Shift');await k.down('d');}
        if(mode==='belly'&&sec===2.4){await k.up('d');await k.up('Shift');}
        if(sec===2.45){assert.equal(state.attack,'brace');await k.press('j');}
        if(sec===2.7)assert.equal(state.attack,mode==='belly'?'brace':'coil');
      }else if(mode==='hold'){
        if(sec===.1)await k.down('y');
        if(sec===1.5)await k.up('y');
        if(sec===2.05)await mouse.down({button:'right'});
        if(sec===5.95){
          assert.equal(state.motion,'guard');
          assert.equal(+state.stamina,60);
          assert.ok(+state.energy>0);
        }
        if(sec===6.2)await mouse.up({button:'right'});
      }else if(mode==='escape'){
        if(sec===2.5||sec===4.85){
          const key=sec===2.5?'w':'s';
          await k.down(key);await k.press('Space');await k.up(key);
        }
        if(sec===5.15){await k.down('Shift');await k.down('s');}
        if(sec===5.7){await k.up('s');await k.up('Shift');}
      }else if([2.7,4.7,5.85].includes(sec)){
        assert.equal(state.parry,'true');
        await k.press('Space');
      }
      const tag=[state.attack,state.shellHits,state.parry,state.motion,state.hp].join('/');
      if(previous!==tag){events.push({mode,sec,...state});previous=tag;}
      await capture();
    }
    const result={shell:'hit,hit',belly:'',hold:'block,block,hit',escape:'evade,evade,miss',parry:'parry,parry,parry'};
    assert.equal(state.shellHits,result[mode]);
    assert.equal(state.hp,(2000-(mode==='belly'?10:mode==='parry'?3*returnDamage:0))+' / 2000');
    if(mode==='belly'||mode==='parry')assert.equal(+state.energy,mode==='belly'?5:30);
    console.log(mode,state.shellHits,state.hp,state.energy);
  }
}

async function recordIron(page,fps,events,capture){
  const {keyboard:k,mouse}=page,button={button:'right'};
  const cases={side:'hit,hit',guard:'hit,block',tail:'parry,parry',roll:'miss,miss',wait:''};
  for(const [mode,expected] of Object.entries(cases)){
    if(mode!=='side'){
      await page.goto('http://127.0.0.1:4317/?sprite=1&pattern=iron'+(mode==='tail'||mode==='wait'?'&night=0':''));
      await page.waitForFunction(()=>window.reviewReady(),null,{polling:100});
    }
    await mouse.move(500,310);
    if(mode==='side')await mouse.wheel(0,640);
    let previous='',state;
    for(let i=0;i<(mode==='wait'?3.6:5.25)*fps;i++){
      const sec=i/fps;
      state=await page.evaluate(n=>{
        window.advanceFrames(n);
        const {pattern,attack,shellHits,parry,locked,motion,stamina}=document.querySelector('canvas').dataset;
        return {pattern,attack,shellHits,parry,locked,motion,stamina,
          hp:document.querySelector('#health').textContent,
          energy:document.querySelector('#electricTrack').getAttribute('aria-valuenow')};
      },i?60/fps:0);
      assert.equal(state.locked,String(mode!=='side'));
      if(sec===1.75)assert.equal(state.attack,'brace');
      if(mode==='guard'){
        if(sec===.1)await k.down('y');
        if(sec===1.15)await k.up('y');
        if(sec===2.35||sec===3.2)await mouse.down(button);
        if(sec===2.9||sec===4.15)await mouse.up(button);
        if(sec===2.65||sec===3.65)assert.equal(state.motion,'guard');
      }
      if(sec===1.85&&mode!=='wait')await k.press(mode==='side'?'a+j':'j');
      if(mode==='tail'&&(sec===2.55||sec===3.55)){
        assert.equal(state.parry,'true');
        await k.press('Space');
      }
      if(mode==='roll'&&sec===2.4){
        await k.down('d');await k.press('Space');await k.up('d');
      }
      if(mode==='wait'&&sec===3.2)assert.equal(state.attack,'unwind');
      const tag=[state.attack,state.shellHits,state.parry,state.motion].join('/');
      if(tag!==previous){events.push({mode,sec,...state});previous=tag;}
      await capture();
    }
    assert.equal(state.shellHits,expected);
    // An unlocked side camera has no boss HUD until a damaging hit.
    assert.equal(state.hp,mode==='side'?'':(2000-(mode==='tail'?2*returnDamage:0))+' / 2000');
    if(mode==='tail')assert.equal(state.energy,'20');
    console.log(mode,state.shellHits,state.hp);
  }
}

async function recordHydro(page,fps,events,capture){
  const {keyboard:k,mouse}=page,button={button:'right'};
  for(const mode of ['roll','tail','block','guard','crash']){
    const crash=mode==='crash',shield=mode==='block'||mode==='guard';
    if(mode!=='roll'){
      await page.goto('http://127.0.0.1:4317/?sprite=1&pattern='+(crash?'shell':mode==='guard'?'hydro&night=0':'hydro'));
      await page.waitForFunction(()=>window.reviewReady(),null,{polling:100});
    }
    await mouse.move(510,320);
    let previous='',state;
    for(let i=0;i<(crash?8:6.5)*fps;i++){
      const sec=i/fps;
      state=await page.evaluate(n=>{
        window.advanceFrames(n);
        const {pattern,attack,result,curtain,shellHits,parry,locked,motion}=document.querySelector('canvas').dataset;
        return {pattern,attack,result,curtain,shellHits,parry,locked,motion,
          hp:document.querySelector('#health').textContent,
          energy:document.querySelector('#electricTrack').getAttribute('aria-valuenow')};
      },i?60/fps:0);
      assert.equal(state.locked,'true');
      if(sec>=1)assert.equal(state.pattern,crash?'shell':'hydro');
      if(shield&&sec===.1)await k.down('y');
      if(shield&&sec===1.4)await k.up('y');
      if(mode==='roll'&&sec===2.55){
        await k.down('d');await k.press('Space');await k.up('d');
      }
      if(crash&&(sec===1.85||sec===3.1))await k.press('Space');
      if((mode==='block'&&sec===3.1)||(crash&&sec===5.55))await mouse.down(button);
      if((mode==='tail'||mode==='guard')&&sec===3.6){
        assert.equal(state.parry,'true');
        if(mode==='guard')await mouse.down(button);
        else await k.press('Space');
      }
      if((shield&&sec===4.1)||(crash&&sec===7.15))await mouse.up(button);
      const tag=[state.attack,state.result,state.curtain,state.shellHits,state.parry].join('/');
      if(tag!==previous){events.push({mode,sec,...state});previous=tag;}
      await capture();
    }
    if(crash)assert.equal(state.shellHits,'parry,parry,hit,hit');
    else{
      assert.equal(state.result,mode==='roll'?'miss':mode==='block'?'hit':'parry');
      if(mode==='roll')assert.equal(state.curtain,'evade');
      if(mode==='tail')assert.equal(state.energy,'10');
      if(mode==='tail'||mode==='guard')assert.equal(state.hp,(2000-returnDamage)+' / 2000');
    }
    console.log(mode,state.result,state.curtain,state.shellHits);
  }
}

async function recordShell(page,fps,events,capture){
  for(const side of [false,true]){
    if(side){
      await page.goto('http://127.0.0.1:4317/?sprite=1&pattern=shell&dir=2&night=0');
      await page.waitForFunction(()=>window.reviewReady(),null,{polling:100});
      await page.mouse.move(480,350);
      await page.mouse.wheel(0,690);
    }
    let previous='',count=0;
    for(let frame=0;frame<8*fps;frame++){
      const sec=frame/fps;
      const state=await page.evaluate(n=>{
        window.advanceFrames(n);
        const {pattern,attack,parry,shellHits,bossHeight,bossDir,pitch,locked}=document.querySelector('canvas').dataset;
        return {pattern,attack,parry,shellHits,bossHeight,bossDir,pitch,locked};
      },frame?60/fps:0);
      if(sec>=1)assert.equal(state.pattern,'shell');
      if(sec===1.85||sec===3.1){
        assert.equal(state.parry,'true');
        await page.keyboard.press('Space');
      }
      // A stationary subject in profile makes the vertical ascent and the
      // committed diagonal easy to see. Strafe and roll in the locked view.
      if(side&&sec===4.4)await page.keyboard.down('d');
      if(side&&sec===4.95)await page.keyboard.up('d');
      if(!side&&sec===5)await page.keyboard.down('a');
      if(sec===6)assert.equal(+state.bossHeight,4.2);
      if(sec===6.25){
        assert.equal(+state.bossHeight,4.2);
        assert.equal(state.attack,'dive');
        if(!side)await page.keyboard.up('a');
      }
      if(sec===6.5)assert.equal(+state.bossHeight,3.15);
      if(!side&&sec===6.45){
        assert.equal(state.parry,'false');
        await page.keyboard.down('d');
        await page.keyboard.press('Space');
        await page.keyboard.up('d');
        events.push({side,sec,input:'sideRoll'});
      }
      const current=state.shellHits?state.shellHits.split(','):[];
      if(current.length!==count){
        assert.equal(sec,[2,3.25,4,6.75][count]);
        assert.equal(current[count],['parry','parry','hit',side?'hit':'evade'][count]);
        count++;
      }
      const tag=[state.attack,state.shellHits,state.pitch,state.parry].join('/');
      if(tag!==previous){events.push({side,sec,...state});previous=tag;}
      await capture();
    }
    assert.equal(count,4);
  }
}

async function recordNear(page,fps,events,capture){
  await page.keyboard.press('q');
  const actions=['roll','tail','guard'];
  const input=new Set(),resolved=new Set();
  let previous='',release=-1;
  for(let frame=0;frame<Math.round(time*fps);frame++){
    const sec=frame/fps;
    await page.evaluate(n=>window.advanceFrames(n),frame?60/fps:0);
    const state=await page.evaluate(()=>{
      const {pattern,attack,parry,result,motion,locked}=document.querySelector('canvas').dataset;
      return {pattern,attack,parry,result,motion,locked,hp:document.querySelector('#health').textContent,
        energy:document.querySelector('#electricTrack').getAttribute('aria-valuenow')};
    });
    assert.equal(state.locked,'true');
    const n=rounds.findLastIndex(r=>sec>=r.start);
    const action=actions[n%actions.length];
    if(state.attack==='flight'&&!input.has(n)&&
      (action==='roll'||(state.parry==='true'&&sec>=rounds[n].contact-.15))){
      input.add(n);
      if(action==='guard'){
        await page.mouse.move(520,360);
        await page.mouse.down({button:'right'});
        release=frame+7;
      }else{
        if(action==='roll')await page.keyboard.down('d');
        await page.keyboard.press('Space');
        if(action==='roll')await page.keyboard.up('d');
      }
      events.push({sec,input:action});
    }
    if(frame===release)await page.mouse.up({button:'right'});
    if(state.result&&state.attack==='recover'&&!resolved.has(n)){
      assert.equal(state.pattern,rounds[n].move.id);
      assert.ok(Math.abs(sec-rounds[n].contact)<1/fps-1e-8,'착탄 시각 '+sec+'초');
      if(action==='roll')assert.ok(['miss','evade'].includes(state.result));
      else assert.equal(state.result,'parry');
      if(action==='tail')assert.equal(state.energy,'10');
      resolved.add(n);
    }
    const tag=[state.pattern,state.attack,state.parry,state.result,state.hp,state.motion].join('/');
    if(tag!==previous){events.push({sec,...state});previous=tag;}
    await capture();
  }
  assert.equal(resolved.size,rounds.length);
  const damage=(rounds.length-Math.ceil(rounds.length/3))*returnDamage;
  assert.equal(await page.locator('#health').textContent(),(2000-damage)+' / 2000');
}

async function recordFar(page,fps,events,capture){
  const {keyboard:k,mouse}=page;
  const right={button:'right'};
  const script={
    full:['block','block','block','block'],
    low:['block','block','block','block'],
    stand:['hit','hit','hit','hit'],
    roll:['miss','miss','miss','miss']
  };
  await mouse.move(520,360);
  for(const [mode,expected] of Object.entries(script)){
    const guard=mode==='full'||mode==='low';
    if(mode!=='full')await k.press('1');
    await k.press('q');
    await k.down('s');
    if(mode==='low')await k.down('Shift');
    let prev='',count=0;
    for(let frame=0;frame<7*fps;frame++){
      const sec=frame/fps;
      await page.evaluate(n=>window.advanceFrames(n),frame?60/fps:0);
      const state=await page.evaluate(()=>{
        const {pattern,attack,parry,result,motion,locked,rain,slam,stamina,blockDelay}=document.querySelector('canvas').dataset;
        return {pattern,attack,parry,result,motion,locked,rain,slam,stamina,blockDelay,
          hp:document.querySelector('#health').textContent,
          energy:document.querySelector('#electricTrack').getAttribute('aria-valuenow')};
      });
      assert.equal(state.locked,'true');
      if(sec===1.4){
        assert.equal(state.pattern,'barrage');
        await k.up('s');
        if(mode==='low')await k.up('Shift');
        if(guard)await k.down('y');
      }
      if(guard&&sec===2.55){
        await k.up('y');
        await mouse.down(right);
      }
      if(sec===3.85&&!guard){
        assert.equal(state.parry,'true');
        await k.press('Space');
      }
      if(sec===4){
        assert.equal(state.result,guard?'block':'parry');
        assert.equal(+state.blockDelay,guard?.62:0);
        if(!guard)assert.equal(state.energy,'10');
        if(mode==='full')assert.equal(+state.stamina,80);
      }
      if(sec===4.1&&mode==='roll'){
        await k.down('d');
        await k.press('Space');
        await k.up('d');
      }
      if(mode==='roll'&&sec===4.2)assert.equal(state.motion,'sideRoll');
      const results=state.rain?state.rain.split(','):[];
      if(results.length!==count){
        assert.equal(Math.round(sec*100),450+30*count);
        assert.equal(results[count],expected[count]);
        count++;
        if(mode==='full')assert.equal(+state.stamina,80-15*count);
      }
      if(sec<5.9)assert.equal(state.slam,'');
      if(sec===5.9){
        assert.equal(state.slam,mode==='full'?'block':mode==='roll'?'miss':'hit');
        if(guard)assert.equal(+state.stamina,0);
      }
      if(sec===6.2&&guard)await mouse.up(right);
      const tag=[state.pattern,state.attack,state.parry,state.result,state.rain,state.slam,state.hp,state.motion].join('/');
      if(prev!==tag){events.push({mode,sec,...state});prev=tag;}
      await capture();
    }
    assert.equal(count,4);
  }
}
