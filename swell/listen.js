const get=id=>document.getElementById(id),play=get('play'),modes=[get('sea'),get('room')],canvas=get('bars'),pen=canvas.getContext('2d'),film=document.querySelector('video')
let ctx,tracks,nodes=[],gains,mode=0,start=0,offset=0,loading=false
function select(i){
 mode=i
 modes.forEach((m,j)=>{
 m.setAttribute('aria-pressed',i===j)
 if(gains)gains[j].gain.setTargetAtTime(i===j?1:0,ctx.currentTime,.03)
 })
 get('note').textContent=modes[i].dataset.note
 draw()
}
function draw(){
 if(!tracks)return
 const data=tracks[mode].getChannelData(0),time=nodes.length?ctx.currentTime-start:offset
 pen.clearRect(0,0,900,180)
 for(let i=0;i<150;i++){
 let peak=0
 for(let j=Math.floor(i*data.length/150);j<(i+1)*data.length/150;j+=9)peak=Math.max(peak,Math.abs(data[j]))
 pen.fillStyle=i/150<time/tracks[0].duration?'#202d4c':'#8994a6'
 const h=Math.min(89,peak*140+2)
 pen.fillRect(i*6,90-h,3,2*h)
 }
 get('clock').textContent='0:'+String(Math.max(0,Math.floor(time))).padStart(2,'0')+' / 0:28'
}
function tick(){draw();if(nodes.length)requestAnimationFrame(tick)}
function stop(reset=false){
 if(!nodes.length)return
 offset=reset?0:Math.max(0,ctx.currentTime-start)
 nodes.forEach(n=>{n.onended=null;n.stop()});nodes=[]
 play.textContent=play.dataset.play;draw()
}
film.onplay=()=>stop()
modes.forEach((m,i)=>m.onclick=()=>select(i))
async function load(){
 ctx=ctx||new AudioContext()
 return tracks=await Promise.all(['1.mp3','2.mp3'].map(async f=>ctx.decodeAudioData(await (await fetch(f)).arrayBuffer())))
}
play.onclick=async()=>{
 if(nodes.length)return stop()
 if(loading)return
 loading=true
 try{
 film.pause()
 ctx=ctx||new AudioContext()
 await ctx.resume()
 if(!tracks){play.textContent='…';await load()}
 if(!film.paused)return
 gains=tracks.map(()=>{const g=ctx.createGain();g.connect(ctx.destination);return g})
 if(offset>=tracks[0].duration)offset=0
 const when=ctx.currentTime+.04
 start=when-offset
 nodes=tracks.map((t,i)=>{const n=ctx.createBufferSource();n.buffer=t;n.connect(gains[i]);gains[i].gain.value=mode===i?1:0;n.start(when,offset);return n})
 nodes[0].onended=()=>stop(true)
 play.textContent=play.dataset.pause;tick()
 }catch{get('note').textContent=play.dataset.error}
 finally{loading=false;if(!nodes.length)play.textContent=play.dataset.play}
}
const observer=new IntersectionObserver(entries=>{if(entries[0].isIntersecting){observer.disconnect();if(!tracks&&!loading)load().then(draw).catch(()=>{})}})
observer.observe(canvas)
