// Legenda hanya penyakit yang tampil di peta, supaya tidak memanjang
function legend(src=current()){
 let seen=page===2&&filter>=0?[filter]:[...new Set(Object.values(src?.obs||{}).flatMap(o=>o.s===2?o.d:[]))]
 seen.sort((a,b)=>diseases[a].note-diseases[b].note||a-b)
 return '<div class="legend">'+seen.map(i=>'<span><i style="'+paint([i])+'"></i>'+esc(short(diseases[i].name))+'</span>').join('')+labels.map((l,i)=>i===2?'':'<span><i class="s'+i+'">'+marks[i]+'</i>'+l+'</span>').join('')+'</div>'
}
function mapHTML(manual,src){
 return '<div class="map'+(page===2?' tall':'')+'"><canvas class="'+(manual?'manual':'')+'"></canvas>'+(manual?'<button class="icon whole-btn" onclick="setFull(!full)"></button>':'')+'</div>'+
 (manual?'<div class="line zoom"><div><b id="scale"></b><small id="hint"></small></div><button class="icon" aria-label="Tampilkan seluruh peta" onclick="zoomBy(0)">⤢</button><button class="icon" aria-label="Perkecil" onclick="zoomBy(.5)">−</button><button class="icon primary" aria-label="Perbesar" onclick="zoomBy(2)">+</button></div>':'')+
 legend(src)+(manual?'':'<small>Pintu di kanan, B1 di bawah. Tiap baris: A bawah, B atas. Denah relatif, tidak berskala.</small>')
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
  for(let r of g.rows)rect(...rot(r.x-1.5,base-r.len,r.w+3,r.len),'#c4d5ca')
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
    let ink=k>0&&k<4?'white':'#163d32'
    if(w>=40)title([rowName(r.id)+'·'+pad(p.j,3),pad(p.j,3)],u+w/2,v+h*.3,Math.min(13,w*.2),w-3,ink,k===2)
    title([p.slot+' '+marks[k],p.slot],u+w/2,v+h*(w>=40?.76:w>=26?.65:.76),w>=26?Math.min(26,w*.4):Math.max(10,w*.55),w-1,ink,k===2)
   }
   if(selected===p){ctx.lineWidth=6;ctx.strokeStyle='white';ctx.strokeRect(u,v,w,h);ctx.lineWidth=3;ctx.strokeStyle='#1665db';ctx.strokeRect(u,v,w,h)}
  }
  // Label B1, B2, … di kiri dan kanan; saat peta digeser, label menempel di tepi layar
  const size=Math.min(11,(g.rows[0].w+c.space)*sy-1),lx=Math.max(X(lo)-4,32),rx=Math.min(X(base)+4,W-32)
  if(size>=7)for(let r of g.rows){
   let top=Y(RH-r.x-r.w),band=r.w*sy,name=rowName(r.id),ty=top+band/2+size*.36
   if(top>H||top+band<0)continue
   if(X(lo)-4<32)rect(0,top-1,34,band+2,'#ffffffe8')
   if(X(base)+4>W-32)rect(W-34,top-1,34,band+2,'#ffffffe8')
   title(name,lx-15,ty,size,30);title(name,rx+15,ty,size,30)
  }
  if(manual){
   $('#scale').textContent=z.toFixed(1)+'×'
   let wx=RH-(H/2-y)/sy,near=g.rows.reduce((a,r)=>Math.abs(r.x+r.w/2-wx)<Math.abs(a.x+a.w/2-wx)?r:a)
   let j=Math.max(1,Math.min(near.n,Math.floor((base-(W/2-x)/sx-near.offset)/near.pitch)+1))
   $('#hint').textContent=!ready()?'Perbesar peta untuk memilih tanaman':'Sekitar '+rowName(near.id)+' · '+pad(near.reverse?near.n+1-j:j,3)+' — ketuk A atau B'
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
 if(mode==='guided')el.onclick=e=>{
  let wx=g.width-(point(e)[1]-y)/sy,off=g.rows.map(r=>Math.abs(wx-r.x-r.w/2)),best=Math.min(...off)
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
const rStatus={s0:['Belum diperiksa','#e4e9e7'],s1:['Sehat','#ffffff'],s3:['Eradikasi','#a3a3a3'],s4:['Kosong','#ffffff'],other:['Penyakit lain','#f2c4c4']}
function rKey(o){
 let k=o?.s||0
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
 for(let p of g.plants){let k=rKey(s.obs[p.id]);n[k]=(n[k]||0)+1}
 const rank=k=>k==='s1'?0:k[0]==='d'?1:k==='other'?2:k==='s3'?3:k==='s4'?4:5
 return Object.keys(n).sort((a,b)=>rank(a)-rank(b)||n[b]-n[a]).map(k=>({key:k,n:n[k],...rStyle(k)}))
}
function drawR(s,g,title,prev){
 const el=$('#rmap'),cw=22,rh=30,gap=3,bedGap=0,L=54,R=54,T=50,slots=configs[gh].slots
 const maxN=Math.max(...g.rows.map(r=>r.n)),total=g.plants.length,cats=rCats(s,g)
 // Lebar minimal agar tabel di bawah tetap lega walau GH kecil; peta diletakkan di tengah
 const Wmap=L+maxN*cw+R,W=Math.max(Wmap,640),ML=(W-Wmap)/2+L,MR=ML+maxN*cw
 let bodyH=g.rows.reduce((a,r,i)=>a+rh+gap+(i&&r.bed!==g.rows[i-1].bed?bedGap:0),0)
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
 const uneven=all.done<all.target||was&&was.done<was.target
 const sign=d=>d>0?'▲ +'+d:d<0?'▼ '+d:'= 0',tone=d=>d>0?'#b3261e':d<0?'#116348':'#555'
 const tw=Math.min(W-40,820),tx=(W-tw)/2,colX=[0,.44,.54,.78,.9,1].map(f=>tx+f*tw),nameW=colX[1]-colX[0]-20-46
 let head=[],sum=[],rowsCh=[],note=[],dt=0,changeH=40
 if(prev){
  dt=all.cases-was.cases
  head=wrap('Perubahan penyakit dari '+sessionName(prev,db[gh].indexOf(prev)),W-40,'bold 13px Arial')
  sum=wrap('Total tanaman bergejala: '+all.cases+' (lalu '+was.cases+')   '+sign(dt)+' ('+relative(all.cases,was.cases)+')   ·   insidensi '+all.inc+' (lalu '+was.inc+')',W-40,'bold 12px Arial')
  rowsCh=ch.map(c=>{let l=wrap(short(diseases[c.i].name),nameW,'bold 12px Arial');return {c,l,h:Math.max(22,l.length*16+6)}})
  if(uneven)note=wrap('Catatan: pemeriksaan belum lengkap, perbandingan antarsesi belum setara.',tw,'11px Arial')
  changeH=head.length*17+9+sum.length*16+8+24+(rowsCh.length?rowsCh.reduce((a,r)=>a+r.h,0):22)+note.length*15+12
 }
 const H=T+bodyH+44+28+legH+12+changeH,ratio=2
 el.width=W*ratio;el.height=H*ratio;el.style.width=W+'px';el.style.height=H+'px'
 ctx.setTransform(ratio,0,0,ratio,0,0)
 ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H)
 const text=(t,x,y,size,align='center',color='#222',weight='')=>{ctx.font=weight+' '+size+'px Arial';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(t,x,y)}
 const fill=(x,y,w,h,colors)=>colors.forEach((c,i)=>{ctx.fillStyle=c;ctx.fillRect(x+i*w/colors.length,y,w/colors.length,h)})
 ctx.font='bold 17px Arial';let door=ctx.measureText('PINTU').width
 // Judul mengecil bila tidak muat di samping PINTU
 let ts=15,room=MR-door-22-10
 ctx.font='bold '+ts+'px Arial';while(ts>9&&ctx.measureText(title).width>room){ts-=.5;ctx.font='bold '+ts+'px Arial'}
 text(title,MR-door-22,30,ts,'right','#16332a','bold')
 text('PINTU',MR,30,17,'right','#2f5d0a','bold')
 // B1 di bawah: gambar dari baris terakhir di atas
 let y=T
 for(let i=g.rows.length-1;i>=0;i--){
  let r=g.rows[i]
  for(let j=1;j<=r.n;j++){
   let pos=r.reverse?r.n-j+1:j,x=ML+(maxN-pos)*cw,items=r.items.slice((j-1)*slots,j*slots)
   items.forEach((p,k)=>{
    let o=s.obs[p.id],st=rStyle(rKey(o)),hy=y+(slots-1-k)*rh/slots
    fill(x,hy,cw,rh/slots,st.colors)
    if(o?.s===3){ctx.strokeStyle='#333';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x+6,hy+3);ctx.lineTo(x+cw-6,hy+rh/slots-3);ctx.moveTo(x+cw-6,hy+3);ctx.lineTo(x+6,hy+rh/slots-3);ctx.stroke()}
    if(o?.s===4){ctx.strokeStyle='#888';ctx.setLineDash([2,2]);ctx.strokeRect(x+3,hy+2,cw-6,rh/slots-4);ctx.setLineDash([])}
   })
   ctx.strokeStyle='#8c8c8c';ctx.lineWidth=.7;ctx.strokeRect(x+.35,y+.35,cw-.7,rh-.7)
   ctx.font='8px Arial';ctx.textAlign='center';ctx.lineWidth=2.5;ctx.strokeStyle='#ffffffd0';ctx.strokeText(j,x+cw/2,y+rh/2+3);ctx.fillStyle='#333';ctx.fillText(j,x+cw/2,y+rh/2+3)
  }
  text(rowName(r.id)+' -',ML-6,y+rh/2+4,11,'right');text('- '+rowName(r.id),MR+6,y+rh/2+4,11,'left')
  y+=rh+gap+(i&&r.bed!==g.rows[i-1].bed?bedGap:0)
 }
 text('Nomor Polybag',ML+maxN*cw/2,y+18,12,'center','#222','bold')
 ctx.save();ctx.translate(ML-40,T+bodyH/2);ctx.rotate(-Math.PI/2);text('Nomor Baris',0,0,12,'center','#222','bold');ctx.restore()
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
 if(!prev){text('Periode pertama: belum ada sesi pembanding.',W/2,y+6,12,'center','#555');return}
 head.forEach((t,n)=>text(t,W/2,y+6+n*17,13,'center','#222','bold'));y+=head.length*17+9
 sum.forEach((t,n)=>text(t,W/2,y+6+n*16,12,'center',tone(dt),'bold'));y+=sum.length*16+8
 // Kolom: nama rata kiri, angka rata kanan pada tepi kolomnya
 ;['Penyakit','Lalu','Kini','Perubahan','Kasus baru','Insidensi'].forEach((h,k)=>text(h,colX[k],y,11.5,k?'right':'left','#555','bold'))
 y+=8;ctx.beginPath();ctx.moveTo(tx,y);ctx.lineTo(tx+tw,y);ctx.stroke();y+=16
 if(!rowsCh.length){text('Tidak ada tanaman bergejala pada kedua sesi.',tx,y,12,'left','#555');y+=22}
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