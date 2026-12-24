import { open } from './cdp.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
const [id, dir, list, n = '7'] = process.argv.slice(2)
mkdirSync(dir, { recursive: true })
const p = await open({ width: 1920, height: 1080 })
const shots = list.split(',').map((s) => s.split('='))
await p.go(`https://www.youtube.com/watch?v=${id}&t=${Math.floor(shots[0][1])}s`, 3500)
await p.ev(`(async()=>{const v=document.querySelector('video'),pl=document.querySelector('#movie_player');v.muted=true;pl.setPlaybackQualityRange('hd1080','hd1080');for(let i=0;i<12&&pl.className.includes('ad-showing');i++){document.querySelector('.ytp-skip-ad-button,.ytp-ad-skip-button-modern')?.click();await new Promise(r=>setTimeout(r,700))}
try{pl.playVideo();await v.play()}catch(e){};for(let i=0;i<14&&v.videoHeight<1080;i++)await new Promise(r=>setTimeout(r,400));return v.videoHeight})()`).then((h) => console.log('height', h))
for (const [name, t] of shots) {
  const r = await p.ev(`(async()=>{const v=document.querySelector('video'),pl=document.querySelector('#movie_player');v.playbackRate=1;pl.seekTo(${+t - 0.3},true);try{await v.play()}catch(e){};
  const t0=performance.now();while((v.seeking||v.readyState<3||v.currentTime<${+t - 0.4}||v.currentTime>${+t}+3)&&performance.now()-t0<9000)await new Promise(r=>setTimeout(r,40));
  v.playbackRate=0.25;const c=document.createElement('canvas');c.width=1920;c.height=1080;const g=c.getContext('2d');const bm=[];
  await new Promise(done=>{const f=(_,m)=>{if(m.mediaTime>=${+t}-0.05)bm.push([m.mediaTime,createImageBitmap(v)]);if(bm.length>=${n})done();else v.requestVideoFrameCallback(f)};v.requestVideoFrameCallback(f);setTimeout(done,7000)});v.pause();
  const out=[];for(const [m,b] of bm){g.drawImage(await b,0,0,1920,1080);out.push([m,c.toDataURL('image/png')])}return JSON.stringify([v.videoHeight,out])})()`)
  const [h, out] = JSON.parse(r)
  out.forEach(([m, d], i) => writeFileSync(`${dir}/${name}-${i}.png`, Buffer.from(d.split(',')[1], 'base64')))
  console.log(name, h, out.length, out[0]?.[0])
}
await p.close()
