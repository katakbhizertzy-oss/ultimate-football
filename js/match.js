import {makeTeam,resetPositions,runPlayer,PITCH} from './player.js';import {newBall,kick} from './ball.js';import {updateBall} from './physics.js';import {updateAI} from './playerAI.js';import {nearest,passTarget,dist} from './teamAI.js';import {gkDesign} from './kit.js';
// kick kind -> sprite animation, and the seconds from button press to the frame where the boot meets the ball
const ANIM={clear:'clearance_kick',corner:'corner_kick',kickoff:'kick_off_tap',halfvolley:'half_volley',scissor:'scissor_kick',divehead:'diving_header',pass:'short_pass',through:'through_pass',long:'long_pass',cross:'crossing',shoot:'shoot',power:'power_shot',chip:'lob_shot',volley:'volley',bicycle:'bicycle_kick',header:'header',gkkick:'gk_goal_kick',gkthrow:'gk_throw',gkroll:'gk_roll_throw'};
const DELAY={short_pass:.136,through_pass:.16,long_pass:.168,crossing:.176,shoot:.176,power_shot:.229,lob_shot:.176,volley:.231,bicycle_kick:.495,header:.2,gk_goal_kick:.21,gk_throw:.3,gk_roll_throw:.33};
const PASSES=['pass','through','long','cross'],SHOTS=['shoot','power','chip','volley','bicycle','halfvolley','scissor'];
const FREE=['volley','bicycle','header','halfvolley','scissor','divehead'];
const rnd=a=>a[Math.random()*a.length|0];
// ball skills: animation, velocity burst along facing (fwd) and sideways (side), heading change, seconds the player is committed
const SKILLS=[{a:'step_over',fwd:80,lock:.4},{a:'roulette',fwd:70,lock:.5},{a:'rainbow_flick',fwd:120,lock:.55},{a:'elastico',fwd:60,side:70,lock:.45},{a:'flip_flap',fwd:60,side:-70,lock:.45},
 {a:'scissors',fwd:90,lock:.6},{a:'drag_back',fwd:-30,turn:Math.PI/2,lock:.45},{a:'cruyff_turn',fwd:-20,turn:Math.PI,lock:.5},{a:'heel_flick',fwd:-40,lock:.4},{a:'la_croqueta',fwd:50,side:60,lock:.4},
 {a:'body_feint',fwd:70,side:50,lock:.35},{a:'sombrero_flick',fwd:110,lock:.7},{a:'nutmeg_poke',fwd:140,lock:.35},{a:'turn',fwd:60,lock:.25},
 // v8 skills.  tag: f = forward stick, s = sideways, b = backwards, undefined = any
 {a:'skill_double_step_over',fwd:70,lock:.5,tag:'f'},{a:'skill_reverse_elastico',fwd:50,side:70,lock:.45,tag:'s'},{a:'skill_hocus_pocus',fwd:50,side:-60,lock:.5,tag:'s'},{a:'skill_v_turn',fwd:-25,turn:Math.PI/2,lock:.45,tag:'b'},
 {a:'skill_la_pausa',fwd:10,lock:.6,tag:'f'},{a:'skill_okocha_twirl',fwd:60,lock:.6},{a:'skill_heel_nudge',fwd:-30,lock:.4,tag:'b'},{a:'skill_chop_inside',fwd:40,side:60,turn:Math.PI/3,lock:.4,tag:'s'},
 {a:'skill_outside_hook',fwd:40,side:-60,turn:-Math.PI/3,lock:.45,tag:'s'},{a:'skill_ball_hop',fwd:90,lock:.55,tag:'f'},{a:'skill_toe_taps',fwd:20,lock:.7},{a:'skill_sole_drag_flick',fwd:-20,lock:.5,tag:'b'},
 {a:'skill_scoop_turn',fwd:-10,turn:Math.PI,lock:.5,tag:'b'},{a:'skill_pull_push',fwd:90,lock:.5,tag:'f'},{a:'skill_zigzag_burst',fwd:120,side:40,lock:.7,tag:'f'},{a:'skill_shoulder_feint',fwd:50,side:60,lock:.45,tag:'s'},
 {a:'skill_hip_swivel',fwd:80,lock:.6,tag:'f'},{a:'skill_snake_run',fwd:100,side:30,lock:.8,tag:'f'},{a:'skill_around_world',fwd:20,lock:.7},{a:'skill_stutter_step',fwd:60,lock:.5,tag:'f'},
 {a:'skill_fake_cross',fwd:40,lock:.5},{a:'skill_side_roll',fwd:30,side:80,lock:.5,tag:'s'},{a:'skill_back_heel_roll',fwd:-40,lock:.5,tag:'b'},{a:'skill_marseille_spin',fwd:20,turn:Math.PI,lock:.6},
 {a:'skill_cut_and_go',fwd:50,side:70,turn:Math.PI/3,lock:.5,tag:'s'},{a:'skill_ball_roll_stepover',fwd:80,lock:.5,tag:'f'},{a:'skill_dummy_leave',fwd:100,lock:.6,tag:'f'},{a:'skill_flick_catch',fwd:80,lock:.7,tag:'f'}];
