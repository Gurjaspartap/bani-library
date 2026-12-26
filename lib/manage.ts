export type Asset = {
  name:string; size:number; version:string; url:string;
  kind:"Audio"|"Text"|"Timing"|"Glossary"|"Other";
  slot?:string; original?:boolean; missing?:boolean;
};
export type Folder = {
  files:Asset[];
  drafts:Record<string,{line:string;meaning:string|null}>;
  missing:string[];
  history:{name:string;when:number;id:string;slot:string}[];
};

