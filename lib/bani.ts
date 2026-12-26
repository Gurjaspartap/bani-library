export type BaniLine = { id: string; text: string };
export type Cue = { lineId: string; start: number };
export type BaniProject = {
  version: 1;
  title: string;
  lines: BaniLine[];
  recording: { fileName: string; cues: Cue[] };
};

export function activeLine(cues: Cue[], seconds: number): string | undefined {
  let low = 0;
  let high = cues.length - 1;
  let result: string | undefined;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    if (cues[middle].start <= seconds) {
      result = cues[middle].lineId;
      low = middle + 1;
    } else high = middle - 1;
  }
  return result;
}
