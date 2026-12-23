import {createPhysics,newBody,stepCharacter,WALK,RUN,JUMP_V} from '../world/src/core/physics.js';
let ok=0,bad=0;const chk=(n,c)=>{c?ok++:(bad++,console.log('FAIL',n))};
const dt=1/60;
function mk(){const w=createPhysics();w.addIsland(0,0,10,0);return w}
// stands on island
{const w=mk(),b=newBody(0,2,0);for(let i=0;i<120;i++){w.update(dt);stepCharacter(w,b,dt,0,0,WALK,false,false)}chk('falls and stands on island',b.grounded&&Math.abs(b.y)<1e-6)}
// walks off the island and falls
{const w=mk(),b=newBody(0,0,0);for(let i=0;i<300;i++){w.update(dt);stepCharacter(w,b,dt,1,0,WALK,false,false)}chk('walking off the edge falls',b.y<-5&&b.x>10)}
// walk speed reached
{const w=mk(),b=newBody(0,0,0);for(let i=0;i<30;i++){w.update(dt);stepCharacter(w,b,dt,1,0,RUN,false,false)}chk('reaches run speed',Math.abs(b.vx-RUN)<0.2)}
// jump height ~ v^2/2g
{const w=mk(),b=newBody(0,0,0);let top=0;w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false);for(let i=0;i<90;i++){w.update(dt);stepCharacter(w,b,dt,0,0,0,i===0,true);top=Math.max(top,b.y)}chk('jump height 2.0-2.5 m ('+top.toFixed(2)+')',top>2&&top<2.5);chk('lands again',b.grounded)}
// short tap = lower hop
{const w=mk(),b=newBody(0,0,0);let top=0;w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false);for(let i=0;i<90;i++){w.update(dt);stepCharacter(w,b,dt,0,0,0,i===0,false);top=Math.max(top,b.y)}chk('tap hop is lower ('+top.toFixed(2)+')',top>0.3&&top<1.6)}
// wall blocks
{const w=mk();w.addBox({minx:3,maxx:4,miny:0,maxy:3,minz:-5,maxz:5});const b=newBody(0,0,0);for(let i=0;i<120;i++){w.update(dt);stepCharacter(w,b,dt,1,0,RUN,false,false)}chk('wall stops the body',b.x<=3-b.r+1e-6&&b.x>2)}
// small ledge auto step-up
{const w=mk();w.addBox({minx:3,maxx:9,miny:0,maxy:0.4,minz:-5,maxz:5});const b=newBody(0,0,0);for(let i=0;i<60;i++){w.update(dt);stepCharacter(w,b,dt,1,0,WALK,false,false)}chk('0.4 m ledge is stepped up',b.x>4&&Math.abs(b.y-0.4)<1e-6)}
// can jump onto a 1.2 m block
{const w=mk();w.addBox({minx:3,maxx:6,miny:0,maxy:1.2,minz:-5,maxz:5});const b=newBody(1.5,0,0);w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false);let on=false;for(let i=0;i<120;i++){w.update(dt);stepCharacter(w,b,dt,1,0,WALK,i===0,true);if(b.on&&b.on.maxy===1.2)on=true}chk('jump onto 1.2 m block',on)}
// moving platform carries
{const w=mk();const m=w.addBox({minx:-1,maxx:1,miny:0,maxy:0.5,minz:-1,maxz:1});w.addMover(m,t=>({x:Math.sin(t)*4,y:0,z:0}));const b=newBody(0,1,0);let off0=null,off1=0;for(let i=0;i<200;i++){w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false);const mx=(m.minx+m.maxx)/2;if(i===60)off0=b.x-mx;if(i===199)off1=b.x-mx}chk('moving platform carries rider (offset '+off0.toFixed(3)+' -> '+off1.toFixed(3)+')',Math.abs(off0-off1)<0.05&&b.grounded)}
// trampoline
{const w=mk();w.addBox({minx:-1,maxx:1,miny:0,maxy:0.3,minz:-1,maxz:1,bounce:19});const b=newBody(0,2,0);let top=0;for(let i=0;i<200;i++){w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false);top=Math.max(top,b.y)}chk('trampoline throws high ('+top.toFixed(1)+')',top>3.5)}
// spinning bar knocks back but never kills
{const w=mk();w.addBar({x:0,y:0,z:0,len:6,thick:.8,height:1.5,speed:2});const b=newBody(0.5,0,1.5);let knocked=false;for(let i=0;i<200;i++){w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false);if(b.bonked)knocked=true}chk('bar knocks the body',knocked);chk('body is still alive & finite',Number.isFinite(b.x+b.y+b.z))}
// disappearing box: no support when not solid
{const w=mk();const m=w.addBox({minx:20,maxx:23,miny:0,maxy:.5,minz:-2,maxz:2});m.solid=false;const b=newBody(21,2,0);for(let i=0;i<120;i++){w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false)}chk('non-solid tile lets body fall',b.y<-2)}
// head bump
{const w=mk();w.addBox({minx:-2,maxx:2,miny:3,maxy:4,minz:-2,maxz:2});const b=newBody(0,0,0);w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false);let top=0;for(let i=0;i<60;i++){w.update(dt);stepCharacter(w,b,dt,0,0,0,i===0,true);top=Math.max(top,b.y+b.h)}chk('ceiling stops the head',top<=3.01)}
// v8.0: launch keeps speed in the air, slip glides then stops, gscale lowers gravity
{const w=mk(),b=newBody(0,0,0);w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false);b.vx=10;b.vy=15;b.grounded=false;b.on=null;b.launch=4;let x0=0;for(let i=0;i<20;i++){w.update(dt);stepCharacter(w,b,dt,0,0,WALK,false,false)}chk('launch keeps horizontal speed with no input',Math.abs(b.vx-10)<.01);for(let i=0;i<120;i++){w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false)}chk('launch ends on landing',b.grounded&&!(b.launch>0));chk('control returns after landing',(()=>{for(let i=0;i<30;i++){w.update(dt);stepCharacter(w,b,dt,1,0,WALK,false,false)}return Math.abs(b.vx-WALK)<.3})())}
{const w=mk(),b=newBody(0,0,0);w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false);b.vx=9;b.slip=1;for(let i=0;i<30;i++){w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false)}chk('slip: glides and ignores input briefly',b.vx>4&&b.vx<9);for(let i=0;i<90;i++){w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false)}chk('slip ends and the panda stops',b.slip<=0&&Math.abs(b.vx)<.01)}
{const w=mk(),b=newBody(0,0,0);let top=0;w.update(dt);stepCharacter(w,b,dt,0,0,0,false,false);b.gscale=.28;for(let i=0;i<200;i++){w.update(dt);stepCharacter(w,b,dt,0,0,0,i===0,true);top=Math.max(top,b.y)}chk('moon gravity: jump ~3.5x higher ('+top.toFixed(1)+' m)',top>6.5&&top<9)}
// determinism
{const run=()=>{const w=mk(),b=newBody(0,0,0);for(let i=0;i<300;i++){w.update(dt);stepCharacter(w,b,dt,Math.sin(i/30),Math.cos(i/40),RUN,i%50===0,true)}return [b.x,b.y,b.z].join()};chk('deterministic',run()===run())}
console.log(ok+' passed, '+bad+' failed');process.exit(bad?1:0);
