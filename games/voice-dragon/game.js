'use strict';
const $=id=>document.getElementById(id), c=$('world'),g=c.getContext('2d');
/* CRASH RECOVERY: some phones' browsers kill the tab while the animated canvas runs. A boot flag is set on load and cleared after a few seconds of running.
   If two loads in a row never got that far (a crash loop), the game starts in LIGHT mode (no canvas animation, same game and same scoring).
   ?light=1 forces light mode, ?light=0 forces the animation (and resets the counter once it runs fine). */
const BOOT_MS=window.DRAGON_BOOT_MS||5000;let fails=0;
try{fails=+localStorage.getItem('zhDragonFails')||0;if(localStorage.getItem('zhDragonBoot')){fails++;localStorage.setItem('zhDragonFails',String(fails))}localStorage.setItem('zhDragonBoot','1')}catch(e){}
const LQ=new URLSearchParams(location.search).get('light'),LIGHT=LQ==='1'||(LQ!=='0'&&fails>=2);
setTimeout(()=>{try{localStorage.removeItem('zhDragonBoot');if(!LIGHT)localStorage.setItem('zhDragonFails','0')}catch(e){}},BOOT_MS);
if(LIGHT){c.hidden=true;$('lightstage').hidden=false;$('lightnote').hidden=false;
 setInterval(()=>{$('ld').style.left=(tx/960*100)+'%';$('ld').style.top=(ty/420*100)+'%';$('ls').hidden=!active},150)}
