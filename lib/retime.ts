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
