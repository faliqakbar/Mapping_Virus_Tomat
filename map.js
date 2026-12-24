// Legenda hanya penyakit yang tampil di peta, supaya tidak memanjang
function legend(src=current()){
 let seen=page===2&&filter>=0?[filter]:[...new Set(Object.values(src?.obs||{}).flatMap(o=>o.s===2?o.d:[]))]
 seen.sort((a,b)=>diseases[a].note-diseases[b].note||a-b)
 return '<div class="legend">'+seen.map(i=>'<span><i style="'+paint([i])+'"></i>'+esc(short(diseases[i].name))+'</span>').join('')+labels.map((l,i)=>i<1||i===2?'':'<span><i class="s'+i+'">'+marks[i]+'</i>'+l+'</span>').join('')+'</div>'
}
function mapHTML(manual,src){
 return '<div class="map'+(page===2?' tall':'')+'"><canvas class="'+(manual?'manual':'')+'"></canvas>'+(manual?'<button class="icon whole-btn" onclick="setFull(!full)"></button>':'')+'</div>'+
 (manual?'<div class="line zoom"><div><b id="scale"></b><small id="hint"></small></div><button class="icon" aria-label="Tampilkan seluruh peta" onclick="zoomBy(0)">⤢</button><button class="icon" aria-label="Perkecil" onclick="zoomBy(.5)">−</button><button class="icon primary" aria-label="Perbesar" onclick="zoomBy(2)">+</button></div>':'')+
 legend(src)+(manual?'':'<small>Pintu di kanan, B1 di bawah. Tiap baris: A bawah, B atas. Denah relatif, tidak berskala.</small>')
}
let drawMap,zoomBy,observer,full=false,mapBox=null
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
 const reps=g.stack?g.rows:[...new Map(g.rows.map(r=>[r.num,r])).values()],door=doorOf(c)
 function limit(v,size,total){return size>=total?(size-total)/2:Math.min(0,Math.max(size-total,v))}
 // Peta mendatar seperti RStudio: denah tegak diputar 90°; baris tersusun tegak (B1 di bawah), pintu di kanan.
 // Koordinat dunia putar: rx = jarak dari sisi belakang, ry = g.width - posisi baris pada denah tegak.
 function draw(){
  frame=null
  if(!el.isConnected)return
  const d=g.cell,base=g.base,RW=g.height,RH=g.width,lo=base-g.h
  if(manual){
   scale=sx=sy=fit*z;x=limit(x,W,RW*sx);y=limit(y,H,RH*sy)
  }else{
   // Ikhtisar direntangkan: baris memenuhi lebar layar agar mudah diketuk
   const L=38,R=38,T=6,B=6
   sx=(W-L-R)/g.h;sy=(H-T-B)/RH;sx=Math.min(sx,sy*4);sy=Math.min(sy,sx*4)
   x=L-lo*sx+((W-L-R)-g.h*sx)/2;y=T+((H-T-B)-RH*sy)/2
  }
  const X=v=>x+v*sx,Y=v=>y+v*sy
  const rot=(vx,vy,vw,vh)=>[X(vy),Y(RH-vx-vw),vh*sx,vw*sy]
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H)
  function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  // Label berukuran piksel layar; pilih versi terpanjang yang muat
  function title(list,u,v,size,max=W,color='#25493d',edge=false){
   ctx.fillStyle=color;ctx.font='bold '+size+'px Arial';ctx.textAlign='center'
   let txt=[].concat(list).find(s=>ctx.measureText(s).width<=max)
   if(txt&&edge){ctx.strokeStyle='#000a';ctx.lineWidth=Math.max(2,size*.16);ctx.lineJoin='round';ctx.strokeText(txt,u,v)}
   if(txt)ctx.fillText(txt,u,v)
  }
  // Latar per baris dengan jarak seragam; tanpa tulisan lorong/pintu agar peta bersih
  for(let r of g.rows)rect(...rot(r.x-1.5,base-r.y0-r.len,r.w+3,r.len),'#c4d5ca')
  let s=manual?current():source,pad1=Math.min(.6,d*sx*.04)
  for(let r of g.rows)for(let p of r.items){
   let [u,v,w,h]=rot(p.x,base-p.y-d,d,d)
   if(u>W||u+w<0||v>H||v+h<0)continue
   let o=s?.obs[p.id],k=o?.s||0
   if(mode==='report'&&filter>=0&&k===2&&!o.d.includes(filter))k=0
   let tints=k===2?(mode==='report'&&filter>=0?[filter]:o.d).map(i=>diseases[i].color):[]
   if(!tints.length)tints=[colors[k]]
   tints.forEach((c,i)=>rect(u+pad1+i*(w-2*pad1)/tints.length,v+pad1,(w-2*pad1)/tints.length,h-2*pad1,c))
   if(manual&&(w>=26||ready())){
    let ink=k>1&&k<4?'white':'#163d32'
    // Kotak tanaman menampilkan nomor polybag (2 tanaman satu polybag bernomor sama); baris di atasnya bila muat
    let no=String(p.j)
    if(w>=40)title(rowName(r.id),u+w/2,v+h*.3,Math.min(13,w*.2),w-3,ink,k===2)
    title([no+(k>1?' '+marks[k]:''),no],u+w/2,v+h*(w>=40?.76:w>=26?.65:.76),w>=26?Math.min(26,w*.4):Math.max(10,w*.45),w-1,ink,k===2)
   }
   if(selected===p){ctx.lineWidth=6;ctx.strokeStyle='white';ctx.strokeRect(u,v,w,h);ctx.lineWidth=3;ctx.strokeStyle='#1665db';ctx.strokeRect(u,v,w,h)}
  }
  // Label B1, B2, … di kiri dan kanan; saat peta digeser, label menempel di tepi layar
  const size=Math.min(11,(g.rows[0].w+c.space)*sy-1),lx=Math.max(X(lo)-4,32),rx=Math.min(X(base)+4,W-32)
  if(size>=7)for(let r of reps){
   let top=Y(RH-r.x-r.w),band=r.w*sy,name='B'+r.num,ty=top+band/2+size*.36
   if(top>H||top+band<0)continue
   if(X(lo)-4<32)rect(0,top-1,34,band+2,'#ffffffe8')
   if(X(base)+4>W-32)rect(W-34,top-1,34,band+2,'#ffffffe8')
   title(name,lx-15,ty,size,30);title(name,rx+15,ty,size,30)
  }
  // Batas area tanaman di layar (dipakai juga untuk menggeser pintu di pengaturan GH)
  const box={x0:X(lo),x1:X(base),y0:Y(RH-g.rowsTop),y1:Y(RH-c.margin)};mapBox=box
  // Nama blok di atas dan garis pemisah antarblok
  if(g.blocks.length>1&&!g.stack)g.blocks.forEach((b,i)=>{
   if(i){let gx=X(base-b.y0-b.len-20);ctx.strokeStyle='#1d2b25';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(gx,box.y0-4);ctx.lineTo(gx,box.y1+2);ctx.stroke()}
  })
  if(g.show){let fs=Math.max(9,Math.min(15,34*sy*.5));g.blocks.forEach(b=>g.stack?title(blockLabel(b.name).toUpperCase(),(box.x0+box.x1)/2,Y(RH-b.x1)-Math.max(6,10*sy),fs,box.x1-box.x0):title(blockLabel(b.name).toUpperCase(),X(base-b.y0-b.len/2),box.y0-Math.max(6,10*sy),fs,b.len*sx))}
  // Pintu: penanda pada sisi peta
  if(door.side!=='none'){
   let at=Math.max(0,Math.min(1,door.at)),px=door.side==='left'?box.x0-4:door.side==='right'?box.x1+4:box.x0+at*(box.x1-box.x0)
   let py=door.side==='top'?box.y0-4:door.side==='bottom'?box.y1+4:box.y0+at*(box.y1-box.y0)
   ctx.font='bold 10px Arial';let tw=ctx.measureText('PINTU').width+10
   ctx.fillStyle='#2f5d0a';ctx.beginPath();ctx.roundRect?.(px-tw/2,py-8,tw,16,8);if(!ctx.roundRect)ctx.rect(px-tw/2,py-8,tw,16);ctx.fill()
   ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText('PINTU',px,py+3.5)
  }
  if(manual){
   $('#scale').textContent=z.toFixed(1)+'×'
   // Tanaman terdekat dari tengah layar
   let cx=(W/2-x)/sx,cy=(H/2-y)/sy,near=g.plants[0],best=Infinity
   for(let p of g.plants){let dx=base-p.y-d/2-cx,dy=RH-p.x-d/2-cy,q=dx*dx+dy*dy;if(q<best){best=q;near=p}}
   $('#hint').textContent=!ready()?'Perbesar peta untuk memilih tanaman':'Sekitar '+place(near)+' · polybag '+near.j+' — ketuk tanaman'
  }
 } function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
 function size(){
  // Pertahankan titik tengah saat ukuran peta berubah
  let cx=scale&&(W/2-x)/scale,cy=scale&&(H/2-y)/scale
  W=el.clientWidth;H=el.clientHeight;el.width=W*ratio;el.height=H*ratio
  fit=Math.min(W/g.height,H/g.width)
  if(manual&&scale){x=W/2-cx*fit*z;y=H/2-cy*fit*z}
  draw()
 }
 drawMap=draw;size();observer=new ResizeObserver(size);observer.observe(el)
 const point=e=>{let b=el.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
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
  let X=g.width-(v-y)/scale,Y=g.base-(u-x)/scale
  // Ambil tanaman terdekat dari jari; celah antarpolybag tetap terhitung, lorong tidak
  let i=-1,best=4
  g.plants.forEach((p,n)=>{
   let off=Math.hypot(Math.max(p.x-X,0,X-p.x-g.cell),Math.max(p.y-Y,0,Y-p.y-g.cell))
   if(off<best){best=off;i=n}
  })
  if(i>=0)tapPlant(i)
 }
}