$('lightbtn').onclick=()=>{try{localStorage.setItem('zhDragonFails',LIGHT?'0':'2');localStorage.removeItem('zhDragonBoot')}catch(e){}location.href=location.pathname+'?light='+(LIGHT?'0':'1')};
$('lightbtn').textContent=LIGHT?'🎨 试试动画版':'🪶 简易版（手机卡住时用）';
const words=[['上','shàng','up','向上飞'],['下','xià','down','向下飞'],['左','zuǒ','left','向左飞'],['右','yòu','right','向右飞'],['飞','fēi','fly','飞起来'],['停','tíng','stop','停下来']];
let round=0,stars=0,active=false,task=null,attempt=0,hinted=false,x=180,y=210,tx=x,ty=y,particles=[],audio,recognition,session='',lastMusic=0,flight=false,gen=0;
/* Recorded Mandarin clips (one shared <audio> element, so iPad/Safari keeps allowing playback after the first tap); the device voice is only a fallback. */
const CLIPS=window.DRAGON_CLIPS||{};let player=null;
function speak(s){const f=CLIPS[s];try{if('speechSynthesis' in window)speechSynthesis.cancel()}catch(e){}
if(f){try{player=player||new Audio();player.pause();player.src=f;player.volume=+$('voice').value;const pr=player.play();if(pr&&pr.catch)pr.catch(()=>fallback(s));return}catch(e){}}
fallback(s)}
function fallback(s){if(!('speechSynthesis' in window)){$('feedback').textContent='此设备不支持语音朗读';return}let u=new SpeechSynthesisUtterance(s);u.lang='zh-CN';u.rate=.8;u.volume=+$('voice').value;let v=speechSynthesis.getVoices().find(v=>/^zh[-_]CN/i.test(v.lang))||speechSynthesis.getVoices().find(v=>/^zh/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)}
function tone(f=600,vol=+$('sfx').value){try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();let o=audio.createOscillator(),a=audio.createGain();o.type='sine';o.frequency.value=f;a.gain.setValueAtTime(vol*.13,audio.currentTime);a.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.22);o.connect(a);a.connect(audio.destination);o.start();o.stop(audio.currentTime+.23)}catch(e){}}
function event(type,detail){window.dispatchEvent(new CustomEvent('voice-dragon:'+type,{detail}));}
function next(){if(round>=8){active=false;task=null;$('prompt').textContent='太棒了！冒险完成！';$('mission').textContent='🏆 胜利';speak('太棒了！冒险完成！');$('hint').textContent='';event('complete',{sessionId:session,stars,rounds:8});return;}task=words[round<6?round:Math.floor(Math.random()*words.length)];attempt=0;hinted=$('mode').value==='learn';$('progress').textContent=`第 ${round+1} / 8 关`;$('prompt').textContent=$('mode').value==='learn'?task[3]:'听一听，选一选';$('hint').textContent=$('show').checked&&hinted?task[1]+' · '+task[2]:'';$('mission').textContent='收集魔法星星';$('feedback').textContent='';speak(task[3]);}
function answer(w,source){if(!active||!task)return;attempt++;let correct=w===task[0];event('attempt',{eventId:session+'-'+round+'-'+attempt,sessionId:session,character:task[0],skill:source==='voice'?'speaking':'listening',correct,hinted:hinted||attempt>1,source,assessmentEligible:source==='touch'&&!hinted&&attempt===1});if(!correct){$('feedback').textContent='再试一次！';tone(220);setTimeout(()=>speak('再试一次！'),250);return;}stars++;$('score').textContent='⭐ '+stars;$('feedback').textContent='太棒了！';tone(880);if(w==='上')ty=95;if(w==='下')ty=315;if(w==='左')tx=110;if(w==='右')tx=650;if(w==='飞'){tx=480;ty=125;flight=true}if(w==='停'){tx=x;ty=y;flight=false}for(let i=0;i<25;i++)particles.push({x,y,vx:(Math.random()-.5)*8,vy:(Math.random()-.5)*8,l:1});round++;active=false;const my=gen;setTimeout(()=>{if(!task||my!==gen)return;active=true;next()},850)}
$('start').onclick=()=>{gen++;if(recognition){try{recognition.abort()}catch(e){}recognition=null}session=Date.now().toString(36);round=stars=0;active=true;x=tx=180;y=ty=210;$('score').textContent='⭐ 0';tone();next()};$('hear').onclick=()=>{if(task)speak(task[3])};$('show').onchange=()=>{$('hint').textContent=task&&hinted&&$('show').checked?task[1]+' · '+task[2]:''};$('mode').onchange=()=>{if(task){hinted=true;$('prompt').textContent=task[3]}};
words.forEach(w=>{let b=document.createElement('button');b.textContent=w[0];b.setAttribute('aria-label',w[0]+' '+w[2]);b.onclick=()=>answer(w[0],'touch');$('controls').append(b)});
/* Phones/tablets: speech recognition is not offered (the on-device check crashed the tab on Samsung Internet). Buttons only. */
const VP=window.VoicePref||{isPhone:()=>/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent),cloudAllowed:()=>false},PHONE=VP.isPhone(),CLOUD_OK=VP.cloudAllowed();
const SRC=(PHONE&&!CLOUD_OK)?null:(window.SpeechRecognition||window.webkitSpeechRecognition);let cloudMode=false;
/* The child's voice must never leave the device. The mic button only exists when the browser proves on-device zh-CN recognition is installed. */
$('mic').hidden=true;
/* NEVER call SpeechRecognition.available() on page load: on some Android Chromium browsers (Samsung Internet) and in headless Chromium it can crash the tab.
   It runs only after the person taps the mic button. Until then the button is shown only if the API merely exists (no call is made). */
