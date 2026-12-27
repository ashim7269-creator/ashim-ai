const {chromium}=require('playwright'),fs=require('fs'),{spawn}=require('child_process');
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>{console.log('ERR',e);process.exitCode=1});
const font=fs.readFileSync('nunito-800.woff2').toString('base64');
await p.setContent(`<style>@font-face{font-family:Nunito;font-weight:800;src:url(data:font/woff2;base64,${font})}</style><canvas id=c width=1080 height=1920></canvas>`);
await p.addScriptTag({path:'scene.js'});const n=await p.evaluate(t=>init(t),{...JSON.parse(fs.readFileSync('timing.json')),clips:fs.existsSync('clips/clips.json')?JSON.parse(fs.readFileSync('clips/clips.json')):{}});
const foot=async t=>{const k=await p.evaluate(t=>clipAt(t),t);if(!k)return p.evaluate(()=>setFoot(null));let f=k[1],n;while(!fs.existsSync(n=`clips/${k[0]}/${String(f+1).padStart(4,'0')}.jpg`)&&f>0)f--;await p.evaluate(u=>setFoot(u),'data:image/jpeg;base64,'+fs.readFileSync(n).toString('base64'))};
const shot=async(t,q)=>{await foot(t);return Buffer.from((await p.evaluate(([t,q])=>{draw(t);return document.getElementById('c').toDataURL('image/jpeg',q)},[t,q])).split(',')[1],'base64')};
if(process.argv[2]){fs.mkdirSync('st',{recursive:true});let i=0;for(const t of process.argv[2].split(','))fs.writeFileSync(`st/${String(i++).padStart(2,'0')}.jpg`,await shot(+t,.9))}
else{const w=+process.argv[3],N=+process.argv[4];fs.mkdirSync('fr',{recursive:true});const[A,B]=(process.env.RANGE||'0,1e9').split(',').map(Number);for(let i=w;i<n;i+=N)if(i>=A&&i<=B)fs.writeFileSync(`fr/${String(i).padStart(5,'0')}.jpg`,await shot(i/30,.97))}
await b.close()})()
