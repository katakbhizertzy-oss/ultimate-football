import {badge,jersey,kitColor,kitDesign,setSponsorData} from './teamVisuals.js';
import {loadDatabase,importClub} from './database.js';import {Renderer} from './renderer.js';import {Controls} from './controls.js';import {Match} from './match.js?v=2';import {$,fillFormations,updateHud,statRow} from './ui.js';
import {AnimationManager,AnimationStateMachine} from './animation/index.js';
import {ON} from './online.js?v=2';
let db,game=null,mgr=null,renderer=(()=>{try{return new Renderer($('game'),'Medium')}catch(e){document.body.innerHTML='<p style="color:#fff;padding:20px;font:16px sans-serif">WebGL tidak tersedia: '+e.message+'</p>';throw e}})(),fpsCap=60,last=performance.now(),lastRender=0;
const controls=new Controls((action,power,sprint)=>{if(game&&!game.paused&&!game.over){let own=game.ball.owner===game.selected;
 if(action==='pass')action=own?(sprint?'lob':power>.58?'through':'pass'):'tackle';
 else if(action==='shoot'&&!own)action='slide';
 else if(action==='shoot'&&own&&sprint&&power<.25)action='chip'; // quick tap + sprint = chip shot
 else if(action==='switch'&&sprint&&own)action='skill';
 ON.act(game,action,power,controls.aim())}});
// ---------- main loop: logic, animation and rendering are separate steps
function loop(now){requestAnimationFrame(loop);if(now-lastRender<1000/fpsCap-1)return;lastRender=now;let dt=Math.min(.05,(now-last)/1000);last=now;
 if(game){ON.frame(game,dt,controls.state);if(!game.paused)for(const p of game.players)if(p.sm)p.sm.update(dt,game);updateHud(game,controls);
  if(game.over&&!game.shown){game.shown=true;showEnd()}}
 renderer.draw(game,dt)}
requestAnimationFrame(loop);
function showEnd(){$('result').textContent=`${game.score[0]} : ${game.score[1]}`;$('resultTeams').textContent=`${game.home.name}  vs  ${game.away.name}`;$('endHome').innerHTML=badge(game.home);$('endAway').innerHTML=badge(game.away);
 const s=game.stats,t=(s.poss[0]+s.poss[1])||1,p0=Math.round(s.poss[0]/t*100);$('endStats').innerHTML=statRow('TEMBAKAN',s.shots[0],s.shots[1])+statRow('UMPAN',s.passes[0],s.passes[1])+statRow('PENGUASAAN BOLA %',p0,100-p0);setTimeout(()=>{$('endScreen').hidden=false},1800)}
