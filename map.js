// Legenda hanya penyakit yang tampil di peta, supaya tidak memanjang
function legend(src=current()){
 let seen=page===2&&filter>=0?[filter]:[...new Set(Object.values(src?.obs||{}).flatMap(o=>o.s===2?o.d:[]))]
 seen.sort((a,b)=>diseases[a].note-diseases[b].note||a-b)
 return '<div class="legend">'+seen.map(i=>'<span><i style="'+paint([i])+'"></i>'+esc(short(diseases[i].name))+'</span>').join('')+labels.map((l,i)=>i===2?'':'<span><i class="s'+i+'">'+marks[i]+'</i>'+l+'</span>').join('')+'</div>'
}
function mapHTML(manual,src){
 return '<div class="map'+(page===2?' tall':'')+'"><canvas class="'+(manual?'manual':'')+'"></canvas>'+(manual?'<button class="icon whole-btn" onclick="setFull(!full)"></button>':'')+'</div>'+
 (manual?'<div class="line zoom"><div><b id="scale"></b><small id="hint"></small></div><button class="icon" aria-label="Tampilkan seluruh peta" onclick="zoomBy(0)">⤢</button><button class="icon" aria-label="Perkecil" onclick="zoomBy(.5)">−</button><button class="icon primary" aria-label="Perbesar" onclick="zoomBy(2)">+</button></div>':'')+
 legend(src)+(manual?'':'<small>A kiri · B kanan menghadap belakang. Denah relatif, tidak berskala.</small>')
}
let drawMap,zoomBy,observer,full=false
// Peta SIM-02 memenuhi layar; bilah browser ikut disembunyikan bila didukung (iPhone tidak)
function setFull(on){
 full=on;app.classList.toggle('whole',on);document.documentElement.classList.toggle('locked',on)
 let b=$('.whole-btn')
 if(b){b.textContent=on?'✕':'⛶';b.setAttribute('aria-label',on?'Keluar dari layar penuh':'Peta layar penuh')}
 if(on&&!document.fullscreenElement)document.documentElement.requestFullscreen?.()?.catch(()=>{})
 else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
}
document.addEventListener('fullscreenchange',()=>{if(full&&!document.fullscreenElement)setFull(false)})
function mountMap(g,source,mode,c=configs[gh]){
 observer?.disconnect()
 const el=$('#app canvas'),ctx=el.getContext('2d'),manual=mode==='manual'
 let W,H,fit,z=1,x=0,y=0,scale,sx,sy,frame,ratio=Math.min(3,devicePixelRatio)
 // Tanaman bisa diketuk mulai zoom 4x, atau lebih awal bila selnya sudah besar
 const ready=()=>z>=3.95||scale*g.cell>=44
 function limit(v,size,total){return size>=total?(size-total)/2:Math.min(0,Math.max(size-total,v))}
 function draw(){
  frame=null
  if(!el.isConnected)return
  const d=g.cell,base=g.base,extra=g.rows.some(r=>r.reverse)?11:0
  if(manual){
   scale=sx=sy=fit*z;x=limit(x,W,g.width*sx);y=limit(y,H,g.height*sy)
  }else{
   // Ikhtisar direntangkan mengisi lebar layar agar baris mudah diketuk
   const top=44,room=H-top-38-extra
   sx=W/g.width;sy=room/g.h;sx=Math.min(sx,sy*4);sy=Math.min(sy,sx*4)
   x=(W-g.width*sx)/2;y=top-(base-g.h)*sy+(room-g.h*sy)/2
  }
  const X=v=>x+v*sx,Y=v=>y+v*sy,by=Y(base),ty=Y(base-g.h)
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H)
  function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  // Label berukuran piksel layar; pilih versi terpanjang yang muat
  function title(list,u,v,size,max=W,color='#25493d',edge=false){
   ctx.fillStyle=color;ctx.font='bold '+size+'px Arial';ctx.textAlign='center'
   let txt=[].concat(list).find(s=>ctx.measureText(s).width<=max)
   if(txt&&edge){ctx.strokeStyle='#000a';ctx.lineWidth=Math.max(2,size*.16);ctx.lineJoin='round';ctx.strokeText(txt,u,v)}
   if(txt)ctx.fillText(txt,u,v)
  }
  const counts=(g.rows[0].w+c.space)*sx>=17,low=((g.rows[0].w+c.space)*sx>=13?17:5)+extra
  title('SISI BELAKANG GH',X(g.width/2),ty-(counts?28:15),11)
  const door=X(g.width*c.door/100)
  rect(door-14,by+low,28,3,'#17684a')
  title('PINTU UTAMA',Math.max(X(0)+42,Math.min(X(g.width)-42,door)),by+low+14,11)
  for(let b of g.beds){
   rect(X(b.x-2),Y(base-b.length),(b.width+4)*sx,b.length*sy,'#c4d5ca')
   title([b.bed,'B'+ +b.bed.slice(4)],X(b.x+b.width/2),ty-(counts?15:3),11,(b.width+c.gap)*sx-3)
   if(b!==g.beds.at(-1)&&c.gap*sx>=12){
    ctx.save();ctx.translate(X(b.x+b.width+c.gap/2),Y(base-g.h/2));ctx.rotate(-Math.PI/2);title('LORONG',0,3,9);ctx.restore()
   }
  }
  let s=manual?current():source,pad1=Math.min(.6,d*sx*.04)
  for(let r of g.rows){
   let mid=X(r.x+r.w/2),max=(r.w+c.space)*sx
   title([r.id,r.id.replace(/^R/,'')],mid,by+12,11,max)
   title(r.reverse?'001':pad(r.n,3),mid,Y(base-r.len)-3,10,max)
   if(r.reverse)title(pad(r.n,3),mid,by+23,10,max)
   for(let p of r.items){
    let u=X(p.x),v=Y(base-p.y-d),w=d*sx,h=d*sy
    if(u>W||u+w<0||v>H||v+h<0)continue
    let o=s?.obs[p.id],k=o?.s||0
    if(mode==='report'&&filter>=0&&k===2&&!o.d.includes(filter))k=0
    let tints=k===2?(mode==='report'&&filter>=0?[filter]:o.d).map(i=>diseases[i].color):[]
    if(!tints.length)tints=[colors[k]]
    tints.forEach((c,i)=>rect(u+pad1+i*(w-2*pad1)/tints.length,v+pad1,(w-2*pad1)/tints.length,h-2*pad1,c))
    if(manual&&(w>=26||ready())){
     let ink=k>0&&k<4?'white':'#163d32'
     if(w>=40)title([r.id+'·'+pad(p.j,3),pad(p.j,3)],u+w/2,v+h*.3,Math.min(13,w*.2),w-3,ink,k===2)
     title([p.slot+' '+marks[k],p.slot],u+w/2,v+h*(w>=40?.76:w>=26?.65:.76),w>=26?Math.min(26,w*.4):Math.max(10,w*.55),w-1,ink,k===2)
    }
    if(selected===p){ctx.lineWidth=6;ctx.strokeStyle='white';ctx.strokeRect(u,v,w,h);ctx.lineWidth=3;ctx.strokeStyle='#1665db';ctx.strokeRect(u,v,w,h)}
   }
  }
  if(manual){
   $('#scale').textContent=z.toFixed(1)+'×'
   let near=g.rows.reduce((a,r)=>Math.abs(X(r.x+r.w/2)-W/2)<Math.abs(X(a.x+a.w/2)-W/2)?r:a)
   let j=Math.max(1,Math.min(near.n,Math.floor((base-(H/2-y)/sy-near.offset)/near.pitch)+1))
   $('#hint').textContent=!ready()?'Perbesar peta untuk memilih tanaman':'Sekitar '+near.id+' · '+pad(near.reverse?near.n+1-j:j,3)+' — ketuk A atau B'
  }
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
 function size(){
  // Pertahankan titik tengah saat ukuran peta berubah
  let cx=scale&&(W/2-x)/scale,cy=scale&&(H/2-y)/scale
  W=el.clientWidth;H=el.clientHeight;el.width=W*ratio;el.height=H*ratio
  fit=Math.min(W/g.width,H/g.height)
  if(manual&&scale){x=W/2-cx*fit*z;y=H/2-cy*fit*z}
  draw()
 }
 drawMap=draw;size();observer=new ResizeObserver(size);observer.observe(el)
 const point=e=>{let b=el.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
 if(mode==='guided')el.onclick=e=>{
  let u=(point(e)[0]-x)/sx,off=g.rows.map(r=>Math.abs(u-r.x-r.w/2)),best=Math.min(...off)
  if(best<=(g.cell*c.slots+c.gap)/2)openRow(off.indexOf(best))
 }
 if(!manual)return
 function zoom(k,u=W/2,v=H/2){
  let n=Math.max(1,Math.min(Math.max(24,8/fit),z*k))
  x=u-(u-x)*n/z;y=v-(v-y)*n/z;z=n;schedule()
 }
 zoomBy=k=>{zoom(k);log('zoom',z)}
 el.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.002),...point(e))}
 let points=new Map(),start,moved
 function center(){
  let [a,b=a]=points.values()
  return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]
 }
 el.onpointerdown=e=>{
  if(e.button!==0)return
  el.setPointerCapture(e.pointerId);points.set(e.pointerId,point(e))
  moved=points.size>1;start=point(e)
 }
 el.onpointermove=e=>{
  if(!points.has(e.pointerId))return
  let [a,b,d]=center()
  points.set(e.pointerId,point(e))
  let [u,v,l]=center()
  if(Math.hypot(start[0]-u,start[1]-v)>5)moved=true
  if(!moved)return
  if(d&&l)zoom(l/d,a,b)
  x+=u-a;y+=v-b;schedule()
 }
 el.onpointercancel=el.onlostpointercapture=e=>{if(points.delete(e.pointerId))moved=true}
 el.onpointerup=e=>{
  if(!points.delete(e.pointerId)||points.size)return
  let [u,v]=point(e)
  if(moved||Math.hypot(start[0]-u,start[1]-v)>5){draw();log('geser/zoom',z);return}
  draw()
  if(!ready())return toast('Perbesar peta sampai 4× untuk memilih tanaman')
  let X=(u-x)/scale,Y=g.base-(v-y)/scale
  // Ambil tanaman terdekat dari jari; celah antarpolybag tetap terhitung, lorong tidak
  let i=-1,best=4
  g.plants.forEach((p,n)=>{
   let off=Math.hypot(Math.max(p.x-X,0,X-p.x-g.cell),Math.max(p.y-Y,0,Y-p.y-g.cell))
   if(off<best){best=off;i=n}
  })
  if(i>=0)tapPlant(i)
 }
}
