// Catatan menyimpan nomor urut penyakit: jangan hapus atau ubah urutan, cukup nonaktifkan
// Daftar kebun versi 2; ditambahkan setelah lima bawaan lama agar nomor catatan lama tidak bergeser
const diseaseList=[['TYLCV (Tomato Yellow Leaf Curl Virus)','#c10020'],['ToBRFV (Tomato Brown Rugose Fruit Virus)','#7f180d'],['ToMV (Tomato Mosaic Virus)','#f6768e'],['CMV (Cucumber Mosaic Virus)','#b32851'],['TSWV (Tomato Spotted Wilt Virus)','#f13a13'],['PepMV (Pepino Mosaic Virus)','#803e75'],['Early blight (Alternaria)','#593315'],['Layu Fusarium','#00538a'],['Layu bakteri','#53377a'],['Late blight (Phytophthora)','#cea262'],['Cercospora','#ff6800'],['Powdery mildew','#ff7a5c'],['Botrytis cinerea','#f4c800'],['White mold','#a6bdd7']]
const dz=s=>Math.max(0,diseases.findIndex(d=>d.name.startsWith(s)))
let diseases=[['Suspek virus','#da4445'],['Suspek Botrytis','#ef8a17'],['Suspek powdery mildew','#7b4fd0'],['Gejala layu','#2a7fd4'],['Lainnya','#f2c500']].map(([name,color],i)=>({name,color,active:true,note:i===4}))
const labels=['Belum diperiksa','Tanpa gejala','Bergejala','Eradikasi','Kosong']
const colors=['#d7dfdd','#219465','#da4445','#48555c','#ffffff']
const methods=['Guided Row Scouting','Manual Zoom Mapping']
// Nama tampilan baris: R03 → B3 (satu bedengan = satu baris). ID data tetap R03 agar catatan lama aman.
const rowName=id=>/^R\d+$/.test(id)?'B'+ +id.slice(1):id
const pad=(n,l=2)=>String(n).padStart(l,'0')
const today=()=>new Date().toLocaleDateString('sv-SE')
const stamp=()=>new Date().toISOString()
const pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'N/A'
const relative=(a,b)=>b?pct(a-b,b):a?'kasus baru dari 0':'—'
function master(mode){
 return {id:'SIM-0'+(mode+1),name:'GH SIM-0'+(mode+1),mode,farm:'Kebun demo',crop:'Tomat',cycle:'T26',planting:'2026-10-01',version:1,slots:2,door:50,gap:6,orientation:'Pintu di bawah',unit:'relatif',margin:14,cell:10,space:6,
 beds:[50,48,45,50,38,30].map((n,i)=>[0,1].map(j=>({id:'R'+pad(i*2+j+1),n,pitch:14,offset:0,reverse:false})))}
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
function session(g,date,prev){
 let obs={},targets=[]
 for(let p of g.plants){
  let o=prev?.obs[p.id]
  if(o?.s>=3)obs[p.id]={...o,carried:true}
  else targets.push(p.id)
 }
 return {id:prev?prev.id+1:1,date,previous:prev?.id,targets,obs,history:[]}
}
function seed(g){
 let a=session(g,'2026-12-07')
 const record=(s,d=[],date=a.date)=>({s,d,updated:date+'T08:00:00+07:00',note:'',reason:s===3?'Simulasi':'',removed:s===3?date:''})
 g.plants.forEach(({id,row,j},i)=>{
  if(i%79===0)return
  a.obs[id]=i%103===0?record(3):i%157===0?record(4):i%37===0||row==='R04'&&j>=13&&j<=19?record(2,[dz(['TYLCV','Early blight','Botrytis'][i%3])]):record(1)
 })
 let b=session(g,'2026-12-14',a)
 g.plants.forEach(({id,row,j},i)=>{
  if(b.obs[id]||i%5===0||i>780||['R03','R09'].includes(row)&&[12,35].includes(j))return
  let old=a.obs[id]
  b.obs[id]=i%111===0?record(3,[],b.date):i%61===0||row==='R07'&&j>=21&&j<=25?record(2,[dz('TYLCV'),dz('Layu Fusarium')],b.date):old?.s===2&&i%2?record(2,old.d,b.date):record(1,[],b.date)
 })
 return [a,b]
}
function stats(s,prev,plants,f=-1){
 let t={count:[0,0,0,0,0],target:0,done:0,cases:0,fresh:0,continued:0,gone:0,removed:0,first:0}
 let ids=new Set(s.targets)
 const has=o=>o?.s===2&&(f<0||o.d.includes(f))
 const live=o=>o?.s===1||o?.s===2
 for(let {id} of plants){
  let o=s.obs[id],a=prev?.obs[id]
  t.count[o?.s||0]++
  if(ids.has(id)){t.target++;if(o?.s)t.done++}
  if(has(o)){t.cases++;t[!live(a)?'first':has(a)?'continued':'fresh']++}
  if(has(a)&&live(o)&&!has(o))t.gone++
  if(o?.s===3&&live(a))t.removed++
 }
 t.exam=t.count[1]+t.count[2]
 t.inc=pct(t.cases,t.exam)
 return t
}
