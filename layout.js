let tab=0
const spare=['#c2378f','#8a5a2b','#00a3b4','#1b2f8f','#ff9e9e','#b5a100','#5c1a1a','#e36bd2']
const tabs=()=>'<div class="seg" role="group" aria-label="Pengaturan">'+['Penyakit','GH'].map((n,i)=>`<button class="${tab===i?'active':''}" aria-pressed="${tab===i}" onclick="tab=${i};builder();window.scrollTo(0,0)">${n}</button>`).join('')+'</div>'
function keepDiseases(next,msg){
 if(!write('petakDiseases',next))return false
 diseases=next;toast(msg);return true
}
const patch=(i,data)=>diseases.map((d,k)=>k===i?{...d,...data}:d)
// Simpan tanpa menggambar ulang agar ketukan ke isian berikutnya tidak hilang
function renameDisease(i,el){
 let name=el.value.trim().replace(/\s+/g,' ')
 let bad=!name?'Nama tidak boleh kosong':diseases.some((d,k)=>k!==i&&d.name.toLowerCase()===name.toLowerCase())?'Nama itu sudah dipakai':''
 if(bad)toast(bad)
 if(bad||name!==diseases[i].name&&!keepDiseases(patch(i,{name}),'Nama tersimpan'))name=diseases[i].name
 el.value=name
}
function near(i,color){
 const rgb=c=>[1,3,5].map(k=>parseInt(c.slice(k,k+2),16))
 const close=c=>Math.hypot(...rgb(c).map((v,k)=>v-rgb(color)[k]))<70
 return [...[0,1,3,4].map(k=>[labels[k],colors[k]]),...diseases.filter((d,k)=>k!==i&&d.active).map(d=>[d.name,d.color])].find(([,c])=>close(c))?.[0]
}
function colorDisease(i,el){
 let same=near(i,el.value)
 if(!keepDiseases(patch(i,{color:el.value}),same?'Tersimpan, tetapi warnanya mirip "'+same+'"':'Warna tersimpan'))el.value=diseases[i].color
}
function addDisease(){
 let n=1,name=()=>'Penyakit baru'+(n>1?' '+n:'')
 while(diseases.some(d=>d.name.toLowerCase()===name().toLowerCase()))n++
 let color=spare.find(c=>!diseases.some(d=>d.color===c))||spare[diseases.length%spare.length]
 if(!keepDiseases([...diseases,{name:name(),color,active:true,note:false}],'Ditambahkan. Ketik namanya.'))return
 builder();let el=document.querySelector('#disease'+(diseases.length-1));el.focus();el.select()
}
function toggleDisease(i,active){if(keepDiseases(patch(i,{active}),active?'Diaktifkan lagi':'Dinonaktifkan. Catatan lama tetap ada.'))builder()}
function diseaseSettings(){
 let off=diseases.map((d,i)=>i).filter(i=>!diseases[i].active)
 app.innerHTML=tabs()+'<div><h1>Daftar penyakit</h1><small>Ketuk kotak warna atau nama untuk mengubah. Tersimpan otomatis di HP ini.</small></div><section>'+
 order().map(i=>[diseases[i],i]).map(([d,i])=>d.active?`<div class="line disease"><input type="color" aria-label="Warna ${esc(d.name)}" value="${esc(d.color)}" onchange="colorDisease(${i},this)"><input id="disease${i}" aria-label="Nama penyakit" maxlength="40" enterkeyhint="done" value="${esc(d.name)}" onchange="renameDisease(${i},this)" onkeydown="if(event.key==='Enter')this.blur()">${d.note?'<small class="must">wajib catatan</small>':`<button class="icon danger" aria-label="Nonaktifkan ${esc(d.name)}" onclick="toggleDisease(${i},false)">✕</button>`}</div>`:'').join('')+'</section>'+
 btn('+ Tambah penyakit','addDisease()','primary')+
 (off.length?'<h3>Dinonaktifkan</h3><section>'+off.map(i=>`<div class="line"><span><i class="dot" style="${paint([i])}"></i>${esc(diseases[i].name)}</span>${btn('Aktifkan','toggleDisease('+i+',true)')}</div>`).join('')+'</section>':'')+
 '<small>Mengganti nama atau warna juga mengubah tampilan catatan lama. Untuk penyakit yang berbeda, tambahkan yang baru. Penyakit yang dinonaktifkan hilang dari form, tetapi catatan lamanya tetap ada di laporan.</small>'
}
// Pengaturan → GH: daftar GH, tambah, ubah, hapus. editing: null = daftar, -1 = GH baru, i = ubah GH ke-i
let editing=null,form0=null
const rowsOf=c=>c.beds.flat().map(r=>r.n)
const maxRows=200,maxBags=500
const hasRecords=i=>i>=0&&db[i].some(s=>Object.keys(s.obs).length)
function editGh(i){
 let c=configs[i]
 // Satu polybag selalu 2 tanaman (A dan B); keep menyimpan isian baris yang sempat dikurangi saat mengetik
 form0=c?{name:c.name,rows:rowsOf(c),slots:2}:{name:'GH '+(configs.length+1),rows:Array(12).fill(40),slots:2}
 form0.keep=form0.rows.slice()
 editing=i;tab=1;go(3)
}
function ghList(){
 app.innerHTML=tabs()+'<div><h1>Daftar GH</h1><small>Semua GH memakai Manual Zoom Mapping. Tiap GH punya pengamatan dan catatan sendiri.</small></div><section>'+
 configs.map((c,i)=>{let g=maps[i];return `<div class="line"><div><b>${esc(c.name)}</b><small>${g.rows.length} baris · ${g.plants.length/c.slots} polybag · ${g.plants.length.toLocaleString('id-ID')} tanaman${hasRecords(i)?' · ada catatan':''}</small></div>${btn('Ubah','editGh('+i+')')}</div>`}).join('')+'</section>'+
 btn('+ Tambah GH','editGh(-1)','primary')
}
const rowInputs=()=>form0.rows.map((n,i)=>`<label>B${i+1}<input type="number" inputmode="numeric" required min="1" max="${maxBags}" value="${n}" oninput="form0.rows[${i}]=form0.keep[${i}]=+this.value;preview()"></label>`).join('')
function ghEditor(){
 let same=form0.rows.every(n=>n===form0.rows[0])
 app.innerHTML=tabs()+`<div class="line start"><button class="icon" aria-label="Kembali ke daftar GH" onclick="editing=null;builder()">‹</button><div><h1>${editing<0?'Tambah GH':'Ubah GH'}</h1><small>${editing<0?'Pengamatan P1 dimulai hari ini setelah disimpan.':esc(configs[editing].name)}</small></div></div>
 ${hasRecords(editing)?'<p class="warn">GH ini sudah punya catatan. Baris dan polybag bisa ditambah kapan saja; catatan lama tetap di tempatnya. Mengurangi hanya bisa untuk baris atau polybag yang belum punya catatan.</p>':''}
 <div id="editor"><section><label>Nama GH<input id="ghName" required maxlength="40" value="${esc(form0.name)}" oninput="form0.name=this.value;preview()"></label>
 <label>Jumlah baris</label><div class="line stepper"><button type="button" class="icon" aria-label="Kurangi satu baris" onclick="stepRows(-1)">−</button><input id="rowCount" aria-label="Jumlah baris" type="number" inputmode="numeric" required min="1" max="${maxRows}" value="${form0.rows.length}" oninput="setRows(this)"><button type="button" class="icon" aria-label="Tambah satu baris" onclick="stepRows(1)">+</button></div>
 <div class="grid"><label>Polybag per baris<input id="allN" type="number" inputmode="numeric" min="1" max="${maxBags}" value="${form0.rows[0]}"></label><button type="button" class="fillrow" onclick="setAll()">Terapkan ke semua baris</button></div>
 <small>Setiap polybag berisi 2 tanaman: A dan B. Maksimal ${maxRows} baris, ${maxBags} polybag per baris.</small></section>
 <details ${same?'':'open'}><summary>Polybag tiap baris<small>bila panjang baris berbeda</small></summary><div class="in"><div class="grid rowsn" id="rowsN">${rowInputs()}</div></div></details></div>
 <h3 id="total" role="status"></h3><div class="map"><canvas></canvas></div><small>Pratinjau sama seperti peta Scouting: polybag 001 di sisi pintu (kanan), B1 di bawah.</small>
 ${btn('Simpan GH','saveGh()','primary')}${editing>=0?configs.length>1?btn('Hapus GH ini','removeGh()','danger'):'<small class="center">GH terakhir tidak bisa dihapus. Tambah GH baru dulu, lalu hapus GH ini.</small>':''}`
 preview()
}
// Ubah jumlah baris tanpa membuang isian: baris yang sempat dikurangi kembali dengan angkanya semula
function resize(n){
 let last=form0.keep.at(-1)||40
 form0.rows=Array.from({length:n},(_,i)=>form0.keep[i]??last)
 form0.keep=form0.rows.concat(form0.keep.slice(n))
 $('#rowsN').innerHTML=rowInputs();preview()
}
function setRows(el){
 let n=+el.value
 if(!el.validity.valid||!n)return preview()
 resize(n)
}
function stepRows(d){
 let n=Math.min(maxRows,Math.max(1,form0.rows.length+d))
 $('#rowCount').value=n;resize(n)
 if(d>0)$('#rowsN').lastElementChild?.scrollIntoView({block:'nearest'})
}
function setAll(){
 let el=$('#allN'),n=+el.value
 if(!el.validity.valid||!n)return toast('Isi polybag per baris 1–'+maxBags)
 form0.rows=form0.rows.map(()=>n);form0.keep=form0.rows.slice();$('#rowsN').innerHTML=rowInputs();preview()
}
const nameTaken=name=>configs.some((c,i)=>i!==editing&&c.name.trim().toLowerCase()===name.toLowerCase())
// Tanaman yang akan hilang karena baris/polybag dikurangi tidak boleh punya catatan di sesi mana pun
function blocked(){
 if(editing<0)return ''
 let gone=maps[editing].rows.flatMap((r,i)=>r.items.filter(p=>p.j>(form0.rows[i]||0)))
 let p=gone.find(p=>db[editing].some(s=>s.obs[p.id]))
 return p?rowName(p.row)+' · polybag '+pad(p.j,3)+' sudah punya catatan, jadi '+(form0.rows[maps[editing].rows.findIndex(r=>r.id===p.row)]?'polybag baris itu':'baris itu')+' tidak bisa dikurangi.':''
}
function preview(){
 let name=form0.name.trim(),bags=form0.rows.reduce((a,n)=>a+n,0),plants=bags*form0.slots
 let err=Array.from(document.querySelectorAll('#editor input')).some(e=>!e.validity.valid)?'Lengkapi isian dan periksa batas angka.':!name?'Nama GH wajib diisi.':nameTaken(name)?'Nama GH sudah dipakai.':plants>20000?'Maksimal 20.000 tanaman per GH.':blocked()
 $('#total').textContent=err||form0.rows.length+' baris · '+bags+' polybag · '+plants.toLocaleString('id-ID')+' tanaman'
 $('#total').className=err?'err':''
 $('#app .map').hidden=!!err
 if(!err){let c=makeGh(name,form0.rows,form0.slots,'PREVIEW','');mountMap(geometry(c),null,'preview',c)}
 return !err
}
function newId(){let id;do id='GH-'+Date.now().toString(36).slice(-4).toUpperCase()+Math.floor(Math.random()*36).toString(36).toUpperCase();while(configs.some(c=>c.id===id));return id}
function saveGh(){
 if(!preview()){$('#total').scrollIntoView({block:'center'});return toast($('#total').textContent)}
 let i=editing,name=form0.name.trim(),old=configs[i],list=configs.slice(),id=old?.id||newId()
 let fresh=makeGh(name,form0.rows.slice(),2,id,old?.store||'petak-'+id),c=old?{...old,name,slots:2,beds:fresh.beds}:fresh
 if(i<0)list.push(c);else list[i]=c
 let k=i<0?list.length-1:i,g=geometry(c),data,added=0
 if(old){
  // ID tanaman tetap (baris + polybag + A/B), jadi catatan lama tidak bergeser.
  // Tanaman baru masuk target sesi berjalan; yang dihapus (tanpa catatan) keluar dari target.
  let ids=new Set(g.plants.map(p=>p.id)),known=new Set(maps[i].plants.map(p=>p.id)),plus=g.plants.filter(p=>!known.has(p.id)).map(p=>p.id)
  added=plus.length
  data=db[i].map((s,n)=>({...s,targets:[...s.targets.filter(t=>ids.has(t)),...(n===db[i].length-1?plus:[])]}))
 }else data=[session(g,today())]
 if(!write(c.store,data))return
 if(!write('petakGH',list))return
 configs=list;maps[k]=g;db[k]=data
 log(i<0?'tambah gh':'ubah gh',c.id);editing=null
 toast(i<0?'GH ditambahkan · '+name:'GH tersimpan · '+name+(added?' · +'+added+' tanaman baru':''))
 pick(k,i<0?0:3)
}
function removeGh(){
 let i=editing,c=configs[i]
 ask('Hapus '+esc(c.name)+'?','GH ini beserta semua pengamatan dan catatannya akan dihapus dari HP ini. Unduh CSV dulu bila perlu. Tindakan ini tidak bisa dibatalkan.','Hapus GH',()=>{
  let list=configs.filter((v,k)=>k!==i)
  if(!write('petakGH',list))return
  drop(c.store);configs=list;maps.splice(i,1);db.splice(i,1)
  gh=Math.min(gh>i?gh-1:gh,configs.length-1)
  log('hapus gh',c.id);editing=null;toast('GH dihapus · '+c.name)
  pick(gh,3)
 },'danger')
}
function builder(){
 if(!tab){diseaseSettings();return}
 if(editing!==null&&!configs[editing]&&editing!==-1)editing=null
 if(editing===null)ghList();else ghEditor()
}
