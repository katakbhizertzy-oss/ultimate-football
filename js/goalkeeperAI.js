import {runPlayer,PITCH} from './player.js';
// Keeper: watches the ball, positions on the arc, and picks catch / punch / dive / jump-save from the shot's path.
export function updateKeeper(p,game,dt){
 const ball=game.ball;let goalX=p.side===0?PITCH.left+17:PITCH.right-17;
 let gx=goalX+(p.side===0?1:-1)*Math.min(55,Math.abs(ball.x-goalX)*.08);let gy=Math.max(PITCH.cy-60,Math.min(PITCH.cy+60,PITCH.cy+(ball.y-PITCH.cy)*.42));
 if(ball.owner===p){gx=p.x;gy=p.y;p.face=undefined}else if(p.lock<=0)p.face=Math.atan2(ball.y-p.y,ball.x-p.x);
 p.saveCd=Math.max(0,p.saveCd-dt);
 if(!ball.owner&&p.saveCd<=0&&p.lock<=0&&!p.pending&&ball.lastSide!==p.side){
  const toGoal=p.side===0?ball.vx<-100:ball.vx>100,dx=Math.abs(ball.x-p.x);
  if(toGoal&&dx>14&&dx/Math.abs(ball.vx)<.45){
   const t=dx/Math.abs(ball.vx),ix=ball.x+ball.vx*t,iy=ball.y+ball.vy*t,zA=ball.z+ball.vz*t,sp=Math.hypot(ball.vx,ball.vy);let vx=ix-p.x,vy=iy-p.y,d=Math.hypot(vx,vy);
   if(Math.abs(iy-p.y)<75&&zA<60){p.saveCd=1.2;
    if(zA>17){p.event='gk_jump_save';p.lock=1;p.vx=vx/(d||1)*60;p.vy=vy/(d||1)*60}
    else if(Math.abs(iy-p.y)>22){const f=p.face??p.dir,right=vx*-Math.sin(f)+vy*Math.cos(f)>0,low=zA<6;p.event=(low?'gk_dive_low_':'gk_dive_')+(right?'right':'left');if(!low&&Math.random()<.35)p.event='gk_save_one_hand_'+(right?'right':'left');else if(low&&Math.abs(ball.x-p.x)<70&&Math.random()<.3)p.event='gk_foot_save';p.lock=low?1.4:1.6;const s=Math.min(330,d/Math.max(.18,t)*.9);p.vx=vx/(d||1)*s;p.vy=vy/(d||1)*s}
    else if(sp>300&&Math.random()<.2){p.event='gk_starfish';p.lock=1.1}else p.event=sp>430?'gk_punch':zA>9?(Math.random()<.4?'gk_cross_claim_jump':'gk_catch_high'):'gk_catch'}}}
 let d=Math.hypot(gx-p.x,gy-p.y);runPlayer(p,(gx-p.x)/Math.max(1,d),(gy-p.y)/Math.max(1,d),d>35,dt)}
