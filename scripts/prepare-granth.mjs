// Section boundaries and column order adapted from Gurjaspartap/jaap-sahib, granth.js.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const collection = [["Jaap Sahib","ਜਾਪੁ ਸਾਹਿਬ",1,34,"Praise through names and qualities of the Divine."],
["Akal Ustat","ਅਕਾਲ ਉਸਤਤਿ",35,79,"Praise of the Timeless One. The composition questions outward distinctions and points to love and the unity of humanity."],
["Bachittar Natak","ਬਚਿਤ੍ਰ ਨਾਟਕ",80,161,"A poetic account of lineage, spiritual purpose and battles, framed by praise of the Divine."],
["Chandi Charitar I","ਚੰਡੀ ਚਰਿਤ੍ਰ ਉਕਤਿ ਬਿਲਾਸ",162,197,"Ukat Bilas recounts battles of the goddess Chandi against powerful adversaries. Notice how the changing metres give the scenes momentum."],
["Chandi Charitar II","ਚੰਡੀ ਚਰਿਤ੍ਰ ਦੂਜਾ",198,243,"A second poetic telling of Chandi’s battles in a different arrangement of metres."],
["Chandi Di Vaar","ਵਾਰ ਸ੍ਰੀ ਭਗਉਤੀ ਜੀ ਕੀ",244,258,"Also called Durga Ki Vaar. This Punjabi ballad opens with remembrance of the Gurus and goes on to describe the contest between Durga and the demons."],
["Gian Prabodh","ਗਿਆਨ ਪ੍ਰਬੋਧ",259,317,"An inquiry into spiritual knowledge and duty that uses dialogue and narrative."],
["Chaubis Avtar","ਚੌਬੀਸ ਅਵਤਾਰ",318,1095,"Narratives of twenty-four incarnations of Vishnu, including extended accounts of Ram and Krishna.",null,"ਬ੍ਰਹਮਾ ਅਵਤਾਰ ॥ੴ"],
["Brahma Avtar","ਬ੍ਰਹਮਾ ਅਵਤਾਰ",1095,1156,"Stories of the incarnations of Brahma and their roles in learning and creation.","ਬ੍ਰਹਮਾ ਅਵਤਾਰ ॥ੴ","ਰੁਦ੍ਰ ਅਵਤਾਰ ॥"],
["Rudra Avtar","ਰੁਦ੍ਰ ਅਵਤਾਰ",1156,1316,"The accounts of Dattatreya and Paras Nath explore discipline, spiritual instruction and power.","ਰੁਦ੍ਰ ਅਵਤਾਰ ॥"],
["Shabad Hazare Patshahi 10","ਸ਼ਬਦ ਹਜ਼ਾਰੇ ਪਾਤਸ਼ਾਹੀ ੧੦",1317,1321,"Hymns in musical measures. Look for the refrain marked ਰਹਾਉ, which draws attention to a central thought.",null,"ਸਵਯੇ ॥"],
["33 Savaiye","੩੩ ਸਵੱਯੇ",1321,1326,"Verses on devotion to the One and the limits of ritual without inward commitment.","ਸਵਯੇ ॥","ੴ ਵਾਹਿਗੁਰੂ ਜੀ ਕੀ ਫਤਹਿ ॥ਸ੍ਵੈਯਾ"],
["Khalsa Mahima","ਖ਼ਾਲਸਾ ਮਹਿਮਾ",1326,1327,"A tribute to the Khalsa. The speaker credits the community with victory, learning and generosity.","ੴ ਵਾਹਿਗੁਰੂ ਜੀ ਕੀ ਫਤਹਿ ॥ਸ੍ਵੈਯਾ","ਸਸਤ੍ਰ ਨਾਮ ਮਾਲਾ ॥"],
["Shastar Naam Mala","ਸ਼ਸਤ੍ਰ ਨਾਮ ਮਾਲਾ",1327,1496,"A collection of weapon names and descriptions. Many names are built through chains of poetic clues.","ਸਸਤ੍ਰ ਨਾਮ ਮਾਲਾ ॥"],
["Charitropakhyan","ਚਰਿਤ੍ਰੋਪਾਖਿਆਨ",1496,2747,"A framed collection of stories about judgement, motives and deception. Includes mature themes and violence. Benti Chaupai appears near the end."],
["Zafarnama","ਜ਼ਫ਼ਰਨਾਮਾ",2748,2757,"A Persian letter to Aurangzeb in Gurmukhi script. It challenges broken promises and reflects on justice and moral courage."],
["Hikayats","ਹਿਕਾਇਤਾਂ",2758,2820,"Persian narrative tales written here in Gurmukhi script. The stories invite reflection on choices, trust and consequences."],
["Tav Prasad Savaiye","ਤ੍ਵ ਪ੍ਰਸਾਦਿ ਸਵੱਯੇ",38,40,"Ten Savaiye from Akal Ustat. This selection begins with Sraavag Sudh.","ਸ੍ਰਾਵਗ ਸੁਧ","ਤ੍ਵਪ੍ਰਸਾਦਿ ॥ ਤੋਮਰ ਛੰਦ"],
["Benti Chaupai","ਬੇਨਤੀ ਚੌਪਈ",2743,2747,"The prayer in Charitar 404 from ਕਬ੍ਯੋ ਬਾਚ ਬੇਨਤੀ through verse 401 in this edition. Other recitation traditions continue further.","ਕਬ੍ਯੋ ਬਾਚ ਬੇਨਤੀ","ਕ੍ਰਿਪਾ ਕਰੀ ਹਮ ਪਰ ਜਗਮਾਤਾ"],
["Ram Avtar","ਰਾਮ ਅਵਤਾਰ",393,547,"The Ram narrative in Chaubis Avtar.",null,"ਕ੍ਰਿਸਨਾਵਤਾਰ ॥ੴ"],
["Krishna Avtar","ਕ੍ਰਿਸਨ ਅਵਤਾਰ",547,992,"The Krishna narrative within Chaubis Avtar.","ਕ੍ਰਿਸਨਾਵਤਾਰ ॥ੴ","ਚੌਬੀਸ ਅਵਤਾਰ ॥"]];
function parsePages(i,pages){
 let [, ,a,b,,first,last]=collection[i],result=[]
 for(let p=a;p<=b;p++){
  let text=pages[p]
  // Separate interleaved columns at section changes without rewriting words.
  const orders={
   992:[20,22,24,26],
   1156:[15,17,19,21,23,25,27],
   1321:[14,16,18,20,22,24,26,28,29,30],
   1496:[14,16,18,20,22,24,26,27]
  }
  if(orders[p]){
   const parts=text.split(/(?<=॥)(?![੦-੯])/u)
   const order=orders[p]
   text=[...order.map(j=>parts[j]),...parts.filter((_,j)=>!order.includes(j))].join('')
   if(p===1496&&i===13)text=text.slice(0,text.indexOf('ੴ'))
   if(p===1496&&i===14)text=text.slice(text.indexOf('ੴ'))
  }
  if(p===a&&first){if(!text.includes(first))throw Error('opening '+i);text=text.slice(text.indexOf(first))}
  if(p===b&&last){if(!text.includes(last))throw Error('ending '+i);text=text.slice(0,text.indexOf(last))}
  for(let s of text.split(/(?<=॥)(?![੦-੯])/u))if(s.trim())result.push([p,s.trim()])
 }
 return result
}

