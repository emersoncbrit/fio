import assert from 'node:assert/strict'
import {readFile,access} from 'node:fs/promises'
const config=JSON.parse(await readFile('vercel.json','utf8'))
assert.equal(config.outputDirectory,'dist')
const built=await readFile('dist/index.html','utf8')
for(const folder of ['.',config.outputDirectory]){
 const html=await readFile(folder+'/index.html','utf8')
 assert.equal(html.replace('<base href="./dist/">',''),built)
 const base=html.match(/<base href="([^"]+)"/)?.[1]||'./'
 assert.equal(new URL(base,'https://example.org/').pathname,folder==='.'?'/dist/':'/')
 for(const path of ['app.js','style.css','ana-worker.js','speech-worker.js','aac.worker.js','0.webm','1.jpg','2.webm'])await access(folder+'/'+base+path)
}
console.log('OK • editor at / from both repository root and dist')