let micReady=false,micAsked=false;
$('mic').hidden=!(SRC&&(PHONE||typeof SRC.available==='function'||CLOUD_OK));
if(!$('mic').hidden&&(PHONE||typeof SRC.available!=='function')){cloudMode=true;micReady=true;$('micnote2').hidden=false}
if($('mic').hidden)$('micnote').hidden=false;
function micOff(){$('mic').hidden=true;$('micnote').hidden=false;$('feedback').textContent='这个设备不能在本机识别语音，请用按钮。'}
async function micCheck(){if(micAsked||cloudMode)return micReady;micAsked=true;$('feedback').textContent='检查本机语音…';
let st;try{st=await SRC.available({langs:['zh-CN'],processLocally:true})}catch(e){st='unavailable'}
if(st==='available'){micReady=true;$('feedback').textContent='';return true}
if(CLOUD_OK&&!((st==='downloadable'||st==='downloading')&&typeof SRC.install==='function')){cloudMode=true;micReady=true;$('micnote2').hidden=false;$('feedback').textContent='';return true}
if((st==='downloadable'||st==='downloading')&&typeof SRC.install==='function'){$('mic').textContent='⬇ 下载中文离线语音（一次）';$('feedback').textContent='下载一次后，声音只在本机处理。';micAsked=false;micReady='install';return false}
micOff();return false}
/* Which of the six commands did the recogniser hear? It often returns homophones or longer phrases (尚/夏/做/有/非/婷, 向上飞, 左边, 停下来). Priority: 停, then 上下左右, then 飞 (so 向上飞 = 上 and 停下来 = 停). */
const SOUND={'上':'上尚商赏伤','下':'下夏吓','左':'左做坐作','右':'右有又油友','飞':'飞非费肥','停':'停婷庭挺'};
function cmd(s){s=(s||'').replace(/[\s，。！？、,.!?]/g,'');if(!s)return null;const has=k=>[...SOUND[k]].some(ch=>s.includes(ch));
for(const k of ['停','上','下','左','右','飞'])if(has(k))return k;return null}
$('mic').onclick=async()=>{
if(micReady==='install'){$('mic').disabled=true;let ok=false;try{ok=await SRC.install({langs:['zh-CN'],processLocally:true})}catch(e){}$('mic').disabled=false;if(ok){micReady=true;micAsked=true;$('mic').textContent='🎤 声音回答';$('feedback').textContent='好了，再点一下麦克风开始说。'}else micOff();return}
if(!active||!task){$('feedback').textContent='先点“开始 / 重玩”，再点麦克风说话。';return}
if(recognition){try{recognition.abort()}catch(e){}recognition=null;$('mic').classList.remove('rec');return}
if(micReady!==true&&!(await micCheck()))return;
try{if('speechSynthesis' in window)speechSynthesis.cancel()}catch(e){}
try{if(player)player.pause()}catch(e){}   /* the dragon's own voice must not be heard by the microphone */
let r,got=false;
try{r=recognition=new SRC();r.lang='zh-CN';if(!cloudMode)r.processLocally=true;if(!cloudMode&&r.processLocally!==true){recognition=null;$('feedback').textContent='这个浏览器不能保证声音留在本机，请使用按钮。';return}
r.interimResults=false;r.maxAlternatives=5;r.continuous=false}catch(e){recognition=null;$('feedback').textContent='请使用按钮。';return}
const want=task[0],done=()=>{$('mic').classList.remove('rec');$('mic').textContent='🎤 声音回答';if(recognition===r)recognition=null;clearTimeout(tm)};
r.onresult=e=>{got=true;const alts=[...e.results[0]].map(a=>a.transcript),found=alts.map(cmd).filter(Boolean);
 if(found.includes(want)&&active&&task&&task[0]===want)answer(want,'voice');
 else if(found.length){const w=words.find(w=>w[0]===found[0]);$('feedback').textContent='我听到“'+w[3]+'”。这一关要说“'+task[3]+'”，再试一次。'}
 else $('feedback').textContent='没听清（听到：'+(alts[0]||'…')+'）。请再说一次，或点按钮。'};
r.onerror=e=>{got=true;const k=e.error;$('feedback').textContent=k==='no-speech'?'没听到声音，靠近一点再说，或点按钮。':k==='not-allowed'||k==='service-not-allowed'?'麦克风没有打开：请在浏览器里允许“麦克风”后刷新。':k==='audio-capture'?'没有收到麦克风的声音，请检查麦克风。':k==='language-not-supported'?'这台设备没有中文语音包。':k==='aborted'?'':'没听清，请再试一次或点按钮。'};
r.onend=()=>{const was=got;done();if(!was&&!$('feedback').textContent.startsWith('我听到'))$('feedback').textContent='没听到声音，靠近一点再说，或点按钮。'};
let tm=setTimeout(()=>{try{r.stop()}catch(e){}},8000);
try{r.start();$('mic').classList.add('rec');$('mic').textContent='🎧 请说：'+task[3];$('feedback').textContent='🎧 请说“'+task[3]+'”'+(cloudMode?'（在线识别）':'（声音只在本机处理）')}catch(e){done();$('feedback').textContent='不能打开麦克风，请用按钮。'}
};
function ellipse(x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
function star(x,y,r){g.beginPath();for(let i=0;i<10;i++){let a=i*Math.PI/5-Math.PI/2,k=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k)}g.closePath();g.fillStyle='#ffdc55';g.fill();g.strokeStyle='#e9a12e';g.lineWidth=2;g.stroke()}
const ROUTES={meadow:['#56b9ec','#e7f8d8','#ffe6a0','#62b56a','#28865b','#ffffffb8'],sea:['#3aa6e8','#bfeaf5','#fff0b0','#f1d89a','#2a9cb8','#ffffffd0'],night:['#0e1b4d','#4a5fa8','#f4f0d0','#2b3f78','#1b2a5c','#9fb2ff44']};
let obs=[],nextObs=0,bonk=0,dest=[760,160],routeSeed=0;
function spawnObs(t,rt){const k=rt==='sea'?['balloon','cloud'][Math.random()*2|0]:rt==='night'?['comet','bat'][Math.random()*2|0]:['bird','balloon'][Math.random()*2|0];obs.push({k,x:1020,y:60+Math.random()*290,vx:-(1.6+Math.random()*1.4),ph:Math.random()*6,hit:false})}
function drawObs(o,t){g.save();g.translate(o.x,o.y);const w=Math.sin(t/200+o.ph);
 if(o.k==='bird'){g.strokeStyle='#3b2f2f';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(-18,w*6);g.quadraticCurveTo(-9,-10-w*6,0,0);g.quadraticCurveTo(9,-10-w*6,18,w*6);g.stroke()}
 else if(o.k==='balloon'){ellipse(0,0,22,27,'#ff6b6b');ellipse(-7,-9,6,9,'#ffb3b3');g.strokeStyle='#7a5a3a';g.lineWidth=2;g.beginPath();g.moveTo(-8,24);g.lineTo(-6,42);g.moveTo(8,24);g.lineTo(6,42);g.stroke();g.fillStyle='#b5783e';g.fillRect(-9,42,18,11)}
 else if(o.k==='cloud'){ellipse(0,0,40,18,'#5a6a80');ellipse(-18,-12,22,19,'#6b7b92');ellipse(14,-14,24,20,'#6b7b92');g.fillStyle='#ffe066';g.beginPath();g.moveTo(-2,16);g.lineTo(6,30);g.lineTo(0,30);g.lineTo(8,44);g.lineTo(-10,26);g.lineTo(-3,26);g.closePath();g.fill()}
 else if(o.k==='comet'){const gr=g.createLinearGradient(0,0,70,0);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#fff0');g.fillStyle=gr;g.beginPath();g.moveTo(0,-8);g.lineTo(70,0);g.lineTo(0,8);g.fill();ellipse(0,0,10,10,'#fff6c0')}
 else{ellipse(0,0,9,8,'#2a2144');g.fillStyle='#2a2144';g.beginPath();g.moveTo(-6,0);g.quadraticCurveTo(-26,-14-w*8,-34,2);g.quadraticCurveTo(-20,-2,-8,6);g.moveTo(6,0);g.quadraticCurveTo(26,-14-w*8,34,2);g.quadraticCurveTo(20,-2,8,6);g.fill();ellipse(-3,-2,2,2,'#ffdc55');ellipse(3,-2,2,2,'#ffdc55')}
 g.restore()}
function draw(t){const rt=$('route').value,R=ROUTES[rt]||ROUTES.meadow;let sky=g.createLinearGradient(0,0,0,420);sky.addColorStop(0,R[0]);sky.addColorStop(1,R[1]);g.fillStyle=sky;g.fillRect(0,0,960,420);
if(rt==='night'){for(let i=0;i<40;i++){const sx=(i*97)%960,sy=(i*53)%300,tw=.5+.5*Math.sin(t/400+i);g.globalAlpha=.4+.6*tw;ellipse(sx,sy,1.6,1.6,'#fff')}g.globalAlpha=1}
ellipse(840,60,rt==='night'?30:40,rt==='night'?30:40,R[2]);
/* far hills (parallax) */g.fillStyle=R[4]+'55';g.beginPath();g.moveTo(0,420);for(let i=0;i<=12;i++){const hx=i*80-((t*.01)%160);g.lineTo(hx,300-Math.abs(Math.sin(i*1.7))*70)}g.lineTo(1040,420);g.closePath();g.fill();
if(rt==='sea'){g.fillStyle='#2a9cb8aa';g.fillRect(0,372,960,48);for(let i=0;i<12;i++){const wx=(i*90-(t*.04)%90),wy=385+(i%3)*12;g.strokeStyle='#ffffffaa';g.lineWidth=2;g.beginPath();g.moveTo(wx,wy);g.quadraticCurveTo(wx+12,wy-6,wx+24,wy);g.stroke()}}
for(let i=0;i<7;i++){let a=(i*167+t*.012)%1100-70,b=45+i%3*45;ellipse(a,b,65,19,R[5]);ellipse(a-15,b-17,28,26,R[5]);ellipse(a+20,b-12,30,24,R[5])}for(let i=0;i<5;i++){let a=70+i*210,b=350-i%2*65;g.fillStyle=rt==='night'?'#4a4468':'#997d63';g.beginPath();g.moveTo(a-90,b);g.lineTo(a+90,b);g.lineTo(a+20,b+85);g.lineTo(a-35,b+75);g.closePath();g.fill();ellipse(a,b,94,23,R[3]);for(let j=0;j<3;j++){let q=a-50+j*48;g.fillStyle='#80563a';g.fillRect(q-4,b-55,8,48);ellipse(q,b-57,24,32,R[4]);ellipse(q-8,b-65,14,19,'#75c66b')}}x+=(tx-x)*.07;y+=(ty-y)*.07;g.save();g.translate(x,y+Math.sin(t/180)*5);g.scale(1.15,1.15);g.fillStyle='#288e68';g.beginPath();g.moveTo(-15,12);g.quadraticCurveTo(-85,30,-75,-15);g.quadraticCurveTo(-45,10,-15,-5);g.fill();g.save();g.rotate(Math.sin(t/100)*.23);g.fillStyle='#f4bb61';g.beginPath();g.moveTo(-8,0);g.quadraticCurveTo(-65,-85,12,-47);g.lineTo(20,0);g.fill();g.restore();ellipse(0,8,35,25,'#49b77b');ellipse(10,16,22,16,'#ffe1a0');ellipse(30,-15,30,29,'#59c88a');ellipse(49,0,20,13,'#83d8a0');ellipse(38,-20,10,13,'white');ellipse(41,-20,5,8,'#173d39');ellipse(43,-23,2,3,'white');ellipse(58,-2,3,3,'#25684d');g.fillStyle='#f9c36a';g.beginPath();g.moveTo(12,-35);g.lineTo(15,-55);g.lineTo(27,-39);g.lineTo(39,-55);g.lineTo(45,-36);g.fill();g.strokeStyle='#25684d';g.beginPath();g.arc(47,1,9,0,Math.PI*.8);g.stroke();ellipse(-12,31,12,7,'#278a60');g.restore();if(active&&t>nextObs){nextObs=t+2600+Math.random()*1800;if(obs.length<4)spawnObs(t,rt)}
for(const o of obs){o.x+=o.vx;drawObs(o,t);if(!o.hit&&Math.hypot(o.x-x,o.y-y)<52){o.hit=true;bonk=t;for(let i=0;i<6;i++)particles.push({x:o.x,y:o.y,vx:(Math.random()-.5)*5,vy:(Math.random()-.5)*5,l:.7})}}
obs=obs.filter(o=>o.x>-90);
if(bonk&&t-bonk<350){g.save();g.translate(x,y);g.globalAlpha=1-(t-bonk)/350;g.fillStyle='#ffdc55';g.font='bold 26px system-ui';g.fillText('哎呀!',-20,-58);g.restore()}
if(active&&task){dest=task[0]==='上'?[x,95]:task[0]==='下'?[x,315]:task[0]==='左'?[110,y]:task[0]==='右'?[650,y]:task[0]==='飞'?[480,125]:[x,y];if($('mode').value==='learn')star(dest[0],dest[1]+(task[0]==='停'?-70:0)+Math.sin(t/300)*8,28);else star(760,160+Math.sin(t/300)*12,28)}
particles=particles.filter(p=>p.l>0);for(let p of particles){p.x+=p.vx;p.y+=p.vy;p.l-=.018;g.globalAlpha=Math.max(0,p.l);star(p.x,p.y,7)}g.globalAlpha=1;if(audio&&+$('music').value&&t-lastMusic>650){lastMusic=t;tone([262,330,392,330][Math.floor(t/650)%4],+$('music').value*.35)}}let lastF=0;function loop(t){if(LIGHT)return;if(!document.hidden&&t-lastF>=33){lastF=t;draw(t)}else if(document.hidden){}requestAnimationFrame(loop)}if(!LIGHT)requestAnimationFrame(loop);
