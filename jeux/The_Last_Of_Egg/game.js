const menu=document.getElementById('menu'), gameScreen=document.getElementById('gameScreen');
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const message=document.getElementById('message'),statusEl=document.getElementById('status');
const buttons=[...document.querySelectorAll('.egg-button')];
buttons.forEach(btn=>{
  let timer;
  btn.addEventListener('mouseenter',()=>{btn.classList.add('cracked');clearTimeout(timer)});
  btn.addEventListener('mouseleave',()=>{timer=setTimeout(()=>btn.classList.remove('cracked'),120)});
});
document.getElementById('playBtn').onclick=startGame;
document.getElementById('controlsBtn').onclick=()=>document.getElementById('controlsPanel').classList.remove('hidden');
document.getElementById('closeControls').onclick=()=>document.getElementById('controlsPanel').classList.add('hidden');
document.getElementById('backBtn').onclick=()=>{gameScreen.classList.add('hidden');menu.classList.remove('hidden');};
let keys={},running=false,dead=false,won=false,last=0,camera=0;
const worldW=2500, floorY=460;
let player, platforms, hazards, goal, particles=[];
function reset(){
  player={x:90,y:350,vx:0,vy:0,w:34,h:48,angle:0,ground:false,wasGround:false,anim:0,alive:true};
  platforms=[
    {x:0,y:460,w:460,h:100},{x:535,y:410,w:150,h:24},{x:755,y:350,w:130,h:24},
    {x:960,y:405,w:210,h:24},{x:1260,y:350,w:150,h:24},{x:1480,y:420,w:210,h:24},
    {x:1770,y:365,w:150,h:24},{x:2010,y:420,w:490,h:100}
  ];
  hazards=[{x:470,y:460,w:65,h:80},{x:900,y:460,w:55,h:80},{x:1190,y:460,w:65,h:80},{x:1710,y:460,w:55,h:80}];
  goal={x:2320,y:330,w:42,h:90};particles=[];camera=0;dead=false;won=false;
  message.classList.add('hidden');statusEl.textContent='EN ROUTE';
}
function startGame(){menu.classList.add('hidden');gameScreen.classList.remove('hidden');reset();running=true;last=performance.now();requestAnimationFrame(loop)}
function die(){if(dead||won)return;dead=true;statusEl.textContent='COQUILLE BRISÉE';message.innerHTML='CRAC !<br><small>Ton œuf a rencontré le sol un peu trop fort.</small><br><br><small>Appuie sur R pour réessayer</small>';message.classList.remove('hidden');for(let i=0;i<14;i++)particles.push({x:player.x+17,y:player.y+20,vx:(Math.random()-.5)*5,vy:-Math.random()*5-1,life:50,color:i%2?'#eee0bd':'#d99b37'});}
function win(){won=true;statusEl.textContent='NIVEAU TERMINÉ';message.innerHTML='BIEN JOUÉ !<br><small>Un œuf de moins dans le panier du destin.</small><br><br><small>Appuie sur R pour rejouer</small>';message.classList.remove('hidden');}
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight',' ','ArrowUp'].includes(e.key))e.preventDefault();keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='r'&&running)reset();});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function drawBackground(){
  rect(0,0,960,540,'#283f40');
  // brume et ciel en bandes pixelisées
  for(let i=0;i<6;i++)rect(0,70+i*48,960,18,'rgba(177,174,132,.025)');
  // skyline
  for(let i=0;i<11;i++){let x=i*115-(camera*.22%115);let h=100+(i*47%130);rect(x,300-h,75,h,'#203332');rect(x+10,310-h,12,16,'#7b8063');rect(x+40,330-h,12,16,'#7b8063');rect(x+19,300-h,42,8,'#172a2a');}
  // silhouettes d'arbres
  for(let i=0;i<8;i++){let x=i*160-(camera*.4%160);rect(x+15,330,9,130,'#29382c');rect(x-8,320,58,18,'#354a36');rect(x+3,295,38,22,'#3b5139');}
  // nuages
  for(let i=0;i<4;i++){let x=(i*280-camera*.12)%1100;rect(x,90+i%2*35,70,12,'#405554');rect(x+18,78+i%2*35,38,12,'#405554');}
}
function drawWorld(){
  ctx.save();ctx.translate(-camera,0);
  // terrain et plateformes
  platforms.forEach(p=>{rect(p.x,p.y,p.w,p.h,'#4b4939');rect(p.x,p.y,p.w,8,'#788052');for(let x=p.x+8;x<p.x+p.w-5;x+=28){rect(x,p.y+18,12,5,'#393b30');rect(x+8,p.y+35,5,8,'#62583e');}});
  hazards.forEach(h=>{rect(h.x,h.y,h.w,h.h,'#17201d');for(let x=h.x;x<h.x+h.w;x+=16){rect(x,h.y,8,7,'#a4a06a');}});
  // débris, herbes, panneau
  for(let i=0;i<24;i++){let x=120+i*96;rect(x,445-(i%3)*7,18,6,'#626044');rect(x+6,436-(i%3)*7,4,10,'#61704a');}
  // porte de sortie
  rect(goal.x,goal.y,goal.w,goal.h,'#4a3328');rect(goal.x+7,goal.y+8,28,goal.h-8,'#9b7545');rect(goal.x+13,goal.y+15,16,24,'#e1ba62');rect(goal.x+29,goal.y+53,4,4,'#28251e');
  // personnage œuf avec jambes
  drawEgg();
  ctx.restore();
}
function drawEgg(){
  let p=player,x=p.x,y=p.y;
  // ombre
  rect(x-3,y+47,40,5,'#17211d88');
  // jambes animées
  let swing=p.ground?Math.sin(p.anim)*5:0;
  rect(x+8,y+37,7,10,'#d7ad72');rect(x+23,y+37,7,10,'#d7ad72');
  rect(x+5+swing,y+45,12,5,'#514239');rect(x+22-swing,y+45,12,5,'#514239');
  ctx.save();ctx.translate(x+17,y+24);ctx.rotate(p.angle);
  // coquille
  ctx.fillStyle='#f0e5c7';ctx.strokeStyle='#a99a78';ctx.lineWidth=3;
  ctx.beginPath();ctx.ellipse(0,0,16,23,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  // reflet
  rect(-9,-12,4,9,'#fff7df');
  // yeux
  rect(-7,-3,4,6,'#282a27');rect(5,-3,4,6,'#282a27');
  rect(-6,-4,2,2,'#fff');rect(6,-4,2,2,'#fff');
  // bouche
  rect(-2,8,5,2,'#a96b55');
  ctx.restore();
}
function update(dt){
 if(dead||won)return;
 let p=player,dir=(keys['arrowright']||keys['d']?1:0)-(keys['arrowleft']||keys['a']?1:0);
 p.vx+=dir*.55*dt;p.vx*=Math.pow(p.ground?.78:.96,dt);p.vx=Math.max(-4.4,Math.min(4.4,p.vx));
 if((keys[' ']||keys['arrowup']||keys['w'])&&p.ground){p.vy=-10.8;p.ground=false;}
 // lévitation : maintenir espace en l'air freine fortement la chute, mais ne permet pas de voler indéfiniment
 if((keys[' ']||keys['arrowup']||keys['w'])&&!p.ground&&p.vy>0)p.vy-=.34*dt;
 p.vy+=.48*dt;p.vy=Math.min(p.vy,11);
 p.x+=p.vx*dt;p.y+=p.vy*dt;
 p.x=Math.max(0,Math.min(worldW-p.w,p.x));
 p.ground=false;
 for(let pl of platforms){
   if(p.x+p.w>pl.x&&p.x<pl.x+pl.w&&p.y+p.h>=pl.y&&p.y+p.h-p.vy*dt<=pl.y&&p.vy>=0){
     let impact=p.vy;p.y=pl.y-p.h;p.vy=0;p.ground=true;
     // orientation: une rotation excessive indique qu'il tombe sur la tête
     if(Math.abs(p.angle)>1.05||impact>14){die();return;}
   }
 }
 // basculement physique et petite oscillation
 if(!p.ground)p.angle+=p.vx*.008*dt+(p.vy>2?.012*dt:0);
 else{p.angle*=Math.pow(.72,dt);p.anim+=Math.abs(p.vx)*.13*dt;}
 if(p.y>600){die();return;}
 for(let h of hazards){if(p.x+p.w>h.x&&p.x<h.x+h.w&&p.y+p.h>h.y){die();return;}}
 if(p.x+p.w>goal.x&&p.x<goal.x+goal.w&&p.y+p.h>goal.y)win();
 camera=Math.max(0,Math.min(worldW-960,p.x-330));
}
function draw(){
 drawBackground();drawWorld();
 // particules de coquille
 particles.forEach(a=>{rect(a.x-camera,a.y,4,4,a.color);a.x+=a.vx;a.y+=a.vy;a.vy+=.18;a.life--;});
 particles=particles.filter(a=>a.life>0);
}
function loop(t){if(!running)return;let dt=Math.min(2,(t-last)/16.67);last=t;update(dt);draw();requestAnimationFrame(loop);}
reset();