const chunks = JSON.parse(readFileSync('public/granth.json','utf8'));
const pages = ['', ...chunks.flatMap(chunk => JSON.parse(gunzipSync(Buffer.from(chunk,'base64'))))];
const catalog = collection.map(([name,title,start,end],i)=>{
  const slug = name.toLowerCase().replaceAll(' ','-');
  const dir = 'public/banis/'+slug;
  mkdirSync(dir,{recursive:true});
  if (i) {
    const rows = parsePages(i,pages);
    if (i===12) {
      const previous = pages[1326].split(/(?<=॥)(?![੦-੯])/u);
      rows.splice(-1,0,[1326,previous[1]],[1326,previous[3]]);
    }
    if (i===11) {
      const previous = pages[1326].split(/(?<=॥)(?![੦-੯])/u);
      for (const text of [previous[1],previous[3]]) {
        const idx=rows.findIndex(([p,t])=>p===1326 && t===text);
        if(idx>=0) rows.splice(idx,1);
      }
    }
    if (i===5) {
      // Trailing column fragments belong to the preceding stanzas.
      for(const page of [256,257,258]){
        const [tail]=rows.splice(rows.findLastIndex(([p])=>p===page),1);
        rows.splice(rows.findIndex(([p])=>p===page),0,tail);
      }
    }
    for(let p=start;p<=end;p++){
      const text=rows.filter(([page])=>page===p).map(([,line])=>line);
      if (!text.length) throw Error(slug+' '+p);
      writeFileSync(dir+'/'+p+'.json',JSON.stringify(text));
    }
  }
  return {name,title,slug,start,end};
});
writeFileSync('lib/catalog.json',JSON.stringify(catalog,null,2));

