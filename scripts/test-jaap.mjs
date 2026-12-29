import {chromium} from "playwright-core";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const lines=JSON.parse(readFileSync("public/jaap-lines.json"));
const browser=await chromium.launch({channel:"chrome", args:["--autoplay-policy=no-user-gesture-required"]});
try{
for(const [width,height] of [[1366,850],[390,844]]){
 const page=await browser.newPage({viewport:{width,height}});
 page.on("pageerror",err=>console.log("Page error",err.message));
 page.on("response",r=>{if(r.url().includes(".mp3"))console.log(r.status(),r.headers()['content-range'],r.url())});
 page.on("requestfailed",r=>{if(r.url().includes(".mp3"))console.log("media failed",r.failure())});
 await page.goto("https://bani-library-v7zo.vercel.app/jaap-sahib",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.querySelector("audio")?.readyState>0 || document.querySelector("audio")?.error);
 console.log("Source",await page.locator('audio').evaluate(m=>[m.currentSrc,m.error?.message]));
 const media=page.locator('audio');
 console.log(width, await media.evaluate(m=>[m.duration,m.currentSrc,m.seekable.length]));
 assert.ok(Math.abs((await media.evaluate(m=>m.duration))-lines.at(-1).end)<1);
 await page.getByRole("button",{name:"Play",exact:true}).click();
 await page.waitForFunction(()=>document.querySelector("audio").currentTime>0.1);
 for(const idx of [lines.findIndex(l=>l.start!==null),406,807,120]){
    const row=page.locator("section[data-line='"+idx+"']");
    const stamp=row.locator(".stamp");
    await stamp.evaluate(el=>el.click());
    const t=lines[idx].start;
    await page.waitForFunction(({idx,t})=>{
       const m=document.querySelector("audio");
       return m.currentTime>t+.04 && m.currentTime<t+1.5 && !m.seeking && !!document.querySelector("section[data-line='"+idx+"'][aria-current] .spoken");
    },{idx,t},{timeout:15000});
    console.log("Playing",idx+1,await media.evaluate(m=>m.currentTime));
 }
 await page.keyboard.press("k");
 await page.waitForFunction(()=>document.querySelector("audio").paused);
 await page.keyboard.press("k");
 await page.waitForFunction(()=>!document.querySelector("audio").paused);
 await page.keyboard.press("k");
 await page.waitForFunction(()=>document.querySelector("audio").paused);
 await page.getByRole("button",{name:"Sync lyrics",exact:true}).evaluate(el=>el.click());
 await page.getByText("Choose the line that starts at the paused time.").waitFor();
 await page.locator("section[data-line='120'] .stamp").evaluate(el=>el.click());
 await page.getByRole("button",{name:"Reset sync",exact:true}).evaluate(el=>el.click());
 await page.close();
}
}finally{await browser.close()}
