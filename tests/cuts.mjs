import assert from 'node:assert/strict'
import {analyzeBlock} from '../cuts.mjs'
function check(parts,custom={}){
 const peaks=parts.flatMap(([n,v])=>Array(n).fill(v))
 let n={a:{peaks},duration:peaks.length*.02,cut:true,...custom}
 analyzeBlock(n,{cut:true,threshold:-40,pause:500})
 return n
}
for(let length of [24,25,26]){
 let cuts=0
 for(let i=2;i<=101;i++)if(check([[i,.1],[length,0],[50,.1]]).removed>.01)cuts++
 assert.equal(cuts,length>=25?100:0);console.log(length*20+' ms',cuts)
}
for(let n of [check([[1,.2],[50,0],[50,.1]]),check([[50,.1],[50,0],[1,.2]])]){
 assert.equal(n.spans[0][0],0);assert.equal(n.spans.at(-1)[1],n.duration)
}
for(let x=0;x<10000;x++){
 const peaks=Array.from({length:200},(_,i)=>((i*13+x*71)%2371<1350?.1:0))
 let n={a:{peaks},duration:4,cut:true}
 analyzeBlock(n,{cut:true,pause:500,threshold:-40})
 assert.ok(!n.spans.some(([a,b],i)=>a<0||a>=b||b>4||(i&&n.spans[i-1][1]>a)))
 assert.ok(!peaks.some((v,i)=>v&&!n.spans.some(([a,b])=>i*.02+.01>=a&&i*.02+.01<b)))
}
console.log('10.000 casos sem descarte de janelas ativas')
let quiet=check([[50,.1],[50,.008],[50,.1]])
assert.equal(quiet.removed,0)
let manual=check([[50,.1],[50,.008],[50,.1]],{protect:false})
assert.equal(manual.cuts.length,1)
assert.equal(check([[50,.1],[50,.008],[50,.1]],{protect:false,kept:[manual.cuts[0].id]}).removed,0)
assert.equal(check([[50,.1],[50,.008],[50,.1]],{protect:false,sensitivity:-60}).removed,0)
console.log('voz baixa e restauração OK')
