import {PITCH} from './player.js';
const TAU=Math.PI*2,pk=a=>a[Math.random()*a.length|0];
export function updateBall(ball,players,dt){
 if(ball.owner){let p=ball.owner,dx=Math.cos(p.dir),dy=Math.sin(p.dir),d=(p.bd||12)+(p.touch||0)*(p.ba==null?7:p.ba),l=p.bl||0; // touch: ball is pushed out on the foot-contact frames of the dribble animation
  ball.x=p.x+dx*d-dy*l;ball.y=p.y+dy*d+dx*l;ball.z=0;ball.vx=p.vx;ball.vy=p.vy;ball.lastSide=p.side;ball.lastPlayer=p;ball.curve=0;let s=Math.hypot(p.vx,p.vy);ball.roll+=s*dt/31.4;if(s>3)ball.heading=Math.atan2(p.vy,p.vx);return}
 ball.freeTime=Math.max(0,ball.freeTime-dt);
 if(ball.curve&&Math.hypot(ball.vx,ball.vy)>40){let a=ball.curve*dt,c=Math.cos(a),s=Math.sin(a),vx=ball.vx;ball.vx=vx*c-ball.vy*s;ball.vy=vx*s+ball.vy*c;ball.curve*=Math.pow(.4,dt)}
 ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;ball.z+=ball.vz*dt;ball.vz-=430*dt;
 if(ball.z<0){ball.z=0;if(ball.vz<-50)ball.vz=-ball.vz*.34;else ball.vz=0}
 let drag=ball.z>3?.985:Math.pow(.19,dt);ball.vx*=drag;ball.vy*=drag;let sp=Math.hypot(ball.vx,ball.vy);ball.spin+=sp*dt*.035;ball.roll+=sp*dt/31.4;if(sp>3)ball.heading=Math.atan2(ball.vy,ball.vx);
 if(ball.freeTime<=0){let best=null,dist=19;for(const p of players){let reach=p.role==='GK'&&p.lock>0?46:15;if(ball.z>=reach)continue;let d=Math.hypot(ball.x-p.x,ball.y-p.y);if(d<dist&&p.cool<=0){best=p;dist=d}}
  if(best){
   if(best.role==='GK'&&sp>380&&Math.random()<.3){ball.vx*=-.45;ball.vy+=(Math.random()-.5)*190;ball.lastSide=best.side;ball.lastPlayer=best;ball.freeTime=.25;best.cool=.4;if(!best.event)best.event='gk_punch'}
   else{
    if(best.role==='GK'){if(sp>140&&!best.event)best.event='gk_catch'}
    else if(sp>220)best.event=pk(['first_touch','first_touch','control_cushion_instep','control_inside_foot','control_outside_trap','control_sole_stop','control_turn_on_ball']);else if(ball.z>5&&sp>60)best.event=ball.z>14?pk(['chest_control','control_chest_roll','control_head_cushion','control_volley_kill']):ball.z>9?pk(['chest_control','control_chest_roll','control_thigh_cushion']):pk(['ball_control','control_heel_trap','control_thigh_cushion']);
    ball.owner=best;ball.vx=ball.vy=ball.vz=0;ball.z=0;ball.curve=0;ball.lastPlayer=best}}}
 // Posts resist a fast ball rather than letting it pass through the goal frame.
 for(let x of [PITCH.left,PITCH.right])for(let y of [PITCH.cy-66,PITCH.cy+66])if(Math.hypot(ball.x-x,ball.y-y)<8){ball.vx*=-.65;ball.vy*=-.4;ball.x+=ball.vx*dt;ball.y+=ball.vy*dt}}
