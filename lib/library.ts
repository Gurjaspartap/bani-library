import catalog from "./catalog.json";

import coverage from "./coverage.json";
import approved from "./approved-banis.json";

export const library = catalog.map(item => ({
  ...item, ...coverage[item.slug as keyof typeof coverage],
  audio: coverage[item.slug as keyof typeof coverage].tracks > 0
})).concat(approved);
export type Bani = typeof library[number];

