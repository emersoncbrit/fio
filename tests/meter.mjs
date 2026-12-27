import {execFileSync} from 'node:child_process'
import {Meter,db} from '../meter.mjs'
import assert from 'node:assert/strict'
for(let f of [100,440,1000,3500,10000]){
 let raw=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','sine=f='+f+':d=2:r=48000','-f','f32le','-'])
 let a=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4)
 let m=new Meter(48000);m.push([a,a]);let reading=m.finish()
 let result=execFileSync('ffmpeg',['-loglevel','error','-f','f32le','-ar','48000','-ac','1','-i','-','-af','pan=stereo|c0=c0|c1=c0,ebur128=peak=true:metadata=1,ametadata=print:file=-','-f','null','-'],{input:raw}).toString()
 let ref=+result.match(/lavfi.r128.I=(.*)/g).at(-1).split('=')[1]
 let peak=db(+result.match(/lavfi.r128.true_peak=(.*)/g).at(-1).split('=')[1])
 console.log(f,reading.lufs.toFixed(2),ref,db(reading.peak).toFixed(2),peak.toFixed(2))
 assert.ok(Math.abs(reading.lufs-ref)<.2&&Math.abs(db(reading.peak)-peak)<.5)
}
