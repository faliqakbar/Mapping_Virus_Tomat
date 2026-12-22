// Catatan menyimpan nomor urut penyakit: jangan hapus atau ubah urutan, cukup nonaktifkan
const diseaseList=[['TYLCV (Tomato Yellow Leaf Curl Virus)','#c10020'],['ToBRFV (Tomato Brown Rugose Fruit Virus)','#7f180d'],['ToMV (Tomato Mosaic Virus)','#f6768e'],['CMV (Cucumber Mosaic Virus)','#b32851'],['TSWV (Tomato Spotted Wilt Virus)','#f13a13'],['PepMV (Pepino Mosaic Virus)','#803e75'],['Early blight (Alternaria)','#593315'],['Layu Fusarium','#00538a'],['Layu bakteri','#53377a'],['Late blight (Phytophthora)','#cea262'],['Cercospora','#ff6800'],['Powdery mildew','#ff7a5c'],['Botrytis cinerea','#f4c800'],['White mold','#a6bdd7']]
// "Lainnya" (wajib catatan) selalu tampil paling bawah lewat order()
let diseases=[...diseaseList,['Lainnya','#e040fb']].map(([name,color])=>({name,color,active:true,note:name==='Lainnya'}))
// Tanaman tanpa catatan = sehat (status 0 dan 1 sama-sama sehat); yang ditandai hanya bergejala, eradikasi, kosong
const labels=['Sehat','Sehat','Bergejala','Eradikasi','Kosong']
const colors=['#cfe9d7','#cfe9d7','#da4445','#48555c','#ffffff']
const methods=['Guided Row Scouting','Manual Zoom Mapping']
// Nama tampilan baris: R03 → B3 (B = Baris). ID data tetap R03 agar catatan lama aman.
const rowName=id=>/^R\d+$/.test(id)?'B'+ +id.slice(1):id
const pad=(n,l=2)=>String(n).padStart(l,'0')
const today=()=>new Date().toLocaleDateString('sv-SE')
const stamp=()=>new Date().toISOString()
const pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'N/A'
const relative=(a,b)=>b?pct(a-b,b):a?'kasus baru dari 0':'—'
// GH baru: jarak antarbaris seragam; rows = jumlah polybag per baris (B1, B2, …); satu polybag = 2 tanaman (A, B)
function makeGh(name,rows,slots,id,store){
 return {...master(),id,name,store,slots,planting:today(),beds:rows.map((n,i)=>[{id:'R'+pad(i+1),n,pitch:14,offset:0,reverse:false}])}
}
function master(){
 return {id:'SIM-02',name:'GH SIM-02',store:'petak0',mode:1,farm:'Kebun',crop:'Tomat',cycle:'T26',planting:'2026-10-01',version:1,slots:2,door:50,gap:6,orientation:'Pintu di bawah',unit:'relatif',margin:14,cell:10,space:6,
 beds:[50,50,48,48,45,45,50,50,38,38,30,30].map((n,i)=>[{id:'R'+pad(i+1),n,pitch:14,offset:0,reverse:false}])}
}
function geometry(c){
 let {margin,cell,space,slots}=c,w=slots*cell,x=margin,h=0,plants=[],rows=[]
 const beds=c.beds.map((group,i)=>{
  let start=x,bed='BED-'+pad(i+1),length=0
  for(let r of group){
   let len=r.offset+r.n*r.pitch
   length=Math.max(length,len)
   let row={...r,bed,x,w,len,items:[]}
   for(let j=1;j<=r.n;j++){
    const pos=c.id+'/'+r.id+'/P'+pad(j,3)
    for(let k=0;k<slots;k++){
     let slot=String.fromCharCode(65+k),key=pos+'/'+slot
     let p={key,id:c.cycle+'/'+key+'/G1',pos,slot,row:r.id,bed,j,x:x+k*cell,y:r.offset+(r.reverse?r.n-j:j-1)*r.pitch}
     plants.push(p);row.items.push(p)
    }
   }
   rows.push(row);x+=w+space
  }
  h=Math.max(h,length)
  let width=x-start-space
  x+=c.gap-space
  return {bed,x:start,width,length}
 })
 return {beds,rows,plants,h,width:x-c.gap+margin,height:h+180,base:h+90,cell}
}
// Sesi baru membawa semua hasil sesi lalu. Eradikasi/kosong terkunci di luar target;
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
