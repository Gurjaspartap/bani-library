const normal = s => s.normalize("NFC").replace(/[॥।].*$/u, "").replace(/[^\p{L}\p{M}\p{N}ੴ]/gu, "");
export const tokens = text => text.split(/\s+/).filter(s => normal(s) && !s.startsWith("॥"));

// Hunt-Szymanski alignment. Each matched word consumes one reference and audio position.
function match(ref, heard) {
  const positions = new Map();
  for (let i = heard.length - 1; i >= 0; i--) {
    const key = normal(heard[i].word);
    if (!positions.has(key)) positions.set(key, []);
    positions.get(key).push(i);
  }
  const tails = [];
  ref.forEach((word, i) => {
    for (const j of positions.get(normal(word)) ?? []) {
      let lo = 0, hi = tails.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (tails[mid].j < j) lo = mid + 1;
        else hi = mid;
      }
      tails[lo] = {i, j, prev: tails[lo - 1]};
    }
  });
  const result = [];
  for (let p = tails.at(-1); p; p = p.prev) result[p.i] = heard[p.j];
  return result;
}

export function align(transcript, reference) {
  const heard = transcript.words.filter(w => normal(w.word) && w.end > w.start);
  if (!heard.length) throw Error("No timed speech detected.");
  const rows = [];
  if (reference) {
    const matched = match(reference.flatMap(r => tokens(r.text)), heard);
    let offset = 0;
    for (const line of reference) {
      const count = tokens(line.text).length;
      const hits = Array.from({length:count}, (_,i) => matched[offset+i]);
      offset += count;
      rows.push({...line, hits});
    }
  } else {
    let group = [];
    for (const [i,w] of heard.entries()) {
      group.push(w);
      const next = heard[i+1];
      if (!next || next.start-w.end >= .4 || /[।॥.!?]$/u.test(w.word) || group.length >= 14) {
        rows.push({text:group.map(x=>x.word.trim()).join(" "), hits:group});
        group = [];
      }
    }
  }
  const review = [];
  const words = rows.map(({hits}, i) => {
    const count = hits.filter(Boolean).length;
    if (!count || count < hits.length) review.push({id:i+1, matched:count, total:hits.length,
      unmatched:hits.flatMap((hit,j)=>hit?[]:[tokens(rows[i].text)[j]])});
    if (!count || count < hits.length / 3) return [];
    return hits.map((hit,j) => {
      if (hit) return Math.round(hit.start*100);
      const a = hits.slice(0,j).findLastIndex(Boolean);
      const b = hits.findIndex((w,k)=>k>j && w);
      if (a<0) return Math.round(hits[b].start*100);
      if (b<0) return Math.round(hits[a].start*100);
      return Math.round(100*(hits[a].start+(hits[b].start-hits[a].start)*(j-a)/(b-a)));
    });
  });
  let end = Math.max(transcript.duration || 0, heard.at(-1).end);
  const lines = rows.map(({text,verse,metre,english},i) => ({
    id:i+1, verse, metre, text, english,
    start:words[i].length ? words[i][0]/100 : null, end:null
  }));
  for (const line of lines.toReversed()) {
    if (line.start === null) continue;
    if (line.start >= end) {
      words[line.id-1] = [];
      line.start = null;
      review.push({id:line.id, reason:"Overlapping speech"});
    } else {
      line.end = end;
      end = line.start;
    }
  }
  if (!lines.some(l=>l.start !== null)) throw Error("No alignment. Check Gurmukhi transcript and reference.");
  return {lines,words,review};
}
