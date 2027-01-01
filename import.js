// Impor CSV rekap lama ke peta. Dua format dikenali:
// 1) Rekap lebar (contoh GH27): blok, baris, no_polybag, tanaman_1_mingguN, tanaman_2_mingguN, … (banyak minggu dalam satu file)
// 2) Master per minggu (contoh GH9): GH, Baris, Nomor_Polybag, Sisi_Kiri, Sisi_Kanan; nomor minggu dari nama file (…Minggu_2.csv)
// Tiap minggu menjadi satu pengamatan (P1, P2, …) berlabel "Minggu N". Tanaman 1/Sisi kiri = A, tanaman 2/Sisi kanan = B.
function parseCsv(text){
 let rows=[],row=[],f='',q=false
 text=text.replace(/^\uFEFF/,'')
 for(let i=0;i<text.length;i++){
  let c=text[i]
  if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
  else if(c==='"')q=true
  else if(c===','){row.push(f);f=''}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f=''}
  else f+=c
 }
 if(f||row.length){row.push(f);rows.push(row)}
 return rows.filter(r=>r.some(v=>v.trim()))
}
// Satu file → daftar {gh, blok, baris, bag, slots, guess, weeks:{N:[tanaman1, tanaman2]}}
// Format yang dikenali:
// - per minggu Sisi_Kiri/Sisi_Kanan (GH9, GH11, GH24, GH31, GH35). Baris "1a"/"1A" = baris 1 di blok A.
//   Minggu dari nama file (…Minggu_2…), atau kolom Minggu; file tanpa nomor minggu dianggap Minggu 1.
//   Polybag berisi 1 tanaman (Jumlah_Tanaman/Tanaman_Per_Polybag = 1): tanaman A = Status_Tanaman_Tunggal, B = kosong.
// - rekap lebar tanaman_1_mingguN/tanaman_2_mingguN (GH27)
// - satu status per polybag: blok, baris, no_polybag, status, kategori (GH1) → 1 posisi per polybag
function readSource(file,text){
 let [head,...rows]=parseCsv(text)
 if(!head)throw file+': file kosong'
 let col={};head.forEach((k,i)=>col[k.trim().toLowerCase()]=i)
 let ghName=((/GH\s*\d+[A-Za-z]?/i.exec(file)||[''])[0]).replace(/\s+/g,'').toUpperCase()
 let fw=+(/minggu[_\s-]*(\d+)/i.exec(file)||[])[1]||0
 const rowOf=v=>{let m=/^\s*(\d+)\s*([A-Za-z]?)\s*$/.exec(v||'');return m?{baris:+m[1],blok:m[2].toUpperCase()}:{baris:NaN,blok:''}}
 const get=(r,k)=>k in col?(r[col[k]]||'').trim():''
 // Satu baris per sisi (GH11 Minggu 9): GH, Baris, Nomor_Polybag, Sisi (Kiri/Kanan), Status → digabung per polybag
 if('sisi' in col&&'status' in col&&'nomor_polybag' in col){
  let m={}
  for(let r of rows){
   let {baris,blok}=rowOf(r[col.baris]),w=fw||+get(r,'minggu')||1,gh=get(r,'gh').toUpperCase()||ghName,bag=+r[col.nomor_polybag]
   let side=/^kir/i.test(get(r,'sisi'))?0:/^kan/i.test(get(r,'sisi'))?1:-1
   if(side<0)continue
   let o=m[gh+'|'+blok+'|'+baris+'|'+bag+'|'+w]??={gh,blok,baris,bag,slots:2,guess:!fw&&!get(r,'minggu'),weeks:{[w]:['','']}}
   o.weeks[w][side]=get(r,'status')
  }
  return Object.values(m)
 }
 if('sisi_kiri' in col&&'sisi_kanan' in col){
  return rows.map(r=>{
   let {baris,blok}=rowOf(r[col.baris]),w=fw||+get(r,'minggu')||1
   let one=(get(r,'jumlah_tanaman')||get(r,'tanaman_per_polybag'))==='1'
   let pair=one?[get(r,'status_tanaman_tunggal')||get(r,'sisi_kiri')||get(r,'sisi_kanan')||'Sehat','Tidak ada tanaman']:[get(r,'sisi_kiri'),get(r,'sisi_kanan')]
   return {gh:get(r,'gh').toUpperCase()||ghName,blok,baris,bag:+r[col.nomor_polybag],slots:2,one,guess:!fw&&!get(r,'minggu'),weeks:{[w]:pair}}
  })
 }
 let weeks=head.map(k=>+(/^tanaman_1_minggu(\d+)$/i.exec(k.trim())||[])[1]).filter(Boolean)
 if(weeks.length&&'baris' in col&&'no_polybag' in col){
  return rows.map(r=>{
   let o={gh:ghName,blok:get(r,'blok'),baris:+r[col.baris],bag:+r[col.no_polybag],slots:2,weeks:{}}
   for(let w of weeks)o.weeks[w]=[r[col['tanaman_1_minggu'+w]],r[col['tanaman_2_minggu'+w]]]
   return o
  })
 }
 if('kategori' in col&&'status' in col&&'no_polybag' in col){
  let w=fw||1
  return rows.map(r=>{
   let st=get(r,'status'),k=get(r,'kategori')
   let v=/^tidak ada tanaman/i.test(st)?'Tidak ada tanaman'
    :/^eradikasi/i.test(st)?(k&&!/^eradikasi$/i.test(k)?k+' - Eradikasi':'Eradikasi')
    :!k||/^tidak tercatat/i.test(k)?'Sehat':k
   return {gh:ghName,blok:get(r,'blok'),baris:+r[col.baris],bag:+r[col.no_polybag],slots:1,guess:!fw,weeks:{[w]:[v]}}
  })
 }
 throw file+': format kolom tidak dikenal'
}
// Nama penyakit di CSV → indeks daftar penyakit; yang belum ada ditambahkan (added)
const importAlias={'late blight':'Phytophthora','late blight (phytophthora)':'Phytophthora',fusarium:'Layu Fusarium','botrytis cinerea':'Botrytis','early blight':'Early blight (Alternaria)'}
function diseaseIndex(list,name,added){
 let n=name.trim().replace(/\s+/g,' '),t=(importAlias[n.toLowerCase()]||n).toLowerCase()
 let i=list.findIndex(d=>[d.name,short(d.name),longName(d.name)||''].some(v=>v.toLowerCase()===t))
 if(i>=0)return i
 let color=spare.find(c=>!list.some(d=>d.color===c))||spare[list.length%spare.length]
 list.push({name:n[0].toUpperCase()+n.slice(1),color,active:true,note:false});added.push(n)
 return list.length-1
}
// Teks status → {s,d,note} atau null (sehat)
function importStatus(v,list,added){
 v=(v||'').trim()
 // "Sehat+TYLCV" = TYLCV: bagian "Sehat" di dalam kombinasi diabaikan
 if(v.includes('+'))v=v.split('+').map(x=>x.trim()).filter(x=>x&&!/^sehat$/i.test(x)).join(' + ')
 let t=v.toLowerCase()
 if(!t||t.startsWith('sehat'))return null
 if(t.startsWith('tidak ada tanaman'))return {s:4,d:[],note:''}
 let era=/eradikasi/i.test(v),notes=[],d=[]
 for(let n of v.replace(/-?\s*eradikasi/ig,'').split('+').map(x=>x.trim()).filter(Boolean)){
  let m=/^(.*?)\s*\((.*)\)$/.exec(n),t2=n.toLowerCase()
  if(m&&!list.some(x=>x.name.toLowerCase()===t2)){n=m[1];notes.push(m[2])}
  d.push(diseaseIndex(list,n,added))
 }
 if(!era&&!d.length)return {s:2,d:[list.findIndex(x=>x.note)],note:v}
 return {s:era?3:2,d:[...new Set(d)],note:notes.join('; ')}
}
// Gabungkan semua file per GH: layout dari baris/polybag terbesar, minggu diurutkan
function importGroups(sources){
 let groups={}
 for(let r of sources){
  if(!r.gh||!r.baris||!r.bag)continue
  let g=groups[r.gh]??={name:r.gh,plants:{},weeks:new Set(),slots:r.slots,guess:false},k=r.blok+'|'+r.baris+'|'+r.bag
  g.slots=Math.max(g.slots,r.slots);if(r.guess)g.guess=true
  let p=g.plants[k]??={blok:r.blok,baris:r.baris,bag:r.bag,weeks:{}}
  // Polybag yang di salah satu minggu tercatat berisi 1 tanaman dianggap 1 tanaman di semua minggu (seperti PPT)
  if(r.one)p.one=true
  for(let w in r.weeks){p.weeks[w]=r.weeks[w];g.weeks.add(+w)}
 }
 return Object.values(groups).map(g=>{
  let names=[...new Set(Object.values(g.plants).map(p=>p.blok))].sort()
  let blocks=names.map((b,bi)=>{
   let rows=[]
   for(let p of Object.values(g.plants))if(p.blok===b)rows[p.baris-1]=Math.max(rows[p.baris-1]||0,p.bag)
   return {key:bi?'K'+(bi+1):'',name:b,flip:true,rows:Array.from(rows,n=>n||1)}
  })
  // Dua blok dengan jumlah baris sama tetapi panjang sangat berbeda (seperti GH35): susun bertumpuk
  let len=blocks.map(b=>Math.max(...b.rows)),stack=blocks.length===2&&blocks[0].rows.length===blocks[1].rows.length&&Math.max(...len)>=1.5*Math.min(...len)
  return {...g,blocks,stack,weeks:[...g.weeks].sort((a,b)=>a-b)}
 })
}
// Kunci blok untuk mencocokkan CSV dengan denah: GH satu blok mengabaikan nama blok, selain itu nama blok (A, B, …)
const blockKeyOf=(names,n)=>names.length===1?'':String(n||'').trim().toUpperCase()
// Nomor minggu pengamatan yang sudah ada: dari label "Minggu N", selain itu nomor pengamatan
const weekOf=s=>+(/minggu\s*(\d+)/i.exec(s.label||'')||[])[1]||s.id
// Bangun pengamatan baru untuk satu GH. Nilai yang sama dengan minggu lalu tetap "terbawa".
// old = pengamatan yang sudah ada di GH tujuan: minggunya dilewati (tidak ditimpa), minggu baru disambung
// ke pengamatan sebelumnya. Hasil: {out: pengamatan baru, skip: minggu yang sudah ada, clash: nomor P terpakai minggu lain}
function importSessions(group,c,list,added,old=[]){
 let g=geometry(c),date=today(),at=stamp(),ids={},out=[],skip=[],clash=[],all=old.slice(),cn=g.blocks.map(b=>b.name),gn=group.blocks.map(b=>b.name)
 let have=new Set(old.map(weekOf)),used=new Set(old.map(s=>s.id))
 g.rows.forEach(r=>r.items.forEach(p=>ids[blockKeyOf(cn,r.blockName)+'|'+r.num+'|'+p.j+'|'+p.slot]=p.id))
 const same=(a,b)=>a.s===b.s&&a.d.length===b.d.length&&a.d.every(i=>b.d.includes(i))&&(a.note||'')===(b.note||'')
 for(let w of group.weeks){
  if(have.has(w)){skip.push(w);continue}
  if(used.has(w)){clash.push(w);continue}
  // targets (daftar tanaman yang bisa diubah) tidak ditampilkan di mana pun; dikosongkan agar hemat ruang penyimpanan
  // Nomor pengamatan = nomor minggu (Minggu 2 = P2), sama dengan rekap/PPT
  let prev=all.filter(x=>x.id<w).reduce((a,x)=>!a||x.id>a.id?x:a,null),s=session(g,date,prev)
  s.id=w;s.previous=prev?.id;s.label='Minggu '+w
  for(let p of Object.values(group.plants)){
   let bk=blockKeyOf(gn,p.blok),pair=p.weeks[w]
   if(!pair)continue
   pair.forEach((txt,k)=>{
    if(c.slots===1&&k)return
    let id=ids[bk+'|'+p.baris+'|'+p.bag+'|'+'AB'[k]];if(!id)return
    // Posisi kedua polybag 1 tanaman: ditandai solo agar tidak masuk dasar persentase
    let v=p.one&&k?{s:4,d:[],note:'',solo:true}:importStatus(txt,list,added),old=s.obs[id]
    // Eradikasi tanpa nama penyakit: pakai penyakit minggu sebelumnya
    if(v?.s===3&&!v.d.length&&prev?.obs[id]?.d?.length)v.d=prev.obs[id].d.slice()
    if(!v){delete s.obs[id];return}
    if(old&&same(old,v)&&!!old.solo===!!v.solo)return
    s.obs[id]={s:v.s,d:v.d,note:v.note,updated:at,...(v.solo?{solo:true}:{}),...(v.s===3?{reason:'Data impor · Minggu '+w,removed:date}:{})}
   })
  }
  s.targets=[];out.push(s);all.push(s)
 }
 return {out,skip,clash}
}
// Masukkan ke GH yang sudah ada: pintu, urutan blok, sisi polybag 001, susunan dan judul tetap dari GH itu.
// GH tanpa catatan: jumlah baris dan polybag per baris mengikuti CSV agar total sama dengan rekap.
// GH yang sudah punya catatan (grow): denah hanya diperluas bila CSV lebih banyak, agar catatan lama tidak terlepas.
// Blok CSV yang tidak ada ditambahkan.
function mergeBlocks(old,gr,grow){
 let ob=blocksOf(old),gn=gr.blocks.map(b=>b.name),on=ob.map(b=>b.name),used=new Set()
 let blocks=ob.map(b=>{
  let src=gr.blocks.find(x=>blockKeyOf(gn,x.name)===blockKeyOf(on,b.name))
  if(!src)return {...b,rows:b.rows.slice()}
  let rows=grow?Array.from({length:Math.max(b.rows.length,src.rows.length)},(_,k)=>Math.max(b.rows[k]||0,src.rows[k]||0)||1):src.rows.slice()
  used.add(src);return {key:b.key,name:b.name,flip:!!b.flip,rows}
 })
 let keys=blocks.map(b=>b.key),k=2
 for(let src of gr.blocks)if(!used.has(src)){while(keys.includes('K'+k))k++;keys.push('K'+k);blocks.push({key:'K'+k,name:src.name||String.fromCharCode(65+blocks.length),flip:true,rows:src.rows.slice()})}
 return blocks
}
const normName=n=>String(n||'').replace(/\s+/g,'').toLowerCase()
// GH tujuan yang sudah punya catatan (grow): pengamatan lama tetap, hanya minggu yang belum ada ditambahkan.
// GH tujuan tanpa catatan sama sekali: pengamatannya diganti seperti GH baru.
function importPlan(gr,i,list,added){
 let id=i>=0?configs[i].id:newId(),c,old=i>=0?db[i]||[]:[],grow=old.some(s=>Object.keys(s.obs||{}).length)
 if(i>=0){c={...configs[i],blocks:mergeBlocks(configs[i],gr,grow),slots:grow?Math.max(configs[i].slots??2,gr.slots):gr.slots};delete c.beds}
 else c=makeGh(gr.name,gr.blocks,gr.slots,id,'petak-'+id,{side:'none',at:.5},{showNames:true,stack:gr.stack})
 let r=importSessions(gr,c,list,added,grow?old:[])
 let data=grow?[...old,...r.out].sort((a,b)=>a.id-b.id):r.out,t=r.out.length?stats(r.out.at(-1),null,geometry(c).plants):null
 return {i,c,data,t,gr,grow,...r}
}
const weekList=w=>'Minggu '+w.join(', ')
function planText(p){
 let w=p.out.map(s=>s.id),name=p.i>=0?esc(configs[p.i].name):''
 let txt=`${p.gr.blocks.length>1?p.gr.blocks.length+' blok · ':''}${p.gr.blocks.reduce((a,b)=>a+b.rows.length,0)} baris · ${num(Object.keys(p.gr.plants).length)} polybag${p.gr.slots===1?' · 1 posisi per polybag':''}<br>`
 txt+=w.length?`${w.length} pengamatan baru: ${weekList(w)} → P${w[0]}${w.length>1?'–P'+w.at(-1):''}${p.gr.guess?' (file tanpa nomor minggu = Minggu 1)':''}<br>Minggu ${w.at(-1)}: ${num(p.t.count[2])} bergejala · ${num(p.t.count[3])} eradikasi · ${num(p.t.count[1])} sehat${p.t.count[4]?' · '+num(p.t.count[4])+' kosong':''}`
  :'<b>Tidak ada minggu baru. GH ini tidak diubah.</b>'
 if(p.skip.length)txt+=`<br>Dilewati, sudah ada di ${name}: ${weekList(p.skip)}`
 if(p.clash.length)txt+=`<br><b>Dilewati, nomor P sudah dipakai minggu lain di ${name}: ${weekList(p.clash)}.</b> Periksa apakah GH tujuan benar.`
 if(p.i<0)return txt
 if(!p.grow)return txt+`<br><b>${name} belum punya catatan: pengamatannya diganti.</b> Denah tetap, jumlah polybag per baris mengikuti CSV.`
 let prev=w.length&&p.data.filter(s=>s.id<w[0]).at(-1)
 if(prev)txt+=`<br>P${w[0]} disambung ke P${prev.id} yang sudah ada.`
 txt+=` Pengamatan lama di ${name} tetap.`
 if(JSON.stringify(blocksOf(configs[p.i]).map(b=>b.rows))!==JSON.stringify(p.c.blocks.map(b=>b.rows)))txt+=' Polybag yang belum ada di denah ditambahkan dari CSV.'
 return txt
}
function retarget(k,i){
 pending[k]=importPlan(pending[k].gr,+i,pending.list,pending.added)
 $('#plan'+k).innerHTML=planText(pending[k])
}
let pending=null
async function importFiles(files){
 if(!files?.length)return
 try{
  // File yang tidak dikenali dilewati (namanya ditampilkan), file lain tetap diimpor
  let sources=[],skipped=[]
  for(let f of [...files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}))){
   if(!/\.csv$/i.test(f.name)){skipped.push(f.name+' (bukan CSV)');continue}
   try{sources.push(...readSource(f.name,await f.text()))}catch(e){skipped.push(String(e.message||e))}
  }
  let groups=importGroups(sources)
  if(!groups.length)throw (skipped.length?skipped.join('; '):'Tidak ada data tanaman yang terbaca')
  let list=diseases.map(d=>({...d})),added=[]
  pending=groups.map(gr=>importPlan(gr,configs.findIndex(c=>normName(c.name)===normName(gr.name)),list,added))
  pending.list=list;pending.added=added
  sheet('<h2>Impor data CSV</h2>'+pending.map((p,k)=>`<section><b>${esc(p.gr.name)}</b><label>Masukkan ke GH<select id="target${k}" onchange="retarget(${k},this.value)"><option value="-1">GH baru: ${esc(p.gr.name)}</option>${configs.map((c,i)=>`<option value="${i}" ${p.i===i?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label><small id="plan${k}">${planText(p)}</small></section>`).join('')+
   (skipped.length?`<p><b>Dilewati (${skipped.length} file):</b> ${skipped.map(esc).join('; ')}</p>`:'')+
   `<p id="newdis">${added.length?'Penyakit baru ditambahkan: '+[...new Set(added)].map(esc).join(', '):''}</p>`+
   `<small>Tanggal tiap pengamatan diisi hari ini; label minggu dari file. Minggu yang sudah ada di GH tujuan dilewati, tidak ditimpa. Denah bisa diubah lagi di Pengaturan → GH.</small><div class="foot">${btn('Batal','dlg.close()')}${btn('Impor','applyImport()','primary')}</div>`)
 }catch(e){toast('Impor gagal: '+(e.message||e));console.error(e)}
 finally{let el=$('#csvIn');if(el)el.value=''}
}
function applyImport(){
 if(!pending)return
 // Dihitung ulang dari data terbaru: HP lain bisa menambah pengamatan selama layar konfirmasi terbuka
 let plans=pending.map(p=>importPlan(p.gr,p.i,pending.list,pending.added)).filter(p=>p.out.length)
 if(!plans.length)return toast('Tidak ada minggu baru untuk diimpor')
 let tg=plans.map(p=>p.i).filter(i=>i>=0)
 if(new Set(tg).size<tg.length)return toast('Dua data diarahkan ke GH yang sama. Pilih GH lain.')
 let list=configs.slice(),stores=[]
 for(let p of plans){
  if(!write(p.c.store,p.data)){stores.forEach(drop);toast('Impor gagal: ruang penyimpanan browser penuh');return}
  if(p.i<0)stores.push(p.c.store)
  if(p.i>=0)list[p.i]=p.c;else{p.i=list.length;list.push(p.c)}
 }
 if(!write('petakGH',list)||!write('petakDiseases',pending.list)){stores.forEach(drop);toast('Impor gagal: ruang penyimpanan browser penuh');return}
 diseases=pending.list;configs=list;maps=configs.map(geometry)
 for(let p of plans)db[p.i]=p.data
 let first=plans[0].i,names=plans.map(p=>p.c.name).join(', ')
 log('impor csv',names);pending=null;dlg.close()
 pick(first,2);toast('✓ Diimpor · '+names)
}
