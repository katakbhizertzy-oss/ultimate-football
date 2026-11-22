export const PITCH={left:100,right:1100,top:100,bottom:660,mid:600,cy:380};
const layout={'4-3-3':[4,3,3],'4-4-2':[4,4,2],'4-2-3-1':[4,2,3,1],'3-5-2':[3,5,2],'3-4-3':[3,4,3],'4-1-4-1':[4,1,4,1],'5-3-2':[5,3,2]};
export function makeTeam(club,db,side,formation,color){let ids=club.startingXI||[];let indices=[{x:.055,y:.5,role:'GK'}];const lines=layout[formation]||layout['4-3-3'];lines.forEach((count,line)=>{let x=.22+line*(.52/Math.max(1,lines.length-1));for(let i=0;i<count;i++)indices.push({x,y:(i+1)/(count+1),role:line===0?'DF':line===lines.length-1?'FW':'MF'})});
 return indices.map((pos,i)=>{const d=db.players.find(p=>p.id===ids[i])||{name:'Player '+(i+1),number:i+1};
  return {data:d,side,color:pos.role==='GK'?(side===0?'#d8bb3c|#d8bb3c|solid':'#9b5ec2|#9b5ec2|solid'):color,role:pos.role,baseX:side===0?100+1000*pos.x:1100-1000*pos.x,baseY:100+560*pos.y,x:0,y:0,vx:0,vy:0,dir:side===0?0:Math.PI,stamina:100,phase:Math.random()*6,anim:0,cool:0,action:'idle',n:d.number||i+1,
   // animation hooks: event = animation to request, face = render-only facing, lock = seconds of forced animation (slide/fall/dive), slow = kick wind-up slowdown, touch = dribble contact pulse
   event:null,face:undefined,lock:0,slow:0,touch:0,pending:null,returning:false,saveCd:0,sm:null}})}
export function resetPositions(players){for(const p of players){p.x=p.baseX;p.y=p.baseY;p.vx=p.vy=0;p.cool=0}}
function move(p,dt){p.x=Math.max(PITCH.left+3,Math.min(PITCH.right-3,p.x+p.vx*dt));p.y=Math.max(PITCH.top+3,Math.min(PITCH.bottom-3,p.y+p.vy*dt))}
export function runPlayer(p,dx,dy,sprint,dt){
 p.cool=Math.max(0,p.cool-dt);p.anim=Math.max(0,p.anim-dt);p.slow=Math.max(0,p.slow-dt);
 if(p.lock>0){p.lock-=dt;let f=Math.pow(p.sliding?.2:.1,dt);p.vx*=f;p.vy*=f;move(p,dt);return} // sliding, falling or diving: committed to the animation
 let m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m;m=1}let pace=(p.data.pace||72)/75;let stamina=.65+.35*p.stamina/100;let max=(sprint?155:107)*pace*stamina*(p.slow>0?.6:1);let alpha=Math.min(1,dt*7);
 p.vx+=(dx*max-p.vx)*alpha;p.vy+=(dy*max-p.vy)*alpha;move(p,dt);if(Math.hypot(p.vx,p.vy)>5)p.dir=Math.atan2(p.vy,p.vx);
 p.phase+=Math.hypot(p.vx,p.vy)*dt*.065;p.stamina=Math.min(100,Math.max(8,p.stamina+(sprint&&m>.1?-5.5:1.1)*dt))}
