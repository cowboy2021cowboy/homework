'use strict';
const $=id=>document.getElementById(id), C=$('track'),g=C.getContext('2d');

/* CRASH RECOVERY (same mechanism as Voice Dragon): if two loads in a row never ran for a few seconds, start in LIGHT mode (no canvas animation; same game and scoring). ?light=1 / ?light=0 force it. */
const BOOT_MS=window.KART_BOOT_MS||5000;let fails=0;
try{fails=+localStorage.getItem('zhKartFails')||0;if(localStorage.getItem('zhKartBoot')){fails++;localStorage.setItem('zhKartFails',String(fails))}localStorage.setItem('zhKartBoot','1')}catch(e){}
const LQ=new URLSearchParams(location.search).get('light'),LIGHT=LQ==='1'||(LQ!=='0'&&fails>=2);
setTimeout(()=>{try{localStorage.removeItem('zhKartBoot');if(!LIGHT)localStorage.setItem('zhKartFails','0')}catch(e){}},BOOT_MS);
if(LIGHT){C.hidden=true;$('lightnote').hidden=false}
$('lightbtn').onclick=()=>{try{localStorage.setItem('zhKartFails',LIGHT?'0':'2');localStorage.removeItem('zhKartBoot')}catch(e){}location.href=location.pathname+'?light='+(LIGHT?'0':'1')};
$('lightbtn').textContent=LIGHT?'🎨 试试动画版':'🪶 简易版（手机卡住时用）';
const themes={nature:[['山','shān'],['水','shuǐ'],['火','huǒ'],['木','mù'],['日','rì'],['月','yuè']],numbers:[['一','yī'],['二','èr'],['三','sān'],['四','sì'],['五','wǔ'],['六','liù']],animals:[['猫','māo'],['狗','gǒu'],['鸟','niǎo'],['鱼','yú'],['兔','tù'],['牛','niú']],food:[['米','mǐ'],['饭','fàn'],['果','guǒ'],['奶','nǎi'],['蛋','dàn'],['瓜','guā']]};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let active=false,locked=false,round=0,stars=0,lane=1,x=480,options=[],target,assisted=false,session='',attempt=0,boost=0,phase=0,last=0,ac,musicTimer,deck=[],gz=.1,bump=0,bumpLane=1,streak=0,speed=.12,finished=false;
/* Recorded Mandarin clips through one shared <audio> element (iPad/Safari keeps allowing playback after the first tap); the device voice is only a fallback. */
const CLIPS=window.KART_CLIPS||{};let player=null;
let heard=false;/* true once the target was really voiced (clip started, or a Chinese device voice spoke) */
function speak(t){const f=CLIPS[t],mine=target&&t===target[0];try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}
if(f){try{player=player||new Audio();player.pause();player.src=f;player.volume=+$('voice').value;const pr=player.play();if(pr&&pr.then)pr.then(()=>{if(mine)heard=true},()=>fallback(t,mine));else if(mine)heard=true;return}catch(e){}}
fallback(t,mine)}
function fallback(t,mine){if(!window.speechSynthesis)return;let u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';u.rate=.8;u.volume=+$('voice').value;let v=speechSynthesis.getVoices().find(v=>/^zh[-_]CN/i.test(v.lang));if(v){u.voice=v;if(mine)heard=true}speechSynthesis.speak(u)}
/* Listening mode must never punish a device that cannot play sound: if the target was not voiced, show the character and treat the round as assisted (never scored). */
function checkHeard(token,rd){setTimeout(()=>{if(active&&session===token&&round===rd&&!heard&&$('mode').value==='listen'&&!locked){assisted=true;$('prompt').textContent=target.join(' · ');$('feedback').textContent='没听到声音？汉字已经显示出来了，这一题不计成绩。'}},1400)}
function tone(f,d=.15,vol=+$('sfx').value){try{ac ||= new (window.AudioContext||window.webkitAudioContext)();ac.resume();let o=ac.createOscillator(),a=ac.createGain();o.frequency.value=f;a.gain.setValueAtTime(vol*.12,ac.currentTime);a.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(a).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch{}}
function emit(type,detail){window.dispatchEvent(new CustomEvent('hanzi-kart:'+type,{detail:{gameId:'hanzi-kart',sessionId:session,...detail}}))}
function next(){if(round===8){active=false;locked=false;finished=true;clearInterval(musicTimer);$('prompt').textContent='🏆 比赛完成！';$('feedback').textContent=`获得 ${stars} 颗星星！`;speak('比赛完成！'); $('start').textContent='再玩一次';$('lanes').replaceChildren();emit('complete',{eventId:session+':complete',stars,rounds:round});return}gz=.1;target=deck[round%deck.length];options=shuffle([target,...shuffle(themes[$('theme').value].filter(v=>v!==target)).slice(0,2)]);assisted=false;heard=false;attempt=0;locked=false;$('prompt').textContent=$('mode').value==='learn'?target.join(' · '):'听声音，找汉字';$('progress').textContent=`${round+1} / 8`;$('feedback').textContent='选择正确车道，再按冲刺！';$('start').textContent='冲刺！';renderButtons();speak(target[0]);checkHeard(session,round)}
function renderButtons(){$('lanes').replaceChildren(...options.map((v,i)=>{let b=document.createElement('button');b.textContent=v[0];b.className=i===lane?'selected':'';b.setAttribute('aria-pressed',String(i===lane));b.onclick=()=>{if(active&&!locked){lane=i;renderButtons()}};return b}))}
function start(){if(locked)return;if(!active){active=true;round=stars=0;lane=1;streak=0;finished=false;gz=.1;session=globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random();deck=shuffle(themes[$('theme').value]);$('score').textContent='⭐ 0';clearInterval(musicTimer);let i=0;musicTimer=setInterval(()=>{if(+$('music').value)tone([262,330,392,330,294,349,440,349][i++%8],.25,+$('music').value)},480);next();return}let correct=options[lane]===target;attempt++;emit('attempt',{eventId:session+':'+round+':'+attempt,character:target[0],skill:$('mode').value==='listen'?'listening':'recognition',correct,assisted:assisted||$('mode').value==='learn'||attempt>1||($('mode').value==='listen'&&!heard),unheard:$('mode').value==='listen'&&!heard});if(!correct){assisted=true;bump=1;bumpLane=lane;streak=0;tone(220);$('feedback').textContent='没关系，再听一次！';speak('没关系，再听一次！');setTimeout(()=>speak(target[0]),1700);return}locked=true;stars++;boost=1;if(!assisted&&attempt===1)streak++;round++;$('score').textContent='⭐ '+stars;$('feedback').textContent='太棒了！加速！';tone(660,.25);speak('太棒了！加速！');setTimeout(()=>tone(880,.2),130);{const token=session;setTimeout(()=>{if(active&&session===token)next()},1000)}}
$('start').onclick=start;$('hear').onclick=()=>{if(target&&active){speak(target[0]);checkHeard(session,round)}};$('hint').onclick=()=>{if(active&&!locked){assisted=true;$('prompt').textContent=target.join(' · ');speak(target[0])}};function move(d){if(active&&!locked){lane=Math.max(0,Math.min(2,lane+d));renderButtons()}}$('left').onclick=()=>move(-1);$('right').onclick=()=>move(1);$('settings').onclick=()=>$('audio').showModal();$('close').onclick=()=>$('audio').close();for(let id of ['theme','mode'])$(id).onchange=()=>{active=false;locked=false;clearInterval(musicTimer);$('lanes').replaceChildren();$('start').textContent='开始游戏';$('prompt').textContent='准备出发！';$('progress').textContent='0 / 8'};document.addEventListener('keydown',e=>{if($('audio').open||/INPUT|SELECT|BUTTON/.test(e.target.tagName))return;if(['ArrowLeft','ArrowRight',' '].includes(e.key)){e.preventDefault();if(e.key===' ')start();else move(e.key==='ArrowLeft'?-1:1)}});
/* ---------- drawing (v6.6) ----------
   Forward motion: every moving mark (lane dashes, kerbs, trees, tyre treads) advances less than half of its own spacing per frame, so it can never look like it is rolling backwards (the old "wagon-wheel" effect). Speed-up is shown by speed lines that stream OUT of the vanishing point, a wider shake, nitro flames and the gates rushing at the kart. */
function ellipse(x,y,a,b,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()}
function poly(p,c){g.fillStyle=c;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()}
function rect(x,y,w,h,r,c){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
const HZ=150,LANE=300,SKY={nature:['#4ab8f4','#e0f8ff','#92d870','#8ac5a0','#66b96a'],animals:['#7cc8ff','#fff3c9','#a8dc7a','#c9d7a0','#7fc46a'],food:['#ff9ec4','#fff0e0','#f6c987','#e8b0a0','#e9a86c'],numbers:['#6d6ad8','#c9c3ff','#7fd1b0','#9a9ad0','#5aa89a']};
const GATE=['#36a8c8','#a276d9','#e8a13e'];
/* three tracks: look, road colours and roadside scenery differ (the character theme stays separate) */
const TRACKS={country:{road:'#505d69',shoulder:'#e9cda2',kA:'#ffffff',kB:'#e5483f',dash:'#fff9df'},
 coast:{pal:['#4cc3f0','#e2f7ff','#f6e2a6','#7fc4d8','#f2d28f'],road:'#5a6a76',shoulder:'#f3e0b0',kA:'#ffffff',kB:'#2f86c9',dash:'#ffffff'},
 night:{pal:['#080c2e','#262b78','#1c3a4c','#1a2250','#14304a'],road:'#2c3242',shoulder:'#3a4056',kA:'#ffd84a',kB:'#2a2e3a',dash:'#ffe9a0'}};
function trackExtras(kind,t,par){
  if(kind==='night'){g.fillStyle='#fff';for(let i=0;i<46;i++){const sx=(i*173)%960,sy=(i*61)%140,tw=.5+.5*Math.sin(t*.003+i);g.globalAlpha=.35+.65*tw;g.fillRect(sx,sy,i%5?1.6:2.6,i%5?1.6:2.6)}g.globalAlpha=1;ellipse(790+par*.3,70,40,40,'#fff6d2');ellipse(803+par*.3,63,34,34,'#262b78');}
  else if(kind==='coast'){ellipse(790+par*.3,70,45,45,'#fff3ae');g.save();g.translate(par,0);const sea=g.createLinearGradient(0,HZ-45,0,HZ+8);sea.addColorStop(0,'#5dc0e8');sea.addColorStop(1,'#2f8fc7');g.fillStyle=sea;g.fillRect(-40,HZ-48,1040,58);g.strokeStyle='#ffffffaa';g.lineWidth=2;for(let i=0;i<14;i++){const wx=(i*83+t*.02)%1000-20,wy=HZ-40+(i*13)%40;g.beginPath();g.moveTo(wx,wy);g.quadraticCurveTo(wx+10,wy-3,wx+22,wy);g.stroke()}poly([[200,HZ-48],[232,HZ-48],[216,HZ-86]],'#fff');poly([[216,HZ-86],[216,HZ-48],[196,HZ-48]],'#f0d9a8');rect(194,HZ-48,42,6,3,'#c8553d');g.restore()}
  else{ellipse(790+par*.3,70,45,45,'#fff3ae')}}
const edge=z=>55+395*z*z;                       /* half-width of the tarmac at depth z */
function roadside(kind,x,y,k){                    /* one roadside object; k = size (grows as it nears) */
  if(kind==='animals'){rect(x-4*k,y-26*k,8*k,26*k,2,'#7a5a3a');ellipse(x,y-38*k,26*k,22*k,'#4fb86a');ellipse(x-8*k,y-44*k,10*k,9*k,'#ff8fb0');ellipse(x+10*k,y-34*k,8*k,7*k,'#ffd75a')}
  else if(kind==='food'){rect(x-3*k,y-36*k,6*k,36*k,2,'#f4eadb');ellipse(x,y-46*k,22*k,22*k,'#ff6f91');ellipse(x,y-46*k,13*k,13*k,'#ffd1dc');ellipse(x,y-46*k,5*k,5*k,'#ff6f91')}
  else if(kind==='coast'){const a=Math.abs(Math.round(x*7+y))%3;if(a===0){g.strokeStyle='#9b6b3e';g.lineWidth=Math.max(2,8*k);g.lineCap='round';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-6*k,y-40*k,x+6*k,y-72*k);g.stroke();for(const an of [-2.7,-2.1,-1.5,-.9,-.3,.2]){g.save();g.translate(x+6*k,y-72*k);g.rotate(an);ellipse(20*k,0,26*k,6*k,'#2f8f4d');g.restore()}}else if(a===1){rect(x-2*k,y-44*k,4*k,44*k,1,'#7a4f2a');g.fillStyle='#e8534b';g.beginPath();g.ellipse(x,y-44*k,28*k,13*k,0,Math.PI,0);g.fill();g.fillStyle='#fff';g.fillRect(x-4*k,y-56*k,8*k,12*k)}else{ellipse(x,y-8*k,18*k,12*k,'#9aa5a2');ellipse(x-4*k,y-11*k,8*k,5*k,'#c4cdc9')}}
  else if(kind==='night'){rect(x-3*k,y-85*k,6*k,85*k,2,'#4b5470');rect(x-14*k,y-88*k,28*k,6*k,3,'#4b5470');g.save();g.shadowColor='#ffe9a0';g.shadowBlur=26*k;ellipse(x,y-84*k,9*k,6*k,'#fff3c0');g.restore();g.fillStyle='#ffe9a022';g.beginPath();g.moveTo(x-8*k,y-80*k);g.lineTo(x-34*k,y);g.lineTo(x+34*k,y);g.lineTo(x+8*k,y-80*k);g.fill()}
  else if(kind==='numbers'){rect(x-4*k,y-52*k,8*k,52*k,2,'#59607a');rect(x-17*k,y-72*k,34*k,26*k,6*k,'#ffd85a');g.fillStyle='#4a3a8a';g.font='bold '+Math.max(6,22*k)+'px sans-serif';g.textAlign='center';g.fillText('一二三四'[Math.abs(Math.round(x+y))%4],x,y-52*k)}
  else{rect(x-5*k,y-35*k,10*k,35*k,2,'#80502f');ellipse(x,y-43*k,25*k,32*k,'#238e50');ellipse(x-8*k,y-50*k,16*k,20*k,'#5cc66c')}}
function gateAt(i,k,mode){                        /* an overhead sign over lane i, k = z*z */
  const gx=480+(i-1)*332*k,top=HZ-90*k,bh=150*k,bw=230*k,gy=HZ+330*k;
  let col=GATE[i];if(mode==='bad')col='#e0504c';if(mode==='good')col='#35b86a';
  rect(gx-bw/2,top,14*k,gy-top,4*k,'#6b7b86');rect(gx+bw/2-14*k,top,14*k,gy-top,4*k,'#6b7b86');
  if(mode==='sel'||mode==='good'){g.save();g.shadowColor='#ffe27a';g.shadowBlur=22*k;rect(gx-bw/2-5*k,top-5*k,bw+10*k,bh+10*k,18*k,'#ffe27a');g.restore()}
  rect(gx-bw/2,top,bw,bh,16*k,col);rect(gx-bw/2+9*k,top+9*k,bw-18*k,bh-18*k,10*k,'#fff8dc');
  g.fillStyle='#243d3d';g.font='bold '+Math.max(10,100*k)+'px sans-serif';g.textAlign='center';g.textBaseline='alphabetic';g.fillText(options[i][0],gx,top+bh*.74)}
function draw(t){
  const dt=Math.min(40,t-last||16);last=t;
  /* speed eases toward its goal; the per-frame step is capped so marks never alias */
  const PACE=({slow:.72,normal:1,fast:1.3})[$('pace').value]||1,goal=(active?(boost?.42:.26):.1)*PACE;speed+=(goal-speed)*Math.min(1,dt/380);
  phase=(phase+Math.min(.015,speed*dt/1000))%1;
  boost=Math.max(0,boost-dt/1000);bump=Math.max(0,bump-dt/650);
  const th=$('theme').value,tk=$('route').value,TR=TRACKS[tk]||TRACKS.country,pal=TR.pal||SKY[th]||SKY.nature,B=Math.min(1,boost*1.6);
  /* gates: appear far away, grow to idle size, rush at the kart when the answer is right */
  const idle=.7;if(locked&&boost>0)gz=idle+Math.pow(1-boost,1.7)*.62;else gz+=((active?idle:.1)-gz)*Math.min(1,dt/260);
  g.save();
  if(B>0)g.translate(Math.sin(t*.09)*2.6*B,Math.cos(t*.11)*2.2*B);
  /* sky + sun + clouds + hills (hills slide a little against steering = parallax) */
  const par=(480-x)*.06,sky=g.createLinearGradient(0,0,0,480);sky.addColorStop(0,pal[0]);sky.addColorStop(.65,pal[1]);sky.addColorStop(1,pal[2]);g.fillStyle=sky;g.fillRect(-10,-10,980,500);
  trackExtras(tk,t,par);
  if(tk!=='night')for(let i=0;i<5;i++){const cx=((i*230-t*.012)%1150+1150)%1150-80;ellipse(cx,65+i%2*35,60,18,'#ffffffbb');ellipse(cx-18,52+i%2*35,26,24,'white')}
  g.save();g.translate(par,0);poly([[-40,220],[140,75],[310,220],[450,100],[620,220],[810,80],[1000,220]],pal[3]);poly([[-40,220],[-40,155],[180,120],[340,220],[590,145],[780,200],[1000,130],[1000,480],[-40,480]],pal[4]);g.restore();
  /* tarmac + kerbs + lane dashes */
  poly([[415,HZ],[545,HZ],[960,480],[0,480]],TR.shoulder);poly([[425,HZ],[535,HZ],[930,480],[30,480]],TR.road);
  const KN=24;for(let j=0;j<KN;j++){const z=(j/KN+phase)%1,z2=Math.min(1,z+.5/KN),c=j%2?TR.kA:TR.kB;for(const s of [-1,1]){const a=edge(z),b=edge(z2),wa=4+26*z*z,wb=4+26*z2*z2;poly([[480+s*a,HZ+330*z*z],[480+s*(a+wa),HZ+330*z*z],[480+s*(b+wb),HZ+330*z2*z2],[480+s*b,HZ+330*z2*z2]],c)}}
  const DN=30;for(let i=0;i<DN;i++){const z=(i/DN+phase)%1,z2=Math.min(1,z+.55/DN);if(z<.04)continue;for(const s of [-1,1]){const a=edge(z)/3,b=edge(z2)/3,ya=HZ+330*z*z,yb=HZ+330*z2*z2;poly([[480+s*a-1-3*z,ya],[480+s*a+1+3*z,ya],[480+s*b+1+3*z2,yb],[480+s*b-1-3*z2,yb]],TR.dash)}}
  /* roadside objects (theme-specific), far to near so near ones overlap far ones */
  const TN=8,items=[];for(let i=0;i<TN;i++)items.push((i/TN+phase)%1);items.sort((a,b)=>a-b);
  for(const z of items){const k=z*z,y=HZ+330*k;if(k<.004)continue;for(const s of [-1,1])roadside(tk==='country'?th:tk,480+s*(edge(z)+34+70*k),y,.25+1.5*k)}
  /* speed lines: stream outward from the vanishing point = clearly "forward" */
  if(B>0){g.save();g.lineCap='round';for(let i=0;i<26;i++){const ang=i*2.399+Math.floor(t/90+i)%3*.03,r0=((i*.173+t*.0028)%1),r=Math.pow(r0,1.7)*620,r2=r+30+110*r0;if(r<40)continue;g.strokeStyle='rgba(255,255,255,'+(.55*B*r0).toFixed(2)+')';g.lineWidth=1+4*r0;g.beginPath();g.moveTo(480+Math.cos(ang)*r,HZ+Math.sin(ang)*r*.6);g.lineTo(480+Math.cos(ang)*r2,HZ+Math.sin(ang)*r2*.6);g.stroke()}g.restore()}
  /* gates */
  if(active&&options.length){const k=gz*gz;for(let i=0;i<3;i++){let mode=i===lane?'sel':'';if(bump>0&&i===bumpLane&&Math.floor(t/90)%2)mode='bad';if(locked&&i===lane)mode='good';gateAt(i,k,mode)}}
  /* finish: chequered banner + confetti */
  if(finished){const k=.55,y=HZ-70*k,w=2*edge(.74);for(let i=0;i<24;i++)for(let r=0;r<2;r++)rect(480-w/2+i*w/24,y+r*18,w/24,18,0,(i+r)%2?'#222':'#fff');for(let i=0;i<46;i++){const px=(i*83+Math.sin(t*.002+i)*30)%960,py=((t*.12+i*47)%520)-20;ellipse(px,py,4,7,['#ff5d5d','#ffd34e','#4cd0a0','#5aa8ff','#c88bff'][i%5])}}
  /* kart: leans into the turn, bobs, wheels roll forward, flames when boosting */
  const tx=480+(lane-1)*LANE;x+=(tx-x)*.13;const lean=Math.max(-.14,Math.min(.14,(tx-x)*.0011)),bob=active?Math.sin(t*.03)*1.6*(.6+speed):0,wob=bump>0?Math.sin(t*.05)*12*bump:0;
  ellipse(x,448,75,15,'#202a3b66');
  g.save();g.translate(x+wob,442+bob);g.rotate(lean+wob*.004);g.translate(-x,-442);
  if(B>0){for(const s of [-1,1]){const fl=24+Math.sin(t*.06+s)*8;poly([[x+s*30,448],[x+s*44,448],[x+s*37,448+fl*B+10]],'#ff9d2e');poly([[x+s*34,448],[x+s*40,448],[x+s*37,448+fl*B*.6]],'#fff3a0')}}
  for(const s of [-1,1]){rect(x+s*54-15,392,30,50,10,'#26313d');g.save();g.beginPath();g.roundRect(x+s*54-15,392,30,50,10);g.clip();g.fillStyle='#46525f';const off=(phase*240)%12;for(let y=392-12+off;y<442;y+=12)g.fillRect(x+s*54-15,y,30,4);g.restore();ellipse(x+s*54,416,8,16,'#9ca9b5')}
  const grad=g.createLinearGradient(0,355,0,445);grad.addColorStop(0,'#ffcb55');grad.addColorStop(.4,'#ff7343');grad.addColorStop(1,'#c83736');
  rect(x-65,374,130,65,24,grad);rect(x-42,365,84,32,12,'#2c778f');ellipse(x,358,34,31,'#fff9eb');ellipse(x-27,335,13,13,'#25313b');ellipse(x+27,335,13,13,'#25313b');
  for(const s of [-1,1]){ellipse(x+s*13,354,11,14,'#25313b');ellipse(x+s*13,352,4,5,'white')}ellipse(x,368,7,5,'#25313b');rect(x-48,412,96,12,6,'#ffd96b');
  if(B>0)for(let i=0;i<12;i++){const xx=x+Math.sin(i*9+t*.01)*85;ellipse(xx,445+(i%4)*8,4,9,'#ffe55d')}
  g.restore();
  g.restore();
  /* HUD (not shaken): race progress, speed, streak */
  const bx=300,bw=360,by=22;rect(bx-14,by-12,bw+28,26,13,'#ffffffb0');rect(bx,by-3,bw,6,3,'#c8d8d0');rect(bx,by-3,bw*Math.min(1,round/8),6,3,'#16a06a');
  for(let i=0;i<=8;i++)ellipse(bx+bw*i/8,by,i===8?0:4,4,i<=round?'#16a06a':'#9fb4aa');g.font='18px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#21483e';g.fillText('🏁',bx+bw+8,by+1);g.fillText('🏎️',bx+bw*Math.min(1,round/8),by-14);
  g.textAlign='left';g.font='bold 15px sans-serif';g.fillStyle='#ffffffd0';rect(14,438,118,28,14,'#17302acc');g.fillStyle='#fff';g.fillText('⚡ '+Math.round(speed*190)+' km/h',26,452);
  if(streak>=2){g.textAlign='right';g.font='bold 22px sans-serif';rect(790,10,160,34,17,'#ff7a3acc');g.fillStyle='#fff';g.fillText('🔥 连击 ×'+streak,938,28)}
  g.textBaseline='alphabetic';
}
let lastF=0;function loop(t){if(LIGHT)return;if(!document.hidden&&t-lastF>=33){lastF=t;draw(t)}requestAnimationFrame(loop)}if(!LIGHT)requestAnimationFrame(loop);
