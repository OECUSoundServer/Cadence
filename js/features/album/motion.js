// 背景専用Canvas。画面外・非表示タブでは停止し、動き軽減設定を尊重する。
const body=document.body;
const main=body?.querySelector('main.top');
const effects=(body?.dataset.albumEffects||'').split(/\s+/).filter(e=>e&&e!=='none');
if(main&&effects.length) init();
function init(){
 const layer=document.createElement('div'); layer.className='album-motion-layer'; layer.setAttribute('aria-hidden','true');
 const canvas=document.createElement('canvas'); layer.append(canvas); main.prepend(layer);
 const ctx=canvas.getContext('2d'); if(!ctx){layer.remove();return;}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const style=getComputedStyle(body);
 const density=Number(style.getPropertyValue('--album-motion-density'))||0;
 const speed=Number(style.getPropertyValue('--album-motion-speed'))||0;
 let w=0,h=0,frame=0,visible=true,last=0,time=0,particles=[];
 function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;
  const dpr=Math.min(devicePixelRatio||1,1.5);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  const count=Math.round(Math.min(w<600?30:65,w*h/10000)*density);
  particles=Array.from({length:count},()=>({x:Math.random(),y:Math.random(),r:1+Math.random()*3,p:Math.random()*Math.PI*2}));
  draw(); sync();
 }
 function draw(){
  ctx.clearRect(0,0,w,h);
  for(const e of effects){
   if(e==='orbit'){
    ctx.strokeStyle='rgba(60,90,145,.28)';ctx.lineWidth=1;
    for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(w*.75,h*.3,Math.max(1,w*(.12+i*.07)),Math.max(1,h*(.07+i*.04)), -.5+time*.025,0,Math.PI*2);ctx.stroke();}
   }else if(e==='mist'||e==='glow'){
    for(let i=0;i<3;i++){const x=w*(.2+i*.3)+Math.sin(time*.2+i)*w*.08,y=h*(.2+i*.25),r=Math.max(1,w*.35);const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,e==='mist'?'rgba(255,255,255,.55)':'rgba(255,240,190,.65)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
   }else for(const p of particles){
    const x=(p.x*w+Math.sin(time*.35+p.p)*18+w)%w,y=(p.y*h+time*(e==='leaves'?12:2))%h;
    ctx.save();ctx.translate(x,y);
    if(e==='leaves'){ctx.rotate(p.p+time*.3);ctx.fillStyle='rgba(164,99,48,.65)';ctx.beginPath();ctx.ellipse(0,0,p.r*2.5,p.r,0,0,Math.PI*2);ctx.fill();}
    else {ctx.fillStyle=e==='stars'?`rgba(255,255,255,${.45+.45*Math.sin(time+p.p)})`:'rgba(100,80,150,.45)';if(e==='pixel')ctx.fillRect(0,0,p.r*2,p.r*2);else{ctx.beginPath();ctx.arc(0,0,p.r*.65,0,Math.PI*2);ctx.fill();}}
    ctx.restore();
   }
  }
 }
 function tick(now){frame=0;if(!visible||document.hidden||reduced.matches||!speed)return;time+=Math.min((now-last)/1000,.05)*speed;last=now;draw();frame=requestAnimationFrame(tick);}
 function sync(){if(frame)cancelAnimationFrame(frame);frame=0;if(visible&&!document.hidden&&!reduced.matches&&speed){last=performance.now();frame=requestAnimationFrame(tick);}else draw();}
 new ResizeObserver(resize).observe(canvas);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(main);
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);resize();
}
