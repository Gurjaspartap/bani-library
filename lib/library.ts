import catalog from "./catalog.json";

import coverage from "./coverage.json";

export const library = catalog.map(item => ({
  ...item, ...coverage[item.slug as keyof typeof coverage],
  audio: coverage[item.slug as keyof typeof coverage].tracks > 0
}));
export type Bani = typeof library[number];

