// 게임의 팔레트 셀을 무손실 인덱스 PNG로 직렬화한다.
import {deflateSync,crc32} from 'node:zlib';
import {writeFile} from 'node:fs/promises';
import {width,height,palette} from './draw.mjs';
import {frame} from './poses.mjs';

function u32(n){
  const b=Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type,data) {
  const bytes=Buffer.concat([Buffer.from(type),data]);
  return Buffer.concat([u32(data.length),bytes,u32(crc32(bytes))]);
}
function png(w,h,data) {
  const header=Buffer.concat([u32(w),u32(h),Buffer.from([8,3,0,0,0])]);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('PLTE',Buffer.from('000000'+palette.slice(1).join(''),'hex')),
    chunk('tRNS',Buffer.from([0])),chunk('IDAT',deflateSync(data,{level:9})),chunk('IEND',Buffer.alloc(0))
  ]);
}
for (const [action,count] of [['idle',4],['run',8],['cheer',4]]){
  const w=width*count,h=height*8;
  const data=Buffer.alloc((w+1)*h);
  for(let dir=0;dir<8;dir++)for(let f=0;f<count;f++){
    const cel=frame(action,dir,f);
    for(let y=0;y<height;y++)data.set(cel.subarray(y*width,(y+1)*width),(dir*height+y)*(w+1)+1+f*width);
  }
  await writeFile('sprites/'+action+'.png',png(w,h,data));
}
