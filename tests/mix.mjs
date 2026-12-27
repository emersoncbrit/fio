import assert from 'node:assert/strict'
import {stereo} from '../mix.mjs'
for(let n of [1,2,4,6,8])for(let i=0;i<=n;i++){
 const pair=stereo({length:1,numberOfChannels:n,getChannelData:j=>[+(j===i||i===n)]})
 assert.ok(pair.some(c=>c[0]>0))
 assert.ok(pair.every(c=>c[0]>=0&&c[0]<=1.000001))
 if(n>=6&&i===2)assert.ok(pair[0][0]===pair[1][0])
}
assert.throws(()=>stereo({length:1,numberOfChannels:3,getChannelData:()=>[1]}))
console.log('mix OK')
