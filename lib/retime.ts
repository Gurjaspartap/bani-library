export type Marks = Record<number, number>;

// Interpolate between confirmed line starts, keeping both ends fixed.
export function retime(marks: Marks, end: number) {
  const points = Object.entries(marks).map(([x,y]) => [+x,y]).sort((a,b)=>a[0]-b[0]);
  points.unshift([0,0]);
  points.push([end,end]);
  if (points.some(([x,y],i) => !Number.isFinite(x+y) ||
    (i && (x<=points[i-1][0] || y<=points[i-1][1])))) return null;
  return (time:number) => {
    if (time<=0 || time>=end) return time;
    const i=points.findIndex(([x])=>x>=time);
    const [a,b]=points[i-1], [x,y]=points[i];
    return b+(time-a)/(x-a)*(y-b);
  };
}

/**
 * Map timing marks from a reference recording to a recording with a different
 * duration. Until listening anchors are added, interpolation is approximate.
 * The original recording's confirmed timings remain unchanged.
 */
export function retimeToDuration(marks:Marks, referenceEnd:number, actualEnd:number){
  if(!Number.isFinite(referenceEnd)||!Number.isFinite(actualEnd)||referenceEnd<=0||actualEnd<=0)return null;
  const points:[[number,number],...Array<[number,number]>]=[[0,0],...Object.entries(marks).map(([x,y]):[number,number]=>[Number(x),y]).sort((a,b)=>a[0]-b[0]),[referenceEnd,actualEnd]];
  if(points.some(([x,y],i)=>!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||
    (i>0&&(x<=points[i-1][0]||y<=points[i-1][1]))))return null;
  return (time:number)=>{
    if(time<=0)return 0;
    if(time>=referenceEnd)return actualEnd;
    let left=0,right=points.length-1;
    while(right-left>1){const mid=(left+right)>>>1;if(points[mid][0]<=time)left=mid;else right=mid;}
    const [x0,y0]=points[left],[x1,y1]=points[right];
    return y0+(time-x0)*(y1-y0)/(x1-x0);
  };
}
