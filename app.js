'use strict'
const $=id=>document.getElementById(id)
const canvas=$('hand'),ctx=canvas.getContext('2d')
let grip=false,yaw=-25,pitch=-10,roll=16,drag=null,moving=false,frame=0,start=0
const titles={home:'A glove for AI hands',research:'Research roadmap',playground:'Grasp playground',join:'Join the founding team'}
function route(){
 const id=Object.hasOwn(titles,location.hash.slice(1))?location.hash.slice(1):'home'
 document.querySelectorAll('main>section').forEach(el=>el.hidden=el.id!==id)
 document.querySelectorAll('nav a').forEach(el=>el.classList.toggle('on',el.hash==='#'+id))
 document.title=titles[id]+' | Veylmek'
 scrollTo(0,0)
 if(id==='home')schedule()
}
window.addEventListener('hashchange',route)
function draw(){
 frame=0
 if($('home').hidden){moving=false;$('replay').textContent='↻  Replay fitting';return}
 if(moving){
 let elapsed=performance.now()-start
 $('fit').value=Math.min(100,Math.round(elapsed/43))
 if(elapsed>=4300){moving=false;$('replay').textContent='↻  Replay fitting'}
 }
 const size=drag||moving?384:Math.min(1400,Math.max(680,Math.round(canvas.clientWidth*1.6)))
 canvas.width=canvas.height=size
 const image=ctx.createImageData(size,size)
 renderHand(image.data,size,grip,$('fit').value/100,yaw,pitch,roll)
 ctx.putImageData(image,0,0)
 if(moving)schedule()
}
function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
function stop(){moving=false;$('replay').textContent=+$('fit').value<100?'▷  Play fitting':'↻  Replay fitting';schedule()}
function reset(){yaw=grip?-22:-25;pitch=-10;roll=grip?9:16;schedule()}
function play(resume=false){moving=true;start=performance.now()-(resume?43*$('fit').value:0);$('replay').textContent='Ⅱ  Pause fitting';schedule()}
$('reset').onclick=reset
$('fit').oninput=stop
$('replay').onclick=()=>moving?stop():play(+$('fit').value<100)
function select(two){
 grip=two
 $('two').setAttribute('aria-pressed',two)
 $('five').setAttribute('aria-pressed',!two)
 $('fig').textContent=two?'02 / Gripper':'01 / Hand'
 canvas.setAttribute('aria-label',two?'3D two-finger gripper. Drag to rotate.':'3D five-finger hand. Drag to rotate.')
 reset()
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){$('fit').value=100;stop()}else play()
}
$('five').onclick=()=>select(false)
$('two').onclick=()=>select(true)
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,pitch];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(drag){yaw=drag[2]+(e.clientX-drag[0])*.55;pitch=drag[3]-(e.clientY-drag[1])*.5;schedule()}}
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;schedule()}
canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();yaw+=e.key==='ArrowLeft'?-10:e.key==='ArrowRight'?10:0;pitch+=e.key==='ArrowUp'?10:e.key==='ArrowDown'?-10:0;schedule()}}
$('field').innerHTML=Array.from({length:72},(_,i)=>{
 const x=i%12,y=Math.floor(i/12),s=Math.exp(-((x-7)**2+(y-2)**2)/6)
 return '<circle cx="'+(43+x*14)+'" cy="'+(23+y*14)+'" r="'+(2+s*5)+'" fill="'+(s>.1?'#f45420':'#444')+'" stroke="none"/>'
}).join('')
const parameters=[['Mass','g',50,1000,10],['Friction coefficient','',.1,1,.05],['Fixed force per jaw','N',1,15,.5],['Object limit per jaw','N',1,15,.5],['Lift acceleration','m/s²',0,4,.5]]
const presets=[[500,.45,5,10,1],[100,.6,5,2,1],[750,.25,7,15,1]]
$('params').innerHTML=parameters.map(([name,u,min,max,step],i)=>'<label>'+name+'<output id="o'+i+'"></output><input type="range" id="p'+i+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')
function simulate([mass,mu,fixed,cap,acc],adaptive){
 const load=mass/1000*(9.81+acc),force=adaptive?Math.min(15,cap,1.15*load/(2*mu)):fixed
 const support=2*mu*force
 return {force,support,load,result:force>cap?'Damage risk':support+1e-9<load?'Slips':'Holds'}
}
let simFrame=0
function refresh(run=false){
 cancelAnimationFrame(simFrame)
 const values=parameters.map((p,i)=>{let n=+$('p'+i).value;$('o'+i).textContent=n+' '+p[1];return n})
 let models=[false,true].map(a=>simulate(values,a))
 const item=['<path d="M91 137h18v10l10 12v52H81v-52l10-12Z" fill="#bbe0e6" stroke="#55787b" stroke-width="2"/><rect x="89" y="132" width="22" height="9" rx="2" fill="#395357"/><path d="M83 173h34v34H83Z" fill="#68b4c4"/>','<path d="M72 149h56l-9 62H81Z" fill="#e6c599" stroke="#aa8755" stroke-width="2"/><path d="M69 149h62" stroke="#8c683f" stroke-width="5"/>','<rect x="77" y="140" width="46" height="71" rx="6" fill="#a4afae"/><path d="M87 144v63" stroke="#e1e5e2" stroke-width="7"/>'][$('object').selectedIndex]
 document.querySelector('.trials').innerHTML=models.map((m,i)=>'<div class="trial"><h3>'+['Fixed grip','Adaptive grip'][i]+'</h3><svg viewBox="0 0 200 230" aria-hidden="true"><path d="M8 212h184" stroke="#bbb"/><g id="j'+i+'"><rect x="84" y="-28" width="32" height="126" fill="#b3bab8"/><rect x="37" y="83" width="126" height="29" rx="6" fill="#212425"/>'+[-1,1].map(side=>'<g id="f'+i+side+'" transform="translate('+(100+side*53)+' 0)"><rect x="-9" y="109" width="18" height="84" rx="5" fill="#555957"/><rect x="-10" y="155" width="20" height="38" rx="5" fill="'+(i?'#ed501e':'#232725')+'"/></g>').join('')+'</g><g id="item'+i+'">'+item+'</g></svg><b id="out'+i+'">'+(run?'Lifting…':'Ready')+'</b><p id="stat'+i+'">Load '+m.load.toFixed(2)+' N<br>Force / jaw —</p></div>').join('')
 if(!run)return
 let t0=performance.now()
 function tick(t){
 let f=Math.min(1,(t-t0)/1900),close=Math.min(f*4,1),lift=Math.min(1,Math.max(0,(f-.25)/.65)),y=-67*lift*lift*(3-2*lift)
 models.forEach((m,i)=>{
 $('j'+i).setAttribute('transform','translate(0 '+y+')')
 for(let side of [-1,1])$('f'+i+side).setAttribute('transform','translate('+(100+side*(53-close*[24,18,20][$('object').selectedIndex]))+' 0)')
 $('item'+i).setAttribute('transform','translate(0 '+(m.support+1e-9<m.load?0:y)+')')
 $('stat'+i).innerHTML='Load '+m.load.toFixed(2)+' N<br>Force / jaw '+(close*m.force).toFixed(2)+' N<br>Friction capacity '+(close*m.support).toFixed(2)+' N'
 if(f>=1){$('out'+i).textContent=m.result;$('out'+i).style.color=m.result==='Holds'?'#237452':'#bf4119'}
 })
 if(f<1)simFrame=requestAnimationFrame(tick)
 }
 simFrame=requestAnimationFrame(tick)
}
function preset(){presets[$('object').selectedIndex].forEach((x,i)=>$('p'+i).value=x);refresh()}
$('object').onchange=$('defaults').onclick=preset
$('params').oninput=()=>refresh()
$('run').onclick=()=>refresh(true)
preset()
const steps=[
 ['01 · Current','Digital concept','Explore a modular glove and a simplified two-contact lift. Identify the failures to measure on our first physical gripper.'],
 ['02 · Planned','Bench prototype','Compare pressure-only and shear-sensitive pads. Measure repeatability, drift, fit time and how bending affects contact readings.'],
 ['03 · Planned','Physical lift trials','Randomize object loads and compare fixed grip, motor feedback and tactile correction with identical pads. Publish drops, damage, false corrections and cycle times.'],
 ['04 · Planned','Transfer tests','Keep the controller fixed across two pretrained robot policies. Document the calibration and adapter changes needed for a second gripper.'],
 ['05 · Longer term','Five-finger glove','Extend coverage to the palm and finger segments. Measure joint clearance, wear and false contact signals during bending.']]
const roles=[
 ['Embedded electronics','Design a compact sensor reader. Bring up synchronized sampling and measure the delay from fingertip contact to host data.'],
 ['Soft materials & mechanics','Build removable fingertip pads and flexible sleeves. Test fit, friction, durability and cable routing through repeated grasps.'],
 ['Robotics controls','Integrate one gripper through its supported interface. Compare a bounded tactile response with a tuned motor-feedback baseline.'],
 ['Perception & robot learning','Build a reproducible slip dataset, separate actual object motion from finger bending and evaluate frozen robot policies.']]
function rows(id,data){$(id).innerHTML=data.map(([a,b,c])=>'<div class="row"><small>'+a+'</small><h3>'+b+'</h3><p>'+c+'</p></div>').join('')}
rows('steps',steps);rows('roles',roles.map(([a,b],i)=>['0'+(i+1)+' / Focus',a,b]))
$('focus').innerHTML=roles.map(([title])=>'<option>'+title+'</option>').join('')
function intro(){return 'Hi Veylmek, I’m interested in joining the founding team. My focus is '+$('focus').value+'.\n\nOne project I built and my contribution:\nProject link:\nI could help with:\nAvailability: '}
$('note').value=intro()
let previous=$('focus').value
$('focus').onchange=()=>{$('note').value=$('note').value.replace('My focus is '+previous+'.','My focus is '+$('focus').value+'.');previous=$('focus').value;$('status').textContent='Review your message before copying.'}
$('copy').onclick=async()=>{
 $('note').select()
 try{await navigator.clipboard.writeText($('note').value);$('status').textContent='Copied. Open LinkedIn to paste and send your message.'}
 catch{$('status').textContent='Text selected. Use your device’s Copy command, then paste into LinkedIn.'}
}
route()