// ---------- fullscreen (needs a user gesture, so the splash button triggers it)
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
function enterFS(){ // never blocks: some mobile browsers leave these promises pending forever
 try{const el=document.documentElement,f=el.requestFullscreen||el.webkitRequestFullscreen;if(!fsEl()&&f){const r=f.call(el,{navigationUI:'hide'});if(r&&r.catch)r.catch(()=>{})}
  try{const l=screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape');if(l&&l.catch)l.catch(()=>{})}catch{}
  return !!f}catch(e){return false}}
function toggleFS(){if(fsEl()){try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch{}}else if(!enterFS())alert('Layar penuh tidak didukung browser ini. Di iPhone: Bagikan > Tambah ke Layar Utama.')}
for(const id of ['fullscreen','hubFs','pauseFs','setFs'])$(id).onclick=toggleFS;
// ---------- screens
const show=id=>{for(const s of ['splash','hub','menu','loading'])$(s).hidden=s!==id};
$('splashStart').onclick=()=>{let ok=false;try{ok=enterFS()}catch{}show('hub');setTimeout(()=>{if(!ok&&!fsEl())$('fsNote').textContent=/iPhone|iPad/.test(navigator.userAgent)?'iOS tidak mendukung layar penuh di browser. Gunakan Bagikan > Tambah ke Layar Utama.':'Browser menolak layar penuh. Anda tetap bisa bermain.'},600)};
$('tabSettings').onclick=()=>{$('settingsScreen').hidden=false};
$('quickMatch').onclick=()=>show('menu');$('menuBack').onclick=()=>{if(ON.guestVs())ON.leave();show('hub')};$('formation').onchange=()=>setup();
const ctl={joy:'float',auto:'1',bs:'1.15',js:'1.1',vib:'1'};
try{const s=JSON.parse(localStorage.getItem('uf3d.settings')||'{}');if([30,45,60].includes(+s.fps))fpsCap=+s.fps;if(['Low','Medium','High','Ultra'].includes(s.quality))$('quality').value=s.quality;for(const k of Object.keys(ctl))if(s[k]!=null)ctl[k]=String(s[k])}catch{}
function applyCtl(){controls.applyOpts({float:ctl.joy==='float',vibrate:ctl.vib==='1'});document.documentElement.style.setProperty('--bs',ctl.bs);document.documentElement.style.setProperty('--js',ctl.js);if(game)game.autoSwitch=ctl.auto==='1'}
$('joySetting').value=ctl.joy;$('autoSetting').value=ctl.auto;$('btnSetting').value=ctl.bs;$('jsSetting').value=ctl.js;const sizeLbl=()=>{$('btnVal').textContent=Math.round($('btnSetting').value*100)+'%';$('jsVal').textContent=Math.round($('jsSetting').value*100)+'%'};sizeLbl();for(const id of ['btnSetting','jsSetting'])$(id).oninput=()=>{ctl.bs=$('btnSetting').value;ctl.js=$('jsSetting').value;applyCtl();sizeLbl()};$('sizeReset').onclick=()=>{$('btnSetting').value='1.15';$('jsSetting').value='1.1';ctl.bs='1.15';ctl.js='1.1';applyCtl();sizeLbl()};$('vibSetting').value=ctl.vib;applyCtl();
$('fpsSetting').value=String(fpsCap);$('graphicsSetting').value=$('quality').value;
$('cameraSetting').value=localStorage.getItem('uf3d.camera')||'broadcast';$('shaderSetting').value=localStorage.getItem('uf3d.shader')||'1';renderer.eng.shaderStyle=+$('shaderSetting').value;
const save=()=>{try{localStorage.setItem('uf3d.settings',JSON.stringify({fps:fpsCap,quality:$('quality').value,camera:$('cameraSetting').value,shader:$('shaderSetting').value,...ctl}))}catch{}};
$('closeSettings').onclick=()=>{ctl.joy=$('joySetting').value;ctl.auto=$('autoSetting').value;ctl.bs=$('btnSetting').value;ctl.js=$('jsSetting').value;ctl.vib=$('vibSetting').value;applyCtl();fpsCap=+$('fpsSetting').value;$('quality').value=$('graphicsSetting').value;renderer.setQuality($('quality').value);renderer.camera.mode=$('cameraSetting').value;renderer.eng.shaderStyle=+$('shaderSetting').value;localStorage.setItem('uf3d.camera',$('cameraSetting').value);localStorage.setItem('uf3d.shader',$('shaderSetting').value);save();$('settingsScreen').hidden=true};
$('quality').addEventListener('change',()=>{$('graphicsSetting').value=$('quality').value;save()});
// ---------- match setup: league -> club picker, kits, OVR
import {leagueBadge,kitSpec} from './teamVisuals.js';
const S={home:null,away:null,hk:'home',ak:'away',pickSide:'home',league:null};
const meta=l=>(db.leagueMeta&&db.leagueMeta[l])||{code:'TK',c1:'#2a3dff',c2:'#0b1450',motif:0,order:99};
const leagueList=()=>[...new Set(db.clubs.map(c=>c.league||'TIM KUSTOM'))].sort((x,y)=>meta(x).order-meta(y).order);
const spec1=s=>s.split('|')[0];
function colorDistance(a,b){let h=x=>{let m=x.match(/^#([\da-f]{6})$/i);if(!m)return [0,0,0];return [0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16))};let x=h(a),y=h(b);return Math.hypot(...x.map((v,i)=>v-y[i]))}
function kitButtons(el,club,cur,side){el.replaceChildren();const lock=(side==='home'&&ON.guestVs())||(side==='away'&&ON.hostLock());for(const w of ['home','away','third']){const b=document.createElement('button');b.className='kitbtn'+(w===cur?' on':'');b.disabled=lock;b.innerHTML=jersey(club,w);b.setAttribute('aria-label','Jersey '+w);b.onclick=e=>{e.stopPropagation();S[side==='home'?'hk':'ak']=w;setup()};el.append(b)}}
function setup(){const h=S.home,a=S.away;if(!h||!a)return null;
 const hc=kitSpec(h,S.hk),ac=kitSpec(a,S.ak);
 for(const [k,c,sid] of [['Home',h,'home'],['Away',a,'away']]){$('preview'+k).textContent=c.name;$('crest'+k).innerHTML=badge(c);$('hud'+k).innerHTML=badge(c);$('rating'+k).textContent=c.rating||70;$('ovrBar'+k).style.width=Math.max(8,Math.min(100,((c.rating||70)-55)/37*100))+'%';$('lg'+k).innerHTML=leagueBadge(c.league||'TIM KUSTOM',meta(c.league||'TIM KUSTOM'))}
 kitButtons($('kitsHome'),h,S.hk,'home');kitButtons($('kitsAway'),a,S.ak,'away');
 const clash=colorDistance(spec1(hc),spec1(ac))<105;$('kit-warning').textContent=clash?'Warna jersey terlalu mirip':'';const gv=ON.guestVs(),hl=ON.hostLock(); // online versus: tamu memilih tim sisi kanan sendiri, host sisi kiri
 $('pickHome').disabled=gv;$('pickAway').disabled=hl;$('pickHome').dataset.lock=gv?'DIPILIH HOST':'';$('pickAway').dataset.lock=hl?'DIPILIH TEMAN':'';$('difficulty').disabled=gv;$('length').disabled=gv;
 $('start').querySelector('b').textContent=gv?'MENUNGGU HOST':'MULAI';$('start').disabled=clash||gv;
 if(ON.hosting())ON.hostPick({hId:h.id,hk:S.hk});if(gv)ON.sendPick({id:a.id,kit:S.ak,f:$('formation').value});
 return{h,a,hc,ac,clash}}
function ovrClass(r){return r>=85?'t1':r>=78?'t2':r>=70?'t3':'t4'}
function openPicker(side){if((side==='home'&&ON.guestVs())||(side==='away'&&ON.hostLock()))return;S.pickSide=side;S.league=(side==='home'?S.home:S.away).league||leagueList()[0];renderPicker();$('picker').hidden=false}
function renderPicker(){const rail=$('leagueRail');rail.replaceChildren();for(const l of leagueList()){const b=document.createElement('button');b.className='lg'+(l===S.league?' on':'');b.innerHTML=leagueBadge(l,meta(l))+`<span>${meta(l).code}</span>`;b.setAttribute('aria-label',l);b.onclick=()=>{S.league=l;renderPicker()};rail.append(b)}
 $('pickLeagueIcon').innerHTML=leagueBadge(S.league,meta(S.league));$('pickLeagueName').textContent=S.league.split(' - ').pop();
 const grid=$('clubGrid');grid.replaceChildren();const other=S.pickSide==='home'?S.away:S.home,cur=S.pickSide==='home'?S.home:S.away;
 for(const c of db.clubs.filter(c=>(c.league||'TIM KUSTOM')===S.league).sort((a,b)=>(b.rating||0)-(a.rating||0))){const b=document.createElement('button');b.className='club'+(c===cur?' on':'')+(c===other?' dim':'');b.innerHTML=`<div class="cb">${badge(c)}</div><span>${(c.short||c.name).slice(0,12)}</span><i class="ovrchip ${ovrClass(c.rating||70)}">${c.rating||70}</i>`;b.title=c.name;b.onclick=()=>{if(c===other)return;S[S.pickSide]=c;$('picker').hidden=true;setup()};grid.append(b)}}
$('pickHome').onclick=()=>openPicker('home');$('pickAway').onclick=()=>openPicker('away');$('pickClose').onclick=()=>{$('picker').hidden=true};
function buildHubLeagues(){const el=$('hubLeagues');el.replaceChildren();for(const l of leagueList()){const b=document.createElement('button');b.className='lgchip';b.innerHTML=leagueBadge(l,meta(l))+`<span>${meta(l).code}</span>`;b.setAttribute('aria-label',l);b.onclick=()=>{show('menu');S.league=l;openPicker('home');S.league=l;renderPicker()};el.append(b)}}
let gForm=null; // formasi pilihan tamu (online versus)
const hostCfg=()=>{const t=setup();if(!t||t.clash)return null;return{h:t.h,a:t.a,hkS:S.hk,akS:S.ak,formation:$('formation').value,formationAway:ON.hostLock()?gForm||undefined:undefined,difficulty:$('difficulty').value,length:$('length').value,quality:$('quality').value}};
async function launch(o){const q=o.quality;show('loading');$('loadbar').style.width='0%';
 try{mgr=new AnimationManager(q);await mgr.init();
  const hk=kitDesign(o.h,o.hkS),ak=kitDesign(o.a,o.akS);
  const g=new Match(o.h,o.a,db,{formation:o.formation,formationAway:o.formationAway,difficulty:o.difficulty,length:o.length,homeColor:hk.tint,awayColor:ak.tint,homeKit:hk,awayKit:ak,intro:1.8});
  const cols=[...new Set(g.players.filter(p=>p.role!=='GK').map(p=>p.color))],gks=[...new Set(g.players.filter(p=>p.role==='GK').map(p=>p.color))];
  await mgr.preload(cols,gks,f=>{$('loadbar').style.width=Math.round(f*100)+'%'});
  renderer.setQuality(q);await renderer.setMatch(g,mgr,f=>{$('loadbar').style.width=Math.round(f*100)+'%';$('loadtxt').textContent='Melukis wajah & jersey pemain…'});game=g;g.autoSwitch=ctl.auto==='1';controls.reset();game.sync=true;for(const p of game.players)p.sm=new AnimationStateMachine(mgr,p);
  if(o.online)ON.attach(game,o.online.role,o.online.mode)}
 catch(e){show('menu');$('kit-warning').textContent='Animasi gagal dimuat: '+e.message;return false}
 for(const id of ['splash','hub','menu','loading'])$(id).hidden=true;$('matchUI').hidden=false;$('endScreen').hidden=true;return true}
$('start').onclick=()=>{if(ON.guestVs())return;if(ON.hosting()){ON.hostStart();return}const o=hostCfg();if(!o)return;launch(o)};
$('pause').onclick=()=>{if(!game||game.over)return;if(!ON.active())game.paused=true;$('pauseScreen').hidden=false};$('resume').onclick=()=>{game.paused=false;$('pauseScreen').hidden=true};
function quit(){ON.leave();game=null;mgr=null;renderer.anim=null;$('matchUI').hidden=true;$('pauseScreen').hidden=true;$('endScreen').hidden=true;show('hub')}$('quit').onclick=quit;$('again').onclick=quit;
$('import').onclick=()=>$('file').click();$('file').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;importClub(await f.text(),db);renderPicker();buildHubLeagues()}catch(err){$('kit-warning').textContent='Import gagal: '+err.message}e.target.value=''};
loadDatabase().then(x=>{db=x;setSponsorData(db.sponsors);fillFormations(db);const by=n=>db.clubs.find(c=>c.name.includes(n));S.home=by('Real Madrid')||db.clubs[0];S.away=by('Manchester City')||db.clubs[1];buildHubLeagues();setup()}).catch(e=>{$('start').disabled=true;$('kit-warning').textContent='Database tidak bisa dimuat. Buka lewat server HTTP lokal. '+e.message});

const okKit=k=>['home','away','third'].includes(k)?k:null;
function setHostPick(p){const c=db&&db.clubs.find(x=>x.id===p.hId);if(!c)return;S.home=c;S.hk=okKit(p.hk)||'home';if(S.away===c)S.away=db.clubs.find(x=>x!==c&&(x.league||'')===(c.league||''))||db.clubs.find(x=>x!==c);setup()}
function applyGuest(p){if(!db)return;if(!p){gForm=null;setup();return}const c=db.clubs.find(x=>x.id===p.id);if(!c||c===S.home)return;S.away=c;S.ak=okKit(p.kit)||'away';gForm=db.formations.includes(p.f)?p.f:null;setup()}
ON.init({db:()=>db,launch,show,hostCfg,quit,setHostPick,applyGuest,refresh:()=>{if(db)setup()}});
window.UF3D={get renderer(){return renderer},get game(){return game}};
