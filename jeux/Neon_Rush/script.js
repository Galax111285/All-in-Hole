(() => {
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
const W=900,H=560;
let state='menu',score=0,best=Number(localStorage.getItem('neonRushBest')||0),level=1,lives=3;
let player,orbs=[],enemies=[],particles=[],stars=[],keys={},last=0,spawnTimer=0,orbTimer=0,shake=0,sound=true,audioCtx=null;
$('bestTop').textContent=String(best).padStart(5,'0');
for(let i=0;i<100;i++)stars.push({x:Math.random()*W,y:Math.random()*H,z:.3+Math.random()*.8,r:Math.random()*1.5});
function beep(freq=440,dur=.08,type='sine',vol=.025){if(!sound)return;try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();let o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+dur);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+dur)}catch(e){}}
function reset(){score=0;level=1;lives=3;player={x:W/2,y:H*.78,r:13,vx:0,vy:0,inv:0};orbs=[];enemies=[];particles=[];spawnTimer=1;orbTimer=.4;updateHud()}
function updateHud(){$('score').textContent=String(score).padStart(5,'0');$('level').textContent=String(level).padStart(2,'0');$('hearts').textContent=Array.from({length:3},(_,i)=>i<lives?'◆':'◇').join(' ')}
function start(){reset();$('intro').classList.add('hidden');$('gameWrap').classList.remove('hidden');$('overOverlay').classList.add('hidden');$('pauseOverlay').classList.add('hidden');state='playing';last=performance.now();requestAnimationFrame(loop);beep(520,.12)}
function menu() {state='menu';$('gameWrap').classList.add('hidden');$('intro').classList.remove('hidden')}
function pause(){if(state==='playing'){state='paused';$('pauseOverlay').classList.remove('hidden')}else if(state==='paused'){state='playing';$('pauseOverlay').classList.add('hidden');last=performance.now();requestAnimationFrame(loop)}}
function gameOver(){state='over';let isRecord=score>best;if(isRecord){best=score;localStorage.setItem('neonRushBest',best);$('bestTop').textContent=String(best).padStart(5,'0')}$('finalScore').textContent=score;$('recordLine').textContent=isRecord?'✦ NOUVEAU RECORD !':'Record à battre : '+best;$('overOverlay').classList.remove('hidden');beep(125,.4,'sawtooth',.04)}
function burst(x,y,color,n=12){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,s=40+Math.random()*180;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.45+Math.random()*.45,max:.9,color,r:1+Math.random()*3})}}
function spawnEnemy(){let edge=Math.floor(Math.random()*3),x=edge===0?Math.random()*W:edge===1?-20:W+20,y=edge===0?-20:Math.random()*H*.48;let dx=player.x-x,dy=player.y-y,d=Math.hypot(dx,dy)||1;let speed=65+level*9+Math.random()*22;enemies.push({x,y,r:12+Math.random()*5,vx:dx/d*speed,vy:dy/d*speed,spin:Math.random()*6})}
function spawnOrb(){orbs.push({x:35+Math.random()*(W-70),y:45+Math.random()*(H-90),r:8,p:Math.random()*6})}
function hit(){if(player.inv>0)return;lives--;player.inv=1.25;shake=12;burst(player.x,player.y,'#ff5eae',25);beep(90,.2,'square',.05);updateHud();if(lives<=0)gameOver()}
function update(dt){if(state!=='playing')return;level=1+Math.floor(score/120);spawnTimer-=dt;orbTimer-=dt;if(spawnTimer<=0){spawnEnemy();spawnTimer=Math.max(.35,1.35-level*.09)}if(orbTimer<=0){spawnOrb();orbTimer=1.1+Math.random()*1.1}
let ax=0,ay=0;if(keys.ArrowLeft||keys.KeyA||keys.KeyQ)ax--;if(keys.ArrowRight||keys.KeyD)ax++;if(keys.ArrowUp||keys.KeyW||keys.KeyZ)ay--;if(keys.ArrowDown||keys.KeyS)ay++;
let len=Math.hypot(ax,ay)||1;ax/=len;ay/=len;let speed=260;player.vx+=(ax*speed-player.vx)*Math.min(1,dt*10);player.vy+=(ay*speed-player.vy)*Math.min(1,dt*10);player.x=Math.max(18,Math.min(W-18,player.x+player.vx*dt));player.y=Math.max(18,Math.min(H-18,player.y+player.vy*dt));if(player.inv>0)player.inv-=dt;
for(let e of enemies){e.x+=e.vx*dt;e.y+=e.vy*dt;e.spin+=dt*3;let dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy);if(d<e.r+player.r-2){hit();let n=d||1;e.x-=dx/n*20;e.y-=dy/n*20}}
enemies=enemies.filter(e=>e.x>-60&&e.x<W+60&&e.y>-60&&e.y<H+60);
for(let o of orbs){o.p+=dt*4;if(Math.hypot(player.x-o.x,player.y-o.y)<player.r+o.r+5){score+=10;burst(o.x,o.y,'#62f5e6',12);o.got=true;beep(720+Math.random()*250,.07,'sine',.025);updateHud()}}orbs=orbs.filter(o=>!o.got);
for(let p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.08,dt);p.vy*=Math.pow(.08,dt);p.life-=dt}particles=particles.filter(p=>p.life>0);
for(let s of stars){s.y+=s.z*12*dt;if(s.y>H){s.y=0;s.x=Math.random()*W}}
shake=Math.max(0,shake-dt*35)}
function draw(){ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);ctx.fillStyle='#080e20';ctx.fillRect(0,0,W,H);
let g=ctx.createRadialGradient(W/2,H/2,20,W/2,H/2,550);g.addColorStop(0,'#14223a');g.addColorStop(1,'#080e20');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
ctx.strokeStyle='#62f5e60d';ctx.lineWidth=1;for(let x=0;x<W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}for(let y=0;y<H;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
for(let s of stars){ctx.fillStyle=`rgba(180,230,255,${.2+s.z*.45})`;ctx.fillRect(s.x,s.y,s.r,s.r)}
// perimeter
ctx.strokeStyle='#62f5e633';ctx.lineWidth=2;ctx.strokeRect(12,12,W-24,H-24);
for(let o of orbs){let pulse=1+Math.sin(o.p)*.18;ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.p*.3);ctx.shadowBlur=22;ctx.shadowColor='#62f5e6';ctx.fillStyle='#62f5e6';ctx.beginPath();ctx.moveTo(0,-o.r*pulse);ctx.lineTo(o.r*.55,0);ctx.lineTo(0,o.r*pulse);ctx.lineTo(-o.r*.55,0);ctx.closePath();ctx.fill();ctx.restore()}
for(let e of enemies){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.spin);ctx.shadowBlur=22;ctx.shadowColor='#ff5eae';ctx.strokeStyle='#ff5eae';ctx.lineWidth=2;ctx.fillStyle='#35152f';ctx.beginPath();for(let i=0;i<8;i++){let a=i*Math.PI/4,r=i%2?e.r*.68:e.r;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.fillRect(-3,-2,6,4);ctx.restore()}
for(let p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.shadowBlur=12;ctx.shadowColor=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
if(player){ctx.save();ctx.translate(player.x,player.y);if(player.inv>0&&Math.floor(player.inv*12)%2===0)ctx.globalAlpha=.35;ctx.shadowBlur=30;ctx.shadowColor='#62f5e6';ctx.fillStyle='#62f5e6';ctx.beginPath();ctx.arc(0,0,player.r,0,Math.PI*2);ctx.fill();ctx.fillStyle='#eaffff';ctx.beginPath();ctx.arc(-4,-4,4,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#62f5e6';ctx.globalAlpha=.45;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,player.r+8+Math.sin(performance.now()/120)*2,0,Math.PI*2);ctx.stroke();ctx.restore()}
ctx.restore();if(state==='playing'){ctx.fillStyle='#ffffff55';ctx.font='11px monospace';ctx.fillText('✦ +10',28,H-25)}}
function loop(t){if(state!=='playing')return;let dt=Math.min(.033,(t-last)/1000);last=t;update(dt);draw();if(state==='playing')requestAnimationFrame(loop)}
$('startBtn').addEventListener('click',start);$('againBtn').addEventListener('click',start);$('resumeBtn').addEventListener('click',pause);$('homeBtn').addEventListener('click',menu);
$('soundBtn').addEventListener('click',()=>{sound=!sound;$('soundBtn').innerHTML=sound?'♫ <span>SON ON</span>':'♫ <span>SON OFF</span>';if(sound)beep()});
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys[e.code]=true;if(e.code==='Space')pause();if(state==='menu'&&e.code==='Enter')start()});
window.addEventListener('keyup',e=>keys[e.code]=false);
document.querySelectorAll('[data-dir]').forEach(b=>{let map={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'},code=map[b.dataset.dir];b.addEventListener('pointerdown',e=>{e.preventDefault();keys[code]=true});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys[code]=false))});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')pause()});
draw();
})();