const CELEB_SCORER_RUN=['celeb_airplane','celeb_airplane','celeb_slide_both','celeb_run_arms_up','celeb_run_arms_up'],CELEB_SCORER=['celebration','knee_slide','celeb_arms_wide','celeb_backflip','celeb_spin_jump','celeb_flex','celeb_dab','celeb_listen','celeb_point_sky','celeb_kiss_badge','celeb_scream','celeb_kneel','celeb_robot','celeb_siu','celeb_siu','celeb_cartwheel','celeb_front_flip','celeb_moonwalk','celeb_swim','celeb_rock_baby','celeb_sway_dance','celeb_pray','celeb_tear_shirt','celeb_heart_hands','celeb_zip_lips','celeb_binoculars','celeb_archer','celeb_cup_ears','celeb_t_pose','celeb_bow_fans','celeb_spin_arms'];
const CELEB_MATE=['celeb_clap','celeb_shuffle','celeb_chest_bump','celeb_fist_pump','celeb_hug','celebration','celeb_scream','celeb_group_jump','celeb_knee_pump','celeb_sway_dance','react_pat_back','react_fist_clench','celeb_cup_ears'];
const DISAPP=['disappointment','dis_hands_head','dis_hands_knees','dis_shake_head','dis_squat','dis_protest','dis_kick_ground','react_wave_off','react_stop_hands_out','react_near_miss'];
export class Match{constructor(home,away,db,opts){this.home=home;this.away=away;this.difficulty=opts.difficulty;this.duration=+opts.length;this.elapsed=0;this.half=false;this.over=false;this.paused=false;this.score=[0,0];this.sync=false;this.intro=+opts.intro||0;this.stats={shots:[0,0],passes:[0,0],poss:[0,0]};this.players=[...makeTeam(home,db,0,opts.formation,opts.homeColor||home.kits.home),...makeTeam(away,db,1,opts.formationAway||away.formation||'4-3-3',opts.awayColor||away.kits.away)];{const g=this.players.filter(p=>p.role==='GK');if(g[0].color===g[1].color)g[1].color='#4aa3ff|#4aa3ff|solid'}for(const p of this.players){const k=p.side===0?opts.homeKit:opts.awayKit;if(k)p.kit=p.role==='GK'?gkDesign(k,p.color):k}
this.timers=[];this.lastShot=null;this._owner=null;this.ball=newBall();resetPositions(this.players);this.selected=this.players.find(p=>p.side===0&&p.role==='FW');this.sel2=null;this.side2=1;this.net=null;this.in2={x:0,y:0,sprint:false};this.manualUntil2=0;this.banner='KICK OFF';this.bannerTime=1.5;this.deadTime=0;this.restart(0);this.kickoffKicker=this.ball.owner;if(this.intro>0)for(const p of this.players)if(p!==this.ball.owner&&p.role!=='GK')p.event=rnd(['warm_up','warm_up_stretch','jumping_jack','warm_high_knees','lunge','arm_circles','side_shuffle_warm','hamstring_stretch','idle_stretch_arms','idle_bounce'])}
restart(side){resetPositions(this.players);let kicker=this.players.filter(p=>p.side===side&&p.role!=='GK').sort((a,b)=>dist(a,{x:600,y:380})-dist(b,{x:600,y:380}))[0];kicker.x=side===0?592:608;kicker.y=380;kicker.dir=side===0?0:Math.PI;for(const p of this.players){p.pending=null;p.lock=0;p.slow=0;p.face=undefined;p.event='reset';p.shield=false;p.pressured=false;p.cv=null;if(p===kicker)continue;let dx=p.x-600,dy=p.y-380,d=Math.hypot(dx,dy),min=p.side===side?36:88;if(d<min){if(d<.01){dx=p.side===0?-1:1;dy=0;d=1}p.x=600+dx/d*min;p.y=380+dy/d*min}if(p.side!==side)p.cool=1.0}this.kickoffKicker=kicker;this.timers=[];Object.assign(this.ball,{x:600,y:380,z:0,vx:0,vy:0,vz:0,curve:0,owner:kicker,freeTime:0});if(side===0)this.selected=kicker;if(this.sel2){if(this.side2===1)this.sel2=side===1?kicker:nearest(this.players,{x:600,y:380},1);else if(this.sel2===this.selected||this.sel2.side!==0)this.sel2=this.players.find(q=>q.side===0&&q.role==='MF'&&q!==this.selected)||this.sel2}}
notify(text,t=1.5){this.banner=text;this.bannerTime=t}
// ---- kicks: the ball leaves the boot on the animation's contact frame (when sprite animation is active)
pickAnim(p,kind,tx,ty,power,lift,curve){
 const b=this.ball,goalX=p.side===0?PITCH.right:PITCH.left,dg=Math.abs(goalX-p.x),d=Math.hypot(tx-p.x,ty-p.y),hold=this.elapsed-(p.recvT||-9);
 const ang=Math.abs(Math.atan2(Math.sin(Math.atan2(ty-p.y,tx-p.x)-p.dir),Math.cos(Math.atan2(ty-p.y,tx-p.x)-p.dir)));
 if(p.role==='GK'){if(kind==='gkkick')return lift>60&&Math.random()<.4?rnd(['gk_drop_kick','gk_punt_volley']):'gk_goal_kick';if(kind==='gkroll'&&Math.random()<.5)return rnd(['gk_pass_foot','gk_pass_sidefoot']);if(kind==='gkthrow'&&Math.random()<.5)return 'gk_throw_overarm';return ANIM[kind]}
 if(this.kickoffKicker===p&&this.elapsed<2&&Math.abs(b.x-600)<30&&kind==='pass')return 'kick_off_tap';
 const nearCorner=(Math.abs(p.x-PITCH.left)<26||Math.abs(p.x-PITCH.right)<26)&&(Math.abs(p.y-PITCH.top)<26||Math.abs(p.y-PITCH.bottom)<26);
 if(nearCorner&&(kind==='cross'||kind==='long'||kind==='pass'))return 'corner_kick';
 const sp=Math.hypot(p.vx,p.vy),prs=!!p.pressured;
 if(kind==='pass'){
  if(ang>2.4&&d<140)return rnd(['backheel_pass','pass_flick_on']);
  if(hold<.7&&Math.random()<.65)return rnd(['one_touch_pass','pass_first_time_inside']);
  if(d<160&&Math.random()<.3)return rnd(['outside_pass','pass_trivela','pass_outside_chip','pass_no_look']);
  if(d<90&&Math.random()<.2)return 'pass_sole_roll';
  if(d>110&&Math.random()<.03)return 'rabona';
  if(d>330)return rnd(['pass_switch_long','driven_pass']);
  if(power>.5||d>210)return 'driven_pass';
  return Math.random()<.15?'pass_no_look':'short_pass'}
 if(kind==='through')return rnd(['through_pass','through_pass','pass_lofted_through','outside_pass']);
 if(kind==='cross')return rnd(['crossing','pass_whipped_cross','pass_driven_cross']);
 if(kind==='long'&&d<190)return rnd(['chip_pass','pass_outside_chip']);
 if(kind==='long'&&d>300&&Math.random()<.5)return 'pass_switch_long';
 if(kind==='clear')return prs?'clear_scramble':rnd(['clearance_kick','clear_hoof','clear_toe_hack']);
 if(kind==='chip'){if(dg<130&&Math.random()<.4)return 'shot_panenka';return rnd(['lob_shot','shot_chip_scoop'])}
 if(kind==='shoot'||kind==='power'){
  if(curve>.6&&dg>150)return rnd(['shot_trivela','finesse_shot']);
  if(curve<-.6&&dg>150)return rnd(['shot_curler_far','finesse_shot']);
  if(dg<85)return rnd(['toe_poke_shot','shot_stretch_poke','shot_snap_quick']);
  if(sp>120&&Math.random()<.45)return 'shot_run_through';
  if(prs&&Math.random()<.4)return 'shot_off_balance';
  if(hold<.5&&dg<230&&Math.random()<.5)return 'shot_snap_quick';
  if(dg>330&&kind==='power')return rnd(['shot_long_rocket','shot_dipping_long']);
  if(dg>260&&Math.random()<.4)return rnd(['knuckle_shot','shot_dipping_long']);
  if(kind==='power')return rnd(['shot_laces_drive','shot_laces_drive','power_shot']);
  if(dg<200&&power<.4)return rnd(['shot_placed_inside','side_foot_shot']);
  return rnd(['shoot','shot_laces_drive','side_foot_shot'])}
 if(kind==='volley'){if(b.z<14)return rnd(['half_volley','shot_half_volley_snap']);return Math.random()<.04?'shot_scorpion':rnd(['volley','shot_volley_laces','shot_volley_sidefoot','shot_jump_volley'])}
 if(kind==='header'){if(dg<200&&Math.abs(ty-PITCH.cy)<70)return rnd(['header_down','header_tap_in']);if(dg>700)return rnd(['clearance_header','header_clear_big']);return rnd(['header','header','header_power_jump','header_glance','header_back_flick','header_drop_cushion','header_flick'])}
 return ANIM[kind]||'short_pass'}
kickBall(p,kind,tx,ty,power,lift=0,acc=1,curve=0){
 if(SHOTS.includes(kind)){this.stats.shots[p.side]++;this.lastShot={p,t:this.elapsed}}else if(PASSES.includes(kind))this.stats.passes[p.side]++;
 if(!this.sync){kick(this.ball,p,tx,ty,power,lift,acc,curve);return}
 if(p.pending)return;if(SHOTS.includes(kind)){const q=this.players.filter(o=>o.side!==p.side&&o.role!=='GK'&&!o.pending&&o.lock<=0&&dist(o,p)<48)[0];if(q&&Math.random()<.35)q.event='react_flinch'}
 if((kind==='long'||kind==='cross')&&lift>100){const r=this.players.find(o=>o.side===p.side&&o!==p&&o.role!=='GK'&&dist(o,{x:tx,y:ty})<40&&Math.hypot(o.vx,o.vy)<30);if(r&&!r.pending)r.event='react_look_up_ball'}
 const name=this.pickAnim(p,kind,tx,ty,power,lift,curve),m=p.sm&&p.sm.m.meta(name),d=m&&m.contact?m.contact*m.duration:(DELAY[name]||.15),free=FREE.includes(kind);
 const aim=Math.atan2(ty-p.y,tx-p.x);p.dir=name==='backheel_pass'?aim+Math.PI:aim;p.face=undefined;p.event=name;p.slow=d+.25;p.cool=Math.max(p.cool,d+.35);
 p.pending={t:d,free,fn:()=>{kick(this.ball,p,tx,ty,power,lift,acc,curve);if(name==='bicycle_kick'||name==='scissor_kick')p.lock=1.1}};
 if(PASSES.includes(kind)){let best=null,bd=38;for(const q of this.players){if(q.side===p.side||q.role==='GK'||q.pending||q.lock>0)continue;let ax=tx-p.x,ay=ty-p.y,l=Math.hypot(ax,ay)||1,u=Math.max(0,Math.min(1,((q.x-p.x)*ax+(q.y-p.y)*ay)/(l*l))),d2=Math.hypot(q.x-(p.x+ax*u),q.y-(p.y+ay*u));if(d2<bd&&u>.15&&u<.95){bd=d2;best=q}}if(best)best.event=Math.random()<.5?'interception':'tackle_block'}}
reactMiss(sh){if(!this.sync||Math.random()<.45||sh.lock>0)return;sh.event=rnd(['react_near_miss','react_fist_clench','dis_hands_head','dis_hands_knees','dis_shake_head','dis_kick_ground','dis_squat']);sh.lock=1.4;this.after(1.4,()=>{if(sh.sm&&sh.sm.name.startsWith('dis_'))sh.event='reset'})}
doSkill(p,k){p.anim=.4;p.action='skill';p.event=k.a;const ux=Math.cos(p.dir),uy=Math.sin(p.dir);p.vx+=ux*k.fwd-uy*(k.side||0);p.vy+=uy*k.fwd+ux*(k.side||0);if(this.sync)p.lock=k.lock;
 if(k.turn)this.after(k.lock,()=>{p.dir+=k.turn;const sp=Math.max(70,Math.hypot(p.vx,p.vy));p.vx=Math.cos(p.dir)*sp;p.vy=Math.sin(p.dir)*sp})}
pickSkill(p,aim){let tag='';if(aim&&aim.m>.25){let r=Math.abs(Math.atan2(Math.sin(Math.atan2(aim.y,aim.x)-p.dir),Math.cos(Math.atan2(aim.y,aim.x)-p.dir)));tag=r<.8?'f':r>2.3?'b':'s'}
 const pool=SKILLS.filter(k=>(!tag||!k.tag||k.tag===tag)&&k.a!==p.lastSkill);const k=rnd(pool);p.lastSkill=k.a;return k}
aiSkill(p){if(p.pending||p.cool>.2)return;this.doSkill(p,this.pickSkill(p,null))}
keeperRelease(p,t){if(dist(p,t)<130)this.kickBall(p,'gkroll',t.x,t.y,200,0,.95);else if(dist(p,t)<230)this.kickBall(p,'gkthrow',t.x,t.y,235,35,.9);else this.kickBall(p,'gkkick',t.x,t.y,320,80,.9)}
slideHit(p){if(!p.sliding||p.slideDone||this.over)return;const b=this.ball,v=b.owner;if(v&&v.side!==p.side&&dist(p,v)<30){p.slideDone=true;this.after(.9,()=>{p.slideDone=false});if(Math.random()<.5+(p.data.defending||70)/220){v.cool=.7;b.owner=p;b.lastPlayer=p;b.vx=Math.cos(p.dir)*70;b.vy=Math.sin(p.dir)*70;b.freeTime=.15;b.owner=null;if(v.role!=='GK')this.floor(v)}}else if(!v&&b.z<8&&dist(p,b)<24){p.slideDone=true;this.after(.9,()=>{p.slideDone=false});b.vx=Math.cos(p.dir)*210;b.vy=Math.sin(p.dir)*210;b.freeTime=.2;b.lastPlayer=p;b.lastSide=p.side}}
aiTackle(p){const b=this.ball,v=b.owner;if(!v)return;if(Math.random()<.18&&v.role!=='GK'&&!v.pending)v.event='react_bounce_off';v.cool=.6;b.owner=p;b.lastPlayer=p;p.slow=.3;if(Math.random()<.5&&v.role!=='GK'){this.floor(v)}}
after(t,fn){this.timers.push({t,fn})}
floor(v){const r=Math.random();v.lock=1.5;if(r<.12){v.event='injured_lying';v.lock=2.6;this.after(2.4,()=>{if(v.sm&&v.sm.name==='injured_lying')v.event='reset'})}else if(r<.3){v.event='dis_lie_back';v.lock=1.8;this.after(1.7,()=>{if(v.sm&&v.sm.name==='dis_lie_back')v.event='reset'})}else v.event=Math.random()<.4?'fall_forward':'fall'}
aerial(p){const b=this.ball,goal=p.side===0?PITCH.right:PITCH.left,back=Math.cos(Math.atan2(b.y-p.y,b.x-p.x)-p.dir)<-.2;const side=Math.abs(Math.atan2(Math.sin(Math.atan2(b.y-p.y,b.x-p.x)-p.dir),Math.cos(Math.atan2(b.y-p.y,b.x-p.x)-p.dir)));this.kickBall(p,(b.z>22||back)?(Math.random()<.5?'bicycle':'scissor'):side>.7&&side<2.2&&b.z>12?'scissor':b.z<14?'halfvolley':'volley',goal,PITCH.cy+(Math.random()-.5)*80,400,25,.7)}
celebrate(side){const b=this.ball,s=b.lastPlayer&&b.lastPlayer.side===side&&b.lastPlayer.role!=='GK'?b.lastPlayer:nearest(this.players,{x:side===0?PITCH.right:PITCH.left,y:380},side);
 const dirY=s.y<PITCH.cy?-1:1,gx=side===0?1:-1;
 for(const p of this.players){p.pending=null;p.lock=0;p.vx=p.vy=0;p.face=undefined;p.cv=null;if(p.role==='GK'){p.event=p.side===side?'gk_celebrate':'gk_disappoint';continue}
  if(p.side!==side){p.event=rnd(DISAPP);continue}
  if(p===s){if(Math.random()<.55){const a=Math.atan2(dirY*70,gx*60);p.dir=a;p.cv={x:Math.cos(a)*88,y:Math.sin(a)*88,t:1.5};p.event=rnd(CELEB_SCORER_RUN);const end=rnd(['celeb_flex','celeb_fist_pump','celeb_kiss_badge','celeb_point_sky','celeb_dab']);this.after(1.55,()=>{p.cv=null;p.vx=p.vy=0;p.event=end})}else p.event=rnd(CELEB_SCORER);continue}
  const d=dist(p,s);if(d<150){const a=Math.atan2(s.y-p.y,s.x-p.x);p.dir=a;if(d>40){p.cv={x:Math.cos(a)*70,y:Math.sin(a)*70,t:(d-30)/70};p.event='celeb_airplane'; const e=rnd(['celeb_hug','celeb_chest_bump','celeb_fist_pump']);this.after((d-30)/70,()=>{p.cv=null;p.vx=p.vy=0;p.event=e})}else p.event=rnd(['celeb_hug','celeb_chest_bump'])}
  else p.event=rnd(CELEB_MATE)}}
finish(){if(this.score[0]===this.score[1]){for(const p of this.players){p.pending=null;p.lock=0;p.vx=p.vy=0;p.event=p.role==='GK'?'gk_clap':rnd(['applaud','shrug','idle_hands_hips','salute'])}return}const w=this.score[0]>this.score[1]?0:1;for(const p of this.players){p.pending=null;p.lock=0;p.vx=p.vy=0;p.face=undefined;if(p.role==='GK'){p.event=p.side===w?'gk_celebrate':'gk_disappoint';continue}p.event=p.side===w?rnd(['celebration','celeb_clap','celeb_shuffle','wave_fans','applaud','celeb_fist_pump','celeb_flex']):rnd(DISAPP.concat(['applaud','shrug']))}}
update(dt,input){if(this.paused||this.over)return;dt=Math.min(dt,.05);
 for(let i=this.timers.length-1;i>=0;i--){const t=this.timers[i];t.t-=dt;if(t.t<=0){this.timers.splice(i,1);t.fn()}}
 for(const p of this.players)if(p.cv){p.cv.t-=dt;p.x=Math.max(PITCH.left+3,Math.min(PITCH.right-3,p.x+p.cv.x*dt));p.y=Math.max(PITCH.top+3,Math.min(PITCH.bottom-3,p.y+p.cv.y*dt));p.vx=p.cv.x;p.vy=p.cv.y;if(p.cv.t<=0){p.cv=null;p.vx=p.vy=0}}

 if(this.intro>0){this.intro-=dt;if(this.intro<=0)for(const p of this.players)p.event='reset';return}
 if(this.deadTime>0){this.deadTime-=dt;this.bannerTime-=dt;if(this.deadTime<=0&&this.restartSide!==undefined){this.restart(this.restartSide);this.restartSide=undefined;this.banner=''}return;}
 if(this.bannerTime>0){this.bannerTime-=dt;if(this.bannerTime<=0)this.banner=''}this.elapsed+=dt;
 if(!this.half&&this.elapsed>=this.duration/2){this.half=true;this.notify('BABAK KEDUA',2);this.deadTime=1.2;this.restartSide=1}
 if(this.elapsed>=this.duration){this.elapsed=this.duration;this.over=true;this.notify('FULL TIME',3);this.finish();return}
 const b=this.ball;
 for(const p of this.players)if(p.pending){const q=p.pending;q.t-=dt;if(q.t<=0){p.pending=null;if(b.owner===p||(q.free&&Math.hypot(b.x-p.x,b.y-p.y)<48))q.fn()}}
 this.autoSwitchStep(dt);
 for(const p of this.players){if(p===this.selected)runPlayer(p,input.x,input.y,input.sprint,dt);else if(this.net&&p===this.sel2)runPlayer(p,this.in2.x,this.in2.y,this.in2.sprint,dt);else updateAI(p,this,dt)}
 updateBall(b,this.players,dt);
 if(b.owner!==this._owner){if(b.owner)b.owner.recvT=this.elapsed;this._owner=b.owner;
  if(b.owner&&b.owner.role==='GK'&&this.lastShot&&this.elapsed-this.lastShot.t<1.2&&this.lastShot.p.side!==b.owner.side){const sh=this.lastShot.p;this.lastShot=null;this.reactMiss(sh)}}
 const sp=Math.hypot(b.vx,b.vy),own=b.owner;
 if(own)this.stats.poss[own.side]+=dt;
 else{
  if(b.z>17&&b.z<48&&b.freeTime<=0){for(const p of this.players){if(p.role==='GK'||p.pending||p.cool>0||p.lock>0)continue;if(Math.hypot(b.x-p.x,b.y-p.y)<20){const t=passTarget(p,this.players),goal=p.side===0?PITCH.right:PITCH.left;this.kickBall(p,'header',t?t.x:goal,t?t.y:PITCH.cy,250,28,.8);break}}}
  else if(b.z>14&&sp>260&&b.z<40){for(const p of this.players){if(p.role==='GK'||p.pending||p.lock>0||p.event)continue;if(Math.hypot(b.x-p.x,b.y-p.y)<26&&Math.random()<dt*3){p.event='react_duck_ball';break}}}
  if(sp>320&&b.z<22){for(const p of this.players){if(p.side===b.lastSide||p.role==='GK'||p.pending||p.lock>0||p.cool>0)continue;if(Math.hypot(b.x-p.x,b.y-p.y)<18){p.event='block_shot';p.cool=.5;b.vx*=-.35;b.vy=b.vy*.3+(Math.random()-.5)*120;b.lastSide=p.side;b.lastPlayer=p;b.curve=0;break}}}}
 {const sl=this.selected;sl.press=false;sl.returning=false;if(!sl.pending)sl.face=undefined}{const s2=this.sel2;if(s2){s2.press=false;s2.returning=false;if(!s2.pending)s2.face=undefined}}   // v5 fix: the controlled player must face where he runs (face used to stay stale)
 if(own){own.pressured=false;own.shield=false;for(const q of this.players){if(q.side===own.side)continue;const d=dist(q,own);if(d<58)own.pressured=true;if(d<22&&this.sync&&!own.event&&!own.pending&&own.lock<=0&&own.cool<=0&&own!==this.selected&&Math.random()<dt*.7)own.event='brace_contact';if(d<38&&Math.abs(Math.atan2(Math.sin(Math.atan2(q.y-own.y,q.x-own.x)-own.dir),Math.cos(Math.atan2(q.y-own.y,q.x-own.x)-own.dir)))>1.6)own.shield=true}}
 if(this.sync)for(const p of this.players){if(p.role==='GK'||p.lock>0||p.pending||p.cool>0)continue;const s=Math.hypot(p.vx,p.vy);
  if(p.stamina<22&&s>100&&Math.random()<dt*.05){p.event='cramp';p.lock=1.5;p.cool=1}else if(s>140&&Math.random()<dt*.003){p.event=rnd(['slip','trip_stumble','stumble_recover','react_trip_catch']);p.lock=.9;p.cool=.8}}
 for(const p of this.players){if(p===this.selected||p===this.sel2||p.role==='GK'||p.lock>0)continue;const s=Math.hypot(p.vx,p.vy);
  p.press=!!own&&own.side!==p.side&&dist(p,own)<70;if(p.press)p.face=Math.atan2(own.y-p.y,own.x-p.x);else if(s<8)p.face=Math.atan2(b.y-p.y,b.x-p.x);else p.face=undefined;
  p.returning=own!==p&&Math.hypot(p.x-p.baseX,p.y-p.baseY)>50&&dist(p,b)>260}
 this.checkBounds()}
// ---- online: a second human (remote player) controls this.sel2 (versus: side 1, co-op: side 0)
enableSecond(mode){this.side2=mode==='coop'?0:1;const s=this.selected;
 this.sel2=this.side2===1?(this.players.find(p=>p.side===1&&p.role==='FW')||this.players.find(p=>p.side===1)):(this.players.find(p=>p.side===0&&p.role==='MF'&&p!==s)||this.players.find(p=>p.side===0&&p.role!=='GK'&&p!==s));
 this.net=true;this.in2={x:0,y:0,sprint:false}}
disableSecond(){this.net=null;this.sel2=null}
actionFor(h,a,power,aim){if(h!==2||!this.sel2||!this.net){this.action(a,power,aim);return}
 const s1=this.selected,s2=this.sel2,m1=this.manualUntil;this.selected=s2;this.sel2=s1;this.manualUntil=this.manualUntil2||0;
 try{this.action(a,power,aim)}finally{this.manualUntil2=this.manualUntil;this.manualUntil=m1;const ns=this.selected;this.selected=s1;this.sel2=ns}}
autoSwitchStep(dt){if(this.autoSwitch===false)return;this._asw(dt,1);if(this.sel2&&this.net)this._asw(dt,2)}
_asw(dt,h){const b=this.ball,o=b.owner,k=h===1?'selected':'sel2',oth=h===1?this.sel2:this.selected,sel=this[k],sd=sel.side;
 if(o&&o.side===sd&&o!==sel&&o!==oth&&!sel.pending){this[k]=o;return}
 if(o&&o.side===sd)return;const mu=h===1?this.manualUntil:this.manualUntil2;if(this.elapsed<(mu||0)||sel.lock>0||sel.pending)return;
 const ak='autoT'+h;this[ak]=(this[ak]||0)-dt;if(this[ak]>0)return;this[ak]=.25;
 const n=this.players.filter(p=>p.side===sd&&p!==sel&&p!==oth&&p.role!=='GK').sort((x,y)=>dist(x,b)-dist(y,b))[0];if(n&&dist(n,b)<dist(sel,b)-26)this[k]=n}
checkBounds(){let b=this.ball;if(b.owner)return;let goal=b.y>PITCH.cy-63&&b.y<PITCH.cy+63&&b.z<33;if((b.x<PITCH.left||b.x>PITCH.right)&&goal){let scorer=b.x>PITCH.right?0:1;this.score[scorer]++;this.notify('GOOOL!',2.2);b.vx=b.vy=0;this.deadTime=2.2;this.restartSide=1-scorer;this.celebrate(scorer);return}if(b.y<PITCH.top||b.y>PITCH.bottom){let side=1-b.lastSide,p=nearest(this.players,b,side);p.x=Math.max(PITCH.left+10,Math.min(PITCH.right-10,b.x));p.y=b.y<PITCH.top?PITCH.top+8:PITCH.bottom-8;b.owner=p;b.z=0;p.dir=b.y<PITCH.top?Math.PI/2:-Math.PI/2;p.vx=p.vy=0;p.lock=1;p.event=Math.random()<.25?'throw_in_long':'throw_in';this.notify('THROW IN',1);return}if((b.x<PITCH.left||b.x>PITCH.right)&&this.lastShot&&this.elapsed-this.lastShot.t<2&&this.lastShot.p.side===b.lastSide){const sh=this.lastShot.p;this.lastShot=null;this.reactMiss(sh)}
if(b.x<PITCH.left||b.x>PITCH.right){let defending=b.x<PITCH.left?0:1;let corner=b.lastSide===defending,side=corner?1-defending:defending,p=corner?nearest(this.players,b,side):this.players.find(q=>q.side===side&&q.role==='GK');p.x=corner?(b.x<PITCH.left?PITCH.left+8:PITCH.right-8):(b.x<PITCH.left?PITCH.left+50:PITCH.right-50);p.y=corner?(b.y<PITCH.cy?PITCH.top+8:PITCH.bottom-8):PITCH.cy;b.owner=p;b.z=0;this.notify(corner?'CORNER':'GOAL KICK',1)}}
action(a,power=0,aim=null){let p=this.selected,b=this.ball;if(a==='switch'){this.manualUntil=this.elapsed+1.4;const o=b.owner;if(o&&o.side===p.side&&o!==p&&o!==this.sel2){this.selected=o;return}
  if(aim&&aim.m>.25){const ang=Math.atan2(aim.y,aim.x),c=this.players.filter(q=>q.side===p.side&&q!==p&&q!==this.sel2&&q.role!=='GK'&&dist(q,b)<260).sort((u,v)=>(dist(u,p)*.5-Math.cos(Math.atan2(u.y-p.y,u.x-p.x)-ang)*120)-(dist(v,p)*.5-Math.cos(Math.atan2(v.y-p.y,v.x-p.x)-ang)*120))[0];if(c){this.selected=c;return}}
  this.selected=this.players.filter(q=>q.side===p.side&&q!==p&&q!==this.sel2&&q.role!=='GK').sort((u,v)=>dist(u,b)-dist(v,b))[0]||nearest(this.players,b,p.side,p);return}
 if(a==='tackle'||a==='slide'){if(p.pending||p.lock>0)return;if(a==='tackle'&&!b.owner&&b.z>5&&dist(p,b)<34){this.aerial(p);return}
  let sp=Math.hypot(p.vx,p.vy),slide=a==='slide'||sp>105;p.anim=.4;p.action='tackle';p.cool=slide?.9:.6;let dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy)||1;
  if(slide){ // real slide: aim at the ball when it is close in front, otherwise along the run direction; glide with friction for ~0.8s
   let ang=p.dir;if(d<110&&Math.cos(Math.atan2(dy,dx)-p.dir)>.2)ang=Math.atan2(dy,dx);p.dir=ang;
   const v0=Math.max(sp,175);p.event=Math.abs((p.side===0?PITCH.left:PITCH.right)-p.x)<170?'slide_block':'sliding_tackle';p.lock=.82;p.sliding=true;p.slideT=0;p.vx=Math.cos(ang)*v0;p.vy=Math.sin(ang)*v0;{const v=b.owner;if(v&&v.side!==p.side&&v.role!=='GK'&&!v.pending&&v.lock<=0&&dist(p,v)<70&&Math.random()<.5)v.event='jump_hurdle'}
   this.after(.82,()=>{p.sliding=false});
   for(const tm of [.14,.26,.38,.5])this.after(tm,()=>this.slideHit(p))
  }else{p.event=rnd(['standing_tackle','standing_tackle','tackle_block','tackle_poke','tackle_hook']);p.slow=.3;p.vx+=dx/d*55;p.vy+=dy/d*55;
   if(b.owner&&b.owner.side!==p.side&&dist(p,b.owner)<32){let chance=.45+(p.data.defending||70)/250;if(Math.random()<chance){const v=b.owner;v.cool=.7;b.owner=p;b.lastPlayer=p;if(v.role!=='GK'&&Math.random()<.6)this.floor(v)}}}
  return}
 if(a==='skill'){this.doSkill(p,this.pickSkill(p,aim));return}
 if(b.owner!==p||p.pending)return;let t;
 if(a==='shoot'||a==='chip'){let goal=p.side===0?PITCH.right:PITCH.left;let aimY=(aim&&aim.m>.25)?Math.max(-58,Math.min(58,aim.y*(aim.x*(p.side===0?1:-1)>-.2?75:40))):Math.max(-55,Math.min(55,Math.sin(p.dir)*65));let curve=(Math.random()-.5)*1.5*(power+.3);
  if(a==='chip')this.kickBall(p,'chip',goal,PITCH.cy+aimY,300,170,.8,curve);else this.kickBall(p,power>.66?'power':'shoot',goal,PITCH.cy+aimY,350+power*180,15+power*50,.62+(p.data.shooting||70)/250,curve)}
 else if(a==='pass'||a==='through'||a==='lob'){t=passTarget(p,this.players,a==='through',aim);if(t){let lead=a==='through'?50:0;let x=t.x+(p.side===0?lead:-lead);let y=t.y+(a==='through'?t.vy*.25:0);let kind=a==='lob'?(Math.abs(p.y-PITCH.cy)>190?'cross':'long'):a;this.kickBall(p,kind,x,y,(a==='lob'?290:260)+power*80,a==='lob'?180:0,.68+(p.data.passing||70)/260,a==='lob'?(Math.random()-.5)*1.4:0)}}}
}
