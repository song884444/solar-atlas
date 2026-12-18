const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path');
const url=pathToFileURL(path.resolve(__dirname,'../dist/solar-atlas.html')).href;
const exe=process.env.CHROME_PATH;
module.exports=async function open(w=1920,h=1080,manual=true){
 const b=await chromium.launch(exe ? {executablePath:exe} : {channel:process.platform==='win32'?'msedge':'chrome'}); const p=await b.newPage({viewport:{width:w,height:h}});
 p.on('pageerror',e=>console.log('ERROR',e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('console',m.text().slice(0,1800))});
 try{await p.goto(url+(manual?'#frame':''));await p.waitForFunction(()=>window.ready,null,{timeout:15000})}catch(e){await b.close();throw e}
 return [b,p]
}
