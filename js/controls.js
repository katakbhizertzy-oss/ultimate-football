// Touch + keyboard controls (v4.1)
// - floating joystick: touch anywhere on the left side, the stick appears under the thumb (or "fixed" mode)
// - analog response: dead zone + soft curve for precise dribbling, full speed at the rim
// - aim(): the stick direction is remembered for a moment so pass/shot buttons use it as the aim direction
// - haptic feedback on buttons
export class Controls{
 constructor(callback){
  this.x=0;this.y=0;this.sprint=false;this.callback=callback;this.key={};this.holds={};
  this.opts={float:true,vibrate:true};this.lastAim={x:0,y:0,m:0,t:0};
  const joy=document.getElementById('joystick'),stick=document.getElementById('stick'),zone=document.getElementById('joyzone'),ui=document.getElementById('matchUI');
  let active=null,ctr={x:0,y:0},radius=36;
  const DEAD=.14,vib=ms=>{if(this.opts.vibrate&&navigator.vibrate)try{navigator.vibrate(ms)}catch{}};this.vib=vib;
  const setMode=()=>ui.classList.toggle('fixedjoy',!this.opts.float);this.applyOpts=o=>{Object.assign(this.opts,o);setMode()};setMode();
  const place=e=>{ // floating mode: centre the stick under the thumb, kept fully inside the screen
   const w=joy.offsetWidth,h=joy.offsetHeight,x=Math.max(w/2+8,Math.min(window.innerWidth*.5,e.clientX)),y=Math.max(h/2+8,Math.min(window.innerHeight-h/2-8,e.clientY));
   joy.style.left=(x-w/2)+'px';joy.style.top=(y-h/2)+'px';joy.style.bottom='auto'};
  const unplace=()=>{joy.style.left=joy.style.top=joy.style.bottom=''};
  const move=e=>{
   const dx=e.clientX-ctr.x,dy=e.clientY-ctr.y,d=Math.hypot(dx,dy),v=Math.min(1,d/radius);
   // dead zone, then a gentle curve (small push = slow walk, full push = full speed)
   const raw=Math.max(0,(v-DEAD)/(1-DEAD)),mag=Math.pow(raw,1.2);
   this.x=d>0?dx/d*mag:0;this.y=d>0?dy/d*mag:0;
   if(mag>.25){this.lastAim={x:dx/d,y:dy/d,m:mag,t:performance.now()}}
   joy.style.setProperty('--ang',(Math.atan2(dy,dx)*180/Math.PI+90)+'deg');joy.style.setProperty('--mag',mag.toFixed(2));
   const k=Math.min(d,radius);stick.style.transform=d>0?`translate(${dx/d*k}px,${dy/d*k}px)`:'translate(0,0)'};
  const start=e=>{
   if(active!==null)return;if(e.target!==joy&&e.target!==zone&&e.target!==stick)return;
   e.preventDefault();active=e.pointerId;
   try{(this.opts.float?zone:joy).setPointerCapture(active)}catch{}
   if(this.opts.float)place(e);
   const r=joy.getBoundingClientRect();ctr={x:r.left+r.width/2,y:r.top+r.height/2};radius=r.width*.36;
   joy.classList.add('on');move(e)};
  const end=e=>{
   if(e.pointerId!==active)return;active=null;this.x=this.y=0;stick.style.transform='translate(0,0)';joy.style.setProperty('--mag',0);joy.classList.remove('on');if(this.opts.float)unplace()};
  for(const el of [zone,joy]){
   el.addEventListener('pointerdown',start);
   el.addEventListener('pointermove',e=>{if(e.pointerId===active)move(e)});
   el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end)}
  this.reset=()=>{active=null;this.x=this.y=0;this.sprint=false;this.holds={};stick.style.transform='translate(0,0)';joy.classList.remove('on');if(this.opts.float)unplace()};
  // action buttons (multi-touch safe: each button tracks its own pointer)
  for(const el of document.querySelectorAll('[data-action]')){
   const action=el.dataset.action;let pid=null;
   el.addEventListener('pointerdown',e=>{e.preventDefault();if(pid!==null)return;pid=e.pointerId;try{el.setPointerCapture(pid)}catch{}el.classList.add('active');vib(8);{const rp=document.createElement('i');rp.className='rip';el.appendChild(rp);setTimeout(()=>rp.remove(),520)}
    if(action==='sprint')this.sprint=true;else if(action==='pass'||action==='shoot'){this.holds[action]=performance.now()}else callback(action,0,this.sprint)});
   const release=e=>{if(pid!==e.pointerId)return;pid=null;el.classList.remove('active');
    if(action==='sprint')this.sprint=false;
    else if(this.holds[action]){const power=Math.min(1,(performance.now()-this.holds[action])/900);delete this.holds[action];if(e.type==='pointerup'){if(power>.58)vib(14);callback(action,power,this.sprint)}}};
   el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release)}
  // never open the long-press context menu / text selection during play
  document.addEventListener('contextmenu',e=>{if(!ui.hidden)e.preventDefault()});
  window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Shift'].includes(e.key))e.preventDefault();if(e.repeat)return;this.key[e.key.toLowerCase()]=true;
   const a={'z':'pass','x':'shoot','c':'through','v':'lob','q':'switch','e':'tackle','r':'slide','f':'skill'}[e.key.toLowerCase()];if(a)callback(a,.3,this.sprint||!!this.key.shift)});
  window.addEventListener('keyup',e=>{delete this.key[e.key.toLowerCase()]});
  window.addEventListener('blur',()=>{this.key={};this.reset()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.reset()});
 }
 // stick direction for aiming; stays valid ~0.3s after the thumb lifts so "release stick, tap pass" still aims
 aim(){const k=this.key,kx=(k.arrowright||k.d?1:0)-(k.arrowleft||k.a?1:0),ky=(k.arrowdown||k.s?1:0)-(k.arrowup||k.w?1:0);
  if(kx||ky){const l=Math.hypot(kx,ky);return{x:kx/l,y:ky/l,m:1}}
  const m=Math.hypot(this.x,this.y);if(m>.25)return{x:this.x/m,y:this.y/m,m};
  const a=this.lastAim;return performance.now()-a.t<300?a:{x:0,y:0,m:0}}
 get state(){const k=this.key,x=(k.arrowright||k.d?1:0)-(k.arrowleft||k.a?1:0),y=(k.arrowdown||k.s?1:0)-(k.arrowup||k.w?1:0);return{x:x||this.x,y:y||this.y,sprint:this.sprint||!!k.shift}}
 get power(){const v=Object.values(this.holds)[0];return v?Math.min(1,(performance.now()-v)/900):0}
}
