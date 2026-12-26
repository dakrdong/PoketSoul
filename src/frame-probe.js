// Opt-in, non-blocking diagnostics. Submission time is CPU time, not GPU time.
export function frameProbe(canvas){
  const phases=['frame','update','rig','effects','submit'];
  const data=phases.map(()=>[]);
  let last,count=0,previous;
  return {
    begin(now){
      last=performance.now();
      if(previous!=null)data[0].push(now-previous);
      previous=now;
    },
    split(i){
      const t=performance.now();
      data[i].push(t-last);
      last=t;
    },
    end(){
      this.split(4);
      if(data[0].length<240)return;
      const n=data[0].length;
      const report={batch:++count,slow:data[0].filter(v=>v>25).length,
        fps:Math.round(1000*n/data[0].reduce((s,d)=>s+d,0))};
      for(const [i,a] of data.entries()){
        a.sort((a,b)=>a-b);
        report[phases[i]]=[.5,.95,.99].map(k=>+a[Math.floor(k*a.length)].toFixed(2));
        a.length=0;
      }
      canvas.dataset.timings=JSON.stringify(report);
    }
  };
}