// ===== Peta laporan format RStudio: baris tegak, polybag mendatar, 001 di sisi pintu (kanan) =====
const rStatus={s1:['Sehat','#ffffff'],s3:['Eradikasi','#a3a3a3'],s4:['Tidak ada tanaman','#ffffff'],other:['Penyakit lain','#f2c4c4'],solo:['Polybag 1 tanaman','#e9e9e9']}
function rKey(o){
 let k=o?.s||1
 if(o?.solo)return 'solo'
 if(k!==2)return 's'+k
 if(filter>=0)return o.d.includes(filter)?'d'+filter:'other'
 return 'd'+[...o.d].sort((a,b)=>a-b).join('+')
}
function rStyle(key){
 if(rStatus[key])return {label:rStatus[key][0],colors:[rStatus[key][1]]}
 let d=key.slice(1).split('+').map(Number)
 return {label:d.map(i=>short(diseases[i].name)).join(' + '),colors:d.map(i=>diseases[i].color),d}
}
// Kategori eksklusif per tanaman, urut seperti legenda R: sehat, penyakit terbanyak, lalu status lain
function rCats(s,g){
 let n={}
 for(let p of g.plants){let k=rKey(s.obs[p.id]);if(k!=='solo')n[k]=(n[k]||0)+1}
 const rank=k=>k==='s1'?0:k[0]==='d'?1:k==='other'?2:k==='s3'?3:k==='s4'?4:5
 return Object.keys(n).sort((a,b)=>rank(a)-rank(b)||n[b]-n[a]).map(k=>({key:k,n:n[k],...rStyle(k)}))
}
function drawR(s,g,title,prev){
 const el=$('#rmap'),cw=22,rh=30,gap=3,bgap=34,slots=configs[gh].slots,door=doorOf(configs[gh]),B=g.blocks
 const total=g.plants.length-soloCount(s,g),cats=rCats(s,g),side=door.side,at=Math.max(0,Math.min(1,door.at))
 // Ruang tambahan untuk pintu (sesuai sisinya) dan nama blok
 // Judul peta opsional tampil sebagai pita hijau tua di atas, seperti laporan kebun
 const band=(configs[gh].title||'').trim(),hdr=band?78:40,maxAll=Math.max(...B.map(b=>b.maxN)),sgap=g.show?40:22
 const L=54+(side==='left'?30:0),R=54+(side==='right'?30:0),T=hdr+4+(side==='top'?26:0)+(g.show?24:0),foot=side==='bottom'?30:0
 const gridW=g.stack?maxAll*cw:B.reduce((a,b)=>a+b.maxN*cw,0)+bgap*(B.length-1)
 // Lebar minimal agar tabel di bawah tetap lega walau GH kecil; peta diletakkan di tengah
 const Wmap=L+gridW+R,W=Math.max(Wmap,640),ML=(W-Wmap)/2+L,MR=ML+gridW
 let bodyH=g.nRows*(rh+gap),bx=[],cur=ML,btop=[]
 for(let b of B){bx.push(g.stack?ML:cur);cur+=b.maxN*cw+bgap}
 // Bertumpuk: blok pertama paling atas, diberi jarak (dan nama) antarblok
 if(g.stack){let yy=T;B.forEach((b,i)=>{if(i)yy+=sgap;btop.push(yy);yy+=b.n*(rh+gap)});bodyH=yy-T}
 const ctx=el.getContext('2d')
 // Pecah teks per kata (kata yang terlalu panjang dipecah per huruf) agar tidak ada yang terpotong
 const wrap=(t,maxW,font)=>{
  ctx.font=font;const m=x=>ctx.measureText(x).width,out=[];let cur=''
  for(const w of String(t).split(' ')){
   if(m(w)>maxW){
    if(cur)out.push(cur);cur=''
    for(const c of w){if(cur&&m(cur+c)>maxW){out.push(cur);cur=c}else cur+=c}
    continue
   }
   let test=cur?cur+' '+w:w
   if(cur&&m(test)>maxW){out.push(cur);cur=w}else cur=test
  }
  if(cur)out.push(cur)
  return out.length?out:['']
 }
 const pct=n=>(100*n/total).toLocaleString('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2})
 // Legenda: lebar kolom mengikuti label terpanjang, label tetap dipecah bila melebihi kolom
 const legFont='11.5px Arial',labels=cats.map(c=>c.label+' — '+c.n+' tanaman ('+pct(c.n)+'%)')
 ctx.font=legFont
 const widest=Math.max(0,...labels.map(t=>ctx.measureText(t).width))
 const colW=Math.min(W-40,Math.max(240,widest+21+20)),cols=Math.max(1,Math.floor((W-40)/colW))
 const legLines=labels.map(t=>wrap(t,colW-21-12,legFont)),legRows=[]
 for(let i=0;i<cats.length;i+=cols)legRows.push(Math.max(22,Math.max(...legLines.slice(i,i+cols).map(l=>l.length))*15+7))
 const legH=legRows.reduce((a,b)=>a+b,0)
 // Bagian perubahan penyakit di bawah legenda, agar PNG bisa langsung dibagikan
 const ch=diseaseChanges(s,prev,g),all=stats(s,prev,g.plants),was=prev&&stats(prev,null,g.plants)
 const uneven=false
 const sign=d=>d>0?'▲ +'+d:d<0?'▼ '+d:'= 0',tone=d=>d>0?'#b3261e':d<0?'#116348':'#555'
 const tw=Math.min(W-40,820),tx=(W-tw)/2,colX=[0,.44,.54,.78,.9,1].map(f=>tx+f*tw),nameW=colX[1]-colX[0]-20-46
 let head=[],sum=[],rowsCh=[],note=[],dt=0,changeH=40
 if(prev){
  dt=all.cases-was.cases
  head=wrap('Perubahan penyakit dari '+sessionName(prev,db[gh].indexOf(prev)),W-40,'bold 13px Arial')
  sum=wrap('Total tanaman bergejala: '+all.cases+' (lalu '+was.cases+')   '+sign(dt)+' ('+relative(all.cases,was.cases)+')   ·   insidensi '+all.inc+' (lalu '+was.inc+')',W-40,'bold 12px Arial')
  rowsCh=ch.map(c=>{let l=wrap(short(diseases[c.i].name),nameW,'bold 12px Arial');return {c,l,h:Math.max(22,l.length*16+6)}})
  if(uneven)note=wrap('Catatan: pemeriksaan belum lengkap, perbandingan antarpengamatan belum setara.',tw,'11px Arial')
  changeH=head.length*17+9+sum.length*16+8+24+(rowsCh.length?rowsCh.reduce((a,r)=>a+r.h,0):22)+note.length*15+12
 }
 const H=T+bodyH+44+28+foot+legH+12+changeH,ratio=2
 el.width=W*ratio;el.height=H*ratio;el.style.width=W+'px';el.style.height=H+'px'
 ctx.setTransform(ratio,0,0,ratio,0,0)
 ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H)
 const text=(t,x,y,size,align='center',color='#222',weight='')=>{ctx.font=weight+' '+size+'px Arial';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(t,x,y)}
 const fill=(x,y,w,h,colors)=>colors.forEach((c,i)=>{ctx.fillStyle=c;ctx.fillRect(x+i*w/colors.length,y,w/colors.length,h)})
 // Judul di tengah atas; mengecil bila tidak muat
 const fitText=(t,size,max)=>{ctx.font='bold '+size+'px Arial';while(size>9&&ctx.measureText(t).width>max){size-=.5;ctx.font='bold '+size+'px Arial'}return size}
 if(band){ctx.fillStyle='#3b5323';ctx.fillRect(0,0,W,hdr-8);text(band.toUpperCase(),W/2,32,fitText(band.toUpperCase(),20,W-40),'center','#fff','bold');text(title,W/2,58,fitText(title,16,W-40),'center','#fff','bold')}
 else text(title,W/2,26,fitText(title,15,W-40),'center','#16332a','bold')
 // B1 di bawah; blok berjajar dari kiri (blok pertama) ke kanan
 const rowY=(k,bi)=>g.stack?btop[bi]+(B[bi].n-1-k)*(rh+gap):T+(g.nRows-1-k)*(rh+gap)
 for(let r of g.rows){
  let b=B[r.block],x0=bx[r.block],y=rowY(r.num-1,r.block),M=g.stack?maxAll:b.maxN
  for(let j=1;j<=r.n;j++){
   let x=b.flip?x0+(j-1)*cw:x0+(M-j)*cw,items=r.items.slice((j-1)*slots,j*slots)
   items.forEach((p,k)=>{
    let o=s.obs[p.id],st=rStyle(rKey(o)),hy=y+(slots-1-k)*rh/slots
    fill(x,hy,cw,rh/slots,st.colors)
    if(o?.s===3){ctx.strokeStyle='#333';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x+6,hy+3);ctx.lineTo(x+cw-6,hy+rh/slots-3);ctx.moveTo(x+cw-6,hy+3);ctx.lineTo(x+6,hy+rh/slots-3);ctx.stroke()}
    if(o?.s===4&&!o.solo){ctx.strokeStyle='#888';ctx.setLineDash([2,2]);ctx.strokeRect(x+3,hy+2,cw-6,rh/slots-4);ctx.setLineDash([])}
   })
   ctx.strokeStyle='#8c8c8c';ctx.lineWidth=.7;ctx.strokeRect(x+.35,y+.35,cw-.7,rh-.7)
   ctx.font='8px Arial';ctx.textAlign='center';ctx.lineWidth=2.5;ctx.strokeStyle='#ffffffd0';ctx.strokeText(j,x+cw/2,y+rh/2+3);ctx.fillStyle='#333';ctx.fillText(j,x+cw/2,y+rh/2+3)
  }
 }
 const lab=(k,y)=>{text('B'+(k+1)+' -',ML-6,y+rh/2+4,11,'right');text('- B'+(k+1),MR+6,y+rh/2+4,11,'left')}
 if(g.stack)B.forEach((b,i)=>{for(let k=0;k<b.n;k++)lab(k,rowY(k,i))});else for(let k=0;k<g.nRows;k++)lab(k,rowY(k))
 // Garis pemisah dan nama blok
 B.forEach((b,i)=>{
  if(g.stack){if(g.show)text(blockLabel(b.name).toUpperCase(),ML+gridW/2,btop[i]-10,14,'center','#222','bold');return}
  if(i){let gx=bx[i]-bgap/2;ctx.strokeStyle='#111';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(gx,T-6);ctx.lineTo(gx,T+bodyH);ctx.stroke()}
  if(g.show)text(blockLabel(b.name).toUpperCase(),bx[i]+b.maxN*cw/2,T-10,14,'center','#222','bold')
 })
 let y=T+bodyH
 text('Nomor Polybag',ML+gridW/2,y+18,12,'center','#222','bold')
 ctx.save();ctx.translate(ML-40,T+bodyH/2);ctx.rotate(-Math.PI/2);text('Nomor Baris',0,0,12,'center','#222','bold');ctx.restore()
 // Pintu sesuai sisi dan posisi yang diatur di Pengaturan → GH
 if(side==='top')text('PINTU',ML+at*gridW,T-(g.show?24:0)-10,17,'center','#2f5d0a','bold')
 if(side==='bottom')text('PINTU',ML+at*gridW,y+46,17,'center','#2f5d0a','bold')
 if(side==='left'||side==='right'){ctx.save();ctx.translate(side==='left'?ML-62:MR+62,T+at*bodyH);ctx.rotate(side==='left'?-Math.PI/2:Math.PI/2);text('PINTU',0,6,17,'center','#2f5d0a','bold');ctx.restore()}
 y+=foot
 y+=46;text('Status tanaman',W/2,y,13,'center','#222','bold');y+=12
 const left=(W-cols*colW)/2
 legRows.forEach((h,ri)=>{
  for(let k=0;k<cols;k++){
   let i=ri*cols+k;if(i>=cats.length)break
   let c=cats[i],x=left+k*colW
   fill(x,y,15,15,c.colors);ctx.strokeStyle='#555';ctx.lineWidth=.8;ctx.strokeRect(x,y,15,15)
   legLines[i].forEach((t,n)=>text(t,x+21,y+12+n*15,11.5,'left'))
  }
  y+=h
 })
 y+=28
 ctx.strokeStyle='#ccd6cf';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(20,y-14);ctx.lineTo(W-20,y-14);ctx.stroke()
 if(!prev){text('Pengamatan pertama: belum ada pengamatan pembanding.',W/2,y+6,12,'center','#555');return}
 head.forEach((t,n)=>text(t,W/2,y+6+n*17,13,'center','#222','bold'));y+=head.length*17+9
 sum.forEach((t,n)=>text(t,W/2,y+6+n*16,12,'center',tone(dt),'bold'));y+=sum.length*16+8
 // Kolom: nama rata kiri, angka rata kanan pada tepi kolomnya
 ;['Penyakit','Lalu','Kini','Perubahan','Kasus baru','Insidensi'].forEach((h,k)=>text(h,colX[k],y,11.5,k?'right':'left','#555','bold'))
 y+=8;ctx.beginPath();ctx.moveTo(tx,y);ctx.lineTo(tx+tw,y);ctx.stroke();y+=16
 if(!rowsCh.length){text('Tidak ada tanaman bergejala pada kedua pengamatan.',tx,y,12,'left','#555');y+=22}
 for(let {c:{i,x,y:b},l,h} of rowsCh){
  let d=x.cases-b.cases
  fill(colX[0],y-11,13,13,[diseases[i].color]);ctx.strokeStyle='#555';ctx.lineWidth=.8;ctx.strokeRect(colX[0],y-11,13,13)
  l.forEach((t,n)=>text(t,colX[0]+20,y+n*16,12,'left','#222','bold'))
  text(b.cases,colX[1],y,12,'right');text(x.cases,colX[2],y,12,'right','#222','bold')
  text(sign(d)+' ('+relative(x.cases,b.cases)+')',colX[3],y,12,'right',tone(d),'bold')
  text(x.fresh,colX[4],y,12,'right');text(x.inc,colX[5],y,12,'right')
  y+=h
 }
 note.forEach((t,n)=>text(t,tx,y+2+n*15,11,'left','#8a6100'))
}
function downloadR(){
 let name=configs[gh].name+' '+sessionName(db[gh][week],week).replace(/[^\w\- ]+/g,'')+'.png'
 $('#rmap').toBlob(b=>{download(name,b,'image/png');toast('Gambar diunduh')})
}
// Rekap perkembangan penyakit P1…Pn sampai pengamatan yang dipilih: jumlah tanaman per status/penyakit,
// persentase dari seluruh tanaman GH, dan perubahan dari pengamatan sebelumnya
const monthName=d=>new Date(d+'T00:00').toLocaleDateString('id-ID',{month:'long'})
const num=n=>n.toLocaleString('id-ID')
const share=(n,total)=>(total?100*n/total:0).toLocaleString('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2})+'%'
// Posisi kedua polybag berisi 1 tanaman (impor): bukan tanaman, tidak dihitung sebagai dasar persentase
const soloCount=(s,g)=>g.plants.reduce((a,p)=>a+(s.obs[p.id]?.solo?1:0),0)
const comboKey=d=>[...d].sort((a,b)=>a-b).join('+')
function recap(list=db[gh].slice(0,week+1),g=geo()){
 const totals=list.map(s=>g.plants.length-soloCount(s,g)),count=(s,f)=>g.plants.reduce((a,p)=>a+(f(s.obs[p.id])?1:0),0)
 // Seperti rekap PPT: tiap kombinasi penyakit menjadi baris tersendiri (TYLCV + ToBRFV terpisah dari TYLCV dan ToBRFV)
 const sets=new Map()
 for(let s of list)for(let o of Object.values(s.obs))if(o.s===2&&o.d.length)sets.set(comboKey(o.d),[...o.d].sort((a,b)=>a-b))
 const order=d=>d.reduce((a,i)=>a+(diseases[i].note?1000:0)+i,0)
 const seen=[...sets.values()].sort((a,b)=>a.length-b.length||order(a)-order(b))
 let rows=[{label:'Sehat',f:o=>!o||o.s<=1},...seen.map(d=>{const k=comboKey(d);return {label:d.map(i=>short(diseases[i].name)).join(' + '),colors:d.map(i=>diseases[i].color),f:o=>o?.s===2&&comboKey(o.d)===k}}),
  {label:'Eradikasi',f:o=>o?.s===3},{label:'Tidak ada tanaman',f:o=>o?.s===4&&!o.solo,opt:true}]
 // Tidak ada tanaman hanya tampil bila pernah ada
 rows=rows.map(r=>({...r,color:r.colors?.[0],n:list.map(s=>count(s,r.f))})).filter(r=>!r.opt||r.n.some(Boolean))
 return {heads:list.map(s=>'P'+s.id+' ('+(s.label||monthName(s.date))+')'),rows,totals,total:totals.at(-1)||0}
}
const dotStyle=c=>c.length>1?'linear-gradient(90deg,'+c.map((x,i)=>x+' '+(100*i/c.length)+'% '+(100*(i+1)/c.length)+'%').join(',')+')':c[0]
function recapCell(r,k,totals){
 let n=r.n[k],t=num(n)+' ('+share(n,totals[k])+')'
 if(!k)return t
 let d=n-r.n[k-1]
 return (d>0?'+'+num(d):d<0?'−'+num(-d):'0')+' → '+t
}
function recapHTML(){
 let {heads,rows,totals}=recap()
 return '<div class="recap-wrap"><table class="recap"><thead><tr><th>Status tanaman</th>'+heads.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+
 rows.map(r=>'<tr><th>'+(r.colors?'<i class="dot" style="background:'+esc(dotStyle(r.colors))+'"></i>':'')+esc(r.label)+'</th>'+r.n.map((n,k)=>'<td>'+recapCell(r,k,totals)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
// Gambar tabel: kolom pengamatan dipecah menjadi beberapa blok (maks. 6 per blok) agar tetap terbaca saat pengamatan banyak
function drawRecap(el=document.createElement('canvas')){
 let {heads,rows,totals}=recap(),ctx=el.getContext('2d'),ratio=2
 const F='15px Arial',B='bold 15px Arial',pad=12,rh=31,hh=33,M=24,gapB=26
 const w=(t,f)=>{ctx.font=f;return ctx.measureText(t).width}
 const cells=rows.map(r=>r.n.map((n,k)=>recapCell(r,k,totals)))
 const firstW=Math.ceil(Math.max(w('Status tanaman',B),...rows.map(r=>w(r.label,F)+(r.color?22:0)))+2*pad)
 const colW=Math.ceil(Math.max(...heads.map(h=>w(h,B)),...cells.flat().map(t=>w(t,F)))+2*pad)
 let per=Math.max(1,Math.min(6,Math.floor((1400-2*M-firstW)/colW))),blocks=Math.ceil(heads.length/per)
 per=Math.ceil(heads.length/blocks)
 const title=configs[gh].name+' · Rekap perkembangan penyakit'
 const same=totals.every(t=>t===totals[0])
 const sub='Jumlah tanaman (persentase dari '+(same?num(totals[0]||0)+' tanaman':'jumlah tanaman tiap pengamatan')+') · angka sebelum panah = perubahan dari pengamatan sebelumnya'
 const W=Math.ceil(Math.max(2*M+firstW+per*colW,w(title,'bold 19px Arial')+2*M,w(sub,'13px Arial')+2*M))
 const T=70,blockH=hh+rows.length*rh,H=T+blocks*blockH+(blocks-1)*gapB+M
 el.width=W*ratio;el.height=H*ratio;ctx.setTransform(ratio,0,0,ratio,0,0)
 ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H)
 const text=(t,x,y,f,align='left',color='#222')=>{ctx.font=f;ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(t,x,y)}
 text(title,M,32,'bold 19px Arial','left','#16332a');text(sub,M,54,'13px Arial','left','#555')
 for(let b=0;b<blocks;b++){
  let cols=heads.slice(b*per,(b+1)*per),x0=M,y0=T+b*(blockH+gapB),bw=firstW+cols.length*colW
  ctx.fillStyle='#7f7f7f';ctx.fillRect(x0,y0,bw,hh)
  text('Status tanaman',x0+pad,y0+hh/2+5,B,'left','#fff')
  cols.forEach((h,c)=>text(h,x0+firstW+c*colW+colW/2,y0+hh/2+5,B,'center','#fff'))
  rows.forEach((r,i)=>{
   let y=y0+hh+i*rh,lx=x0+pad
   if(r.colors){r.colors.forEach((c,ci)=>{ctx.fillStyle=c;ctx.fillRect(lx+14*ci/r.colors.length,y+rh/2-7,14/r.colors.length,14)});lx+=22}
   text(r.label,lx,y+rh/2+5,F)
   cols.forEach((h,c)=>text(cells[i][b*per+c],x0+firstW+c*colW+colW/2,y+rh/2+5,F,'center'))
  })
  // Garis tabel
  ctx.strokeStyle='#bfbfbf';ctx.lineWidth=1;ctx.beginPath()
  for(let i=1;i<=rows.length;i++){let y=y0+hh+i*rh+.5;ctx.moveTo(x0,y);ctx.lineTo(x0+bw,y)}
  for(let c=0;c<=cols.length;c++){let x=x0+firstW+c*colW+.5;ctx.moveTo(x,y0);ctx.lineTo(x,y0+blockH)}
  ctx.moveTo(x0+.5,y0);ctx.lineTo(x0+.5,y0+blockH);ctx.stroke()
 }
 return el
}
function downloadRecap(){
 let list=db[gh].slice(0,week+1),name=configs[gh].name+' rekap P1'+(list.length>1?'-P'+list.at(-1).id:'')+'.png'
 drawRecap().toBlob(b=>{download(name,b,'image/png');toast('Tabel rekap diunduh')})
}
