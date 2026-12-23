// Catatan menyimpan nomor urut penyakit: jangan hapus atau ubah urutan, cukup nonaktifkan
const diseaseList=[['TYLCV (Tomato Yellow Leaf Curl Virus)','#c10020'],['ToBRFV (Tomato Brown Rugose Fruit Virus)','#7f180d'],['ToMV (Tomato Mosaic Virus)','#f6768e'],['CMV (Cucumber Mosaic Virus)','#b32851'],['TSWV (Tomato Spotted Wilt Virus)','#f13a13'],['PepMV (Pepino Mosaic Virus)','#803e75'],['Early blight (Alternaria)','#593315'],['Layu Fusarium','#00538a'],['Layu bakteri','#53377a'],['Late blight (Phytophthora)','#cea262'],['Cercospora','#ff6800'],['Powdery mildew','#ff7a5c'],['Botrytis cinerea','#f4c800'],['White mold','#a6bdd7']]
// "Lainnya" (wajib catatan) selalu tampil paling bawah lewat order()
let diseases=[...diseaseList,['Lainnya','#e040fb']].map(([name,color])=>({name,color,active:true,note:name==='Lainnya'}))
// Tanaman tanpa catatan = sehat (status 0 dan 1 sama-sama sehat); yang ditandai hanya bergejala, eradikasi, kosong
const labels=['Sehat','Sehat','Bergejala','Eradikasi','Kosong']
const colors=['#cfe9d7','#cfe9d7','#da4445','#48555c','#ffffff']
const methods=['Guided Row Scouting','Manual Zoom Mapping']
// Nama tampilan baris: R03 → B3 (B = Baris); baris blok lain berawalan kunci blok (K2-R03 → B3).
// ID data tetap agar catatan lama aman.
const rowName=id=>{let m=/^(?:\w+-)?R(\d+)$/.exec(id);return m?'B'+ +m[1]:id}
const blockLabel=n=>/^blok/i.test(n)?n:'Blok '+n
// Lokasi lengkap untuk tampilan: "Blok A · B3" bila GH memakai nama blok
const place=p=>(p.blockName?blockLabel(p.blockName)+' · ':'')+rowName(p.row)
const pad=(n,l=2)=>String(n).padStart(l,'0')
const today=()=>new Date().toLocaleDateString('sv-SE')
const stamp=()=>new Date().toISOString()
const pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'N/A'
const relative=(a,b)=>b?pct(a-b,b):a?'kasus baru dari 0':'—'
// GH baru: blocks = [{key,name,flip,rows:[polybag per baris]}]; satu polybag = 2 tanaman (A, B).
// door = {side:'top'|'bottom'|'left'|'right'|'none', at:0–1 sepanjang sisi (kiri→kanan, atas→bawah)}
// look = {stack: blok bertumpuk atas–bawah, showNames: nama blok tampil di peta, title: judul peta laporan}
function makeGh(name,blocks,slots,id,store,door={side:'top',at:1},look={}){
 let c={...master(),id,name,store,slots,planting:today(),door,stack:!!look.stack,showNames:look.showNames!==false,title:(look.title||'').trim(),
  blocks:blocks.map(b=>({key:b.key,name:b.name.trim(),flip:!!b.flip,rows:b.rows.slice()}))}
 delete c.beds;return c
}
function master(){
 return {id:'SIM-02',name:'GH SIM-02',store:'petak0',mode:1,farm:'Kebun',crop:'Tomat',cycle:'T26',planting:'2026-10-01',version:1,slots:2,gap:6,unit:'relatif',margin:14,cell:10,space:6,door:{side:'top',at:1},
 beds:[50,50,48,48,45,45,50,50,38,38,30,30].map((n,i)=>[{id:'R'+pad(i+1),n,pitch:14,offset:0,reverse:false}])}
}
// GH lama (beds) dibaca sebagai satu blok tanpa nama dengan kunci kosong → ID baris tetap R01, R02, …
const blocksOf=c=>c.blocks||[{key:'',name:'',flip:false,rows:c.beds.flat().map(r=>r.n)}]
const doorOf=c=>c.door&&typeof c.door==='object'?c.door:{side:'top',at:1}
// Blok berjajar mendatar (blok pertama paling kiri) atau bertumpuk (blok pertama paling atas); B1 di bawah tiap blok.
// Koordinat denah tegak: x = posisi baris (makin besar makin atas di peta), y = jarak dari sisi kanan peta mendatar.
function geometry(c){
 const {margin,cell,space,slots}=c,w=slots*cell,pitch=14,B=blocksOf(c),stack=!!c.stack&&B.length>1
 const lens=B.map(b=>Math.max(1,...b.rows)*pitch),named=B.length>1||B.some(b=>b.name),show=named&&c.showNames!==false
 let offs,h,xs=[],ext=[],span
 if(stack){
  // Semua blok rata pada sisi yang sama; blok bawah dibuat lebih dulu (x kecil)
  h=Math.max(...lens);offs=B.map(()=>0)
  let cur=margin,gapX=show?44:26
  for(let bi=B.length-1;bi>=0;bi--){xs[bi]=cur;cur+=B[bi].rows.length*(w+space)-space;ext[bi]=cur;if(bi)cur+=gapX}
  span=cur-margin
 }else{
  const bgap=40
  offs=B.map((b,i)=>lens.slice(i+1).reduce((a,l)=>a+l+bgap,0))
  h=lens.reduce((a,l)=>a+l,0)+bgap*(B.length-1)
  B.forEach((b,bi)=>{xs[bi]=margin;ext[bi]=margin+b.rows.length*(w+space)-space})
  span=Math.max(...B.map(b=>b.rows.length))*(w+space)-space
 }
 const L=bi=>stack?h:lens[bi]
 let plants=[],rows=[]
 const blocks=B.map((b,bi)=>{
  let bn=named?b.name||String.fromCharCode(65+bi):''
  b.rows.forEach((n,k)=>{
   let id=(b.key?b.key+'-':'')+'R'+pad(k+1),x=xs[bi]+k*(w+space),len=n*pitch,y0=b.flip?offs[bi]+L(bi)-len:offs[bi]
   let row={id,n,num:k+1,block:bi,blockKey:b.key,blockName:bn,x,w,len,y0,items:[]}
   for(let j=1;j<=n;j++){
    const pos=c.id+'/'+id+'/P'+pad(j,3)
    for(let s=0;s<slots;s++){
     let slot=String.fromCharCode(65+s),key=pos+'/'+slot
     let p={key,id:c.cycle+'/'+key+'/G1',pos,slot,row:id,block:bi,blockName:bn,j,x:x+s*cell,y:b.flip?offs[bi]+L(bi)-j*pitch:offs[bi]+(j-1)*pitch}
     plants.push(p);row.items.push(p)
    }
   }
   rows.push(row)
  })
  return {key:b.key,name:bn,flip:!!b.flip,y0:offs[bi],len:L(bi),maxN:Math.max(1,...b.rows),n:b.rows.length,x0:xs[bi],x1:ext[bi]}
 })
 // Ruang atas untuk nama blok pertama pada peta Scouting
 const top=show?34:0,nRows=Math.max(...B.map(b=>b.rows.length))
 return {blocks,rows,plants,h,nRows,named,show,stack,rowsTop:margin+span,width:margin+span+margin+top,height:h+180,base:h+90,cell,door:doorOf(c)}
}// Sesi baru membawa semua hasil sesi lalu. Eradikasi/kosong terkunci di luar target;
// tanpa gejala/bergejala ikut sebagai "terbawa" (kept = nomor sesi asal) dan bisa diubah bila kondisinya berubah.
function session(g,date,prev){
 let obs={},targets=[]
 for(let p of g.plants){
  let o=prev?.obs[p.id]
  if(o?.s>=3)obs[p.id]={...o,carried:true}
  else{
   if(o?.s)obs[p.id]={...o,kept:o.kept||prev.id}
   targets.push(p.id)
  }
 }
 return {id:prev?prev.id+1:1,date,previous:prev?.id,targets,obs,history:[]}
}
function stats(s,prev,plants,f=-1){
 let t={count:[0,0,0,0,0],target:0,done:0,touched:0,cases:0,fresh:0,continued:0,gone:0,removed:0,first:0}
 let ids=new Set(s.targets),changed=new Set((s.history||[]).map(h=>h.id))
 const has=o=>o?.s===2&&(f<0||o.d.includes(f))
 const live=o=>!o||o.s<=2
 for(let {id} of plants){
  let o=s.obs[id],a=prev?.obs[id]
  // Posisi kedua polybag berisi 1 tanaman (impor) bukan tanaman: tidak dihitung
  if(o?.solo)continue
  t.count[o?.s||1]++
  if(ids.has(id)){t.target++;t.done++}
  // Diubah di pengamatan ini: ada riwayat koreksi, atau catatan baru yang bukan bawaan pengamatan lalu
  if(changed.has(id)||o?.s&&!o.kept&&!o.carried)t.touched++
  if(has(o)){t.cases++;t[!prev||!live(a)?'first':has(a)?'continued':'fresh']++}
  if(has(a)&&live(o)&&!has(o))t.gone++
  if(o?.s===3&&prev&&live(a))t.removed++
 }
 t.exam=t.count[1]+t.count[2]
 t.inc=pct(t.cases,t.exam)
 return t
}
