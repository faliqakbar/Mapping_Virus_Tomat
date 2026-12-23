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
 return [...[1,3,4].map(k=>[labels[k],colors[k]]),...diseases.filter((d,k)=>k!==i&&d.active).map(d=>[d.name,d.color])].find(([,c])=>close(c))?.[0]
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
const maxRows=200,maxBags=500,sides=[['top','Atas'],['bottom','Bawah'],['left','Kiri'],['right','Kanan'],['none','Tidak ada']]
const hasRecords=i=>i>=0&&db[i].some(s=>Object.keys(s.obs).length)
const formBlock=b=>({key:b.key,name:b.name,flip:!!b.flip,rows:b.rows.slice(),keep:b.rows.slice()})
function editGh(i){
 let c=configs[i]
 // Satu polybag selalu 2 tanaman (A dan B); keep menyimpan isian baris yang sempat dikurangi saat mengetik
 form0=c?{name:c.name,slots:c.slots||2,blocks:blocksOf(c).map(formBlock),door:{...doorOf(c)},stack:!!c.stack,showNames:c.showNames!==false,title:c.title||''}
  :{name:'GH '+(configs.length+1),slots:2,blocks:[formBlock({key:'',name:'',rows:Array(12).fill(40)})],door:{side:'top',at:1},stack:false,showNames:true,title:''}
 editing=i;tab=1;go(3)
}
function ghList(){
 app.innerHTML=tabs()+'<div><h1>Daftar GH</h1><small>Semua GH memakai Manual Zoom Mapping. Tiap GH punya pengamatan dan catatan sendiri.</small></div><section>'+
 configs.map((c,i)=>{let g=maps[i];return `<div class="line"><div><b>${esc(c.name)}</b><small>${g.blocks.length>1?g.blocks.length+' blok · ':''}${g.nRows} baris · ${num(g.plants.length/c.slots)} polybag · ${num(g.plants.length)} tanaman${hasRecords(i)?' · ada catatan':''}</small></div>${btn('Ubah','editGh('+i+')')}</div>`}).join('')+'</section>'+
 btn('+ Tambah GH','editGh(-1)','primary')+
 btn('Impor data CSV',"$('#csvIn').click()")+'<input type="file" id="csvIn" accept=".csv,text/csv" multiple hidden onchange="importFiles(this.files)">'+
 '<small>Impor rekap lama: pilih semua file CSV satu GH sekaligus (contoh GH27_rekap_…_Minggu11.csv, atau GH9_Master_Minggu_2.csv sampai _8). Tiap minggu menjadi satu pengamatan.</small>'
}
const rowInputs=bi=>form0.blocks[bi].rows.map((n,i)=>`<label>B${i+1}<input type="number" inputmode="numeric" required min="1" max="${maxBags}" value="${n}" oninput="setBag(${bi},${i},this)"></label>`).join('')
const blockSum=b=>b.rows.length+' baris · '+num(b.rows.reduce((a,n)=>a+n,0))+' polybag'
function blockHTML(b,bi){
 let many=form0.blocks.length>1,same=b.rows.every(n=>n===b.rows[0])
 return `<details class="blk" open><summary>${many||b.name?esc(blockLabel(b.name||'?')):'Baris dan polybag'}<small id="sum${bi}">${blockSum(b)}</small></summary><div class="in">
 ${many||b.name?`<label>Nama blok<input maxlength="20" ${many?'required':''} value="${esc(b.name)}" placeholder="mis. A" oninput="form0.blocks[${bi}].name=this.value;preview()"></label>`:''}
 <label>Jumlah baris</label><div class="line stepper"><button type="button" class="icon" aria-label="Kurangi satu baris" onclick="stepRows(${bi},-1)">−</button><input id="rowCount${bi}" aria-label="Jumlah baris" type="number" inputmode="numeric" required min="1" max="${maxRows}" value="${b.rows.length}" oninput="setRows(${bi},this)"><button type="button" class="icon" aria-label="Tambah satu baris" onclick="stepRows(${bi},1)">+</button></div>
 <div class="grid"><label>Polybag per baris<input id="allN${bi}" type="number" inputmode="numeric" min="1" max="${maxBags}" value="${b.rows[0]}"></label><button type="button" class="fillrow" onclick="setAll(${bi})">Terapkan ke semua baris</button></div>
 <label>Polybag 001 di sisi<select onchange="form0.blocks[${bi}].flip=this.value==='1';preview()">${options(['Kanan','Kiri'],b.flip?1:0)}</select></label>
 <details ${same?'':'open'}><summary>Polybag tiap baris<small>bila panjang baris berbeda</small></summary><div class="grid rowsn" id="rowsN${bi}">${rowInputs(bi)}</div></details>
 ${many?btn('Hapus blok ini','removeBlock('+bi+')','danger'):''}</div></details>`
}
function ghEditor(){
 let d=form0.door
 app.innerHTML=tabs()+`<div class="line start"><button class="icon" aria-label="Kembali ke daftar GH" onclick="editing=null;builder()">‹</button><div><h1>${editing<0?'Tambah GH':'Ubah GH'}</h1><small>${editing<0?'Pengamatan P1 dimulai hari ini setelah disimpan.':esc(configs[editing].name)}</small></div></div>
 ${hasRecords(editing)?'<p class="warn">GH ini sudah punya catatan. Baris, polybag dan blok bisa ditambah kapan saja; catatan lama tetap di tempatnya. Mengurangi hanya bisa untuk bagian yang belum punya catatan.</p>':''}
 <div id="editor"><section><label>Nama GH<input id="ghName" required maxlength="40" value="${esc(form0.name)}" oninput="form0.name=this.value;preview()"></label><label>Judul peta laporan (opsional)<input id="ghTitle" maxlength="80" placeholder="mis. Pemetaan penyakit pada tanaman tomat beef" value="${esc(form0.title)}" oninput="form0.title=this.value"></label><small>${form0.slots===1?'Setiap polybag dicatat sebagai 1 posisi.':'Setiap polybag berisi 2 tanaman: A dan B.'} Maksimal ${maxRows} baris, ${maxBags} polybag per baris.</small></section>
 ${form0.blocks.map(blockHTML).join('')}
 ${form0.blocks.length>1?`<section><b>Susunan blok</b><label>Letak blok<select id="stack" onchange="form0.stack=this.value==='1';preview()">${options(['Berdampingan (kiri – kanan)','Bertumpuk (atas – bawah)'],form0.stack?1:0)}</select></label><label class="check"><input id="showNames" type="checkbox" ${form0.showNames?'checked':''} onchange="form0.showNames=this.checked;preview()">Tampilkan nama blok di peta</label></section>`:''}
 ${btn('+ Tambah blok','addBlock()')}
 <section><b>Pintu</b><div class="grid"><label>Sisi<select id="doorSide" onchange="form0.door.side=this.value;doorUI()">${sides.map(([v,l])=>`<option value="${v}" ${d.side===v?'selected':''}>${l}</option>`).join('')}</select></label><label>Posisi<input id="doorAt" type="range" min="0" max="100" value="${Math.round(d.at*100)}" oninput="form0.door.at=this.value/100;preview()"></label></div><small id="doorHint"></small></section></div>
 <h3 id="total" role="status"></h3><div class="map"><canvas class="doordrag"></canvas></div><small>Pratinjau sama seperti peta Scouting: B1 di bawah. Seret penanda PINTU ke sisi mana pun untuk memindahkannya.</small>
 ${btn('Simpan GH','saveGh()','primary')}${editing>=0?configs.length>1?btn('Hapus GH ini','removeGh()','danger'):'<small class="center">GH terakhir tidak bisa dihapus. Tambah GH baru dulu, lalu hapus GH ini.</small>':''}`
 doorUI()
}
function doorUI(){
 let none=form0.door.side==='none'
 $('#doorAt').disabled=none
 $('#doorHint').textContent=none?'GH ini tidak memakai pintu.':'Posisi di sepanjang sisi: '+(['left','right'].includes(form0.door.side)?'atas → bawah':'kiri → kanan')+'.'
 preview()
}
// Seret di pratinjau: sisi terdekat dari titik sentuh menjadi sisi pintu
function dragDoor(el){
 let on=false
 const move=e=>{
  let b=mapBox,r=el.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top
  if(!b||form0.door.side==='none')return
  let dist={top:Math.abs(py-b.y0),bottom:Math.abs(py-b.y1),left:Math.abs(px-b.x0),right:Math.abs(px-b.x1)}
  let side=Object.keys(dist).sort((a,c)=>dist[a]-dist[c])[0],v=side==='top'||side==='bottom'?(px-b.x0)/(b.x1-b.x0):(py-b.y0)/(b.y1-b.y0)
  form0.door={side,at:Math.round(Math.max(0,Math.min(1,v))*100)/100}
  $('#doorSide').value=side;$('#doorAt').value=Math.round(form0.door.at*100);$('#doorHint').textContent='Posisi di sepanjang sisi: '+(['left','right'].includes(side)?'atas → bawah':'kiri → kanan')+'.'
  preview()
 }
 el.onpointerdown=e=>{on=true;el.setPointerCapture?.(e.pointerId);move(e)}
 el.onpointermove=e=>{if(on)move(e)}
 el.onpointerup=el.onpointercancel=()=>on=false
}
function syncBlock(bi){$('#rowsN'+bi).innerHTML=rowInputs(bi);$('#sum'+bi).textContent=blockSum(form0.blocks[bi]);preview()}
function setBag(bi,i,el){let b=form0.blocks[bi];b.rows[i]=b.keep[i]=+el.value;$('#sum'+bi).textContent=blockSum(b);preview()}
// Ubah jumlah baris tanpa membuang isian: baris yang sempat dikurangi kembali dengan angkanya semula
function resize(bi,n){
 let b=form0.blocks[bi],last=b.keep.at(-1)||40
 b.rows=Array.from({length:n},(_,i)=>b.keep[i]??last)
 b.keep=b.rows.concat(b.keep.slice(n))
 syncBlock(bi)
}
function setRows(bi,el){
 let n=+el.value
 if(!el.validity.valid||!n)return preview()
 resize(bi,n)
}
function stepRows(bi,d){
 let n=Math.min(maxRows,Math.max(1,form0.blocks[bi].rows.length+d))
 $('#rowCount'+bi).value=n;resize(bi,n)
}
function setAll(bi){
 let el=$('#allN'+bi),n=+el.value,b=form0.blocks[bi]
 if(!el.validity.valid||!n)return toast('Isi polybag per baris 1–'+maxBags)
 b.rows=b.rows.map(()=>n);b.keep=b.rows.slice();syncBlock(bi)
}
// Blok baru memakai jumlah baris blok terakhir; kunci blok dipakai di ID tanaman agar nama blok bebas diganti
function addBlock(){
 let B=form0.blocks,used=B.map(b=>b.key),k=2
 while(used.includes('K'+k))k++
 if(B.length===1&&!B[0].name.trim())B[0].name='A'
 let letter=String.fromCharCode(65+B.length),last=B.at(-1)
 B.push(formBlock({key:'K'+k,name:letter,rows:Array(last.rows.length).fill(last.rows[0]||40)}))
 ghEditor();document.querySelectorAll('details.blk').item(B.length-1)?.scrollIntoView({block:'start'})
}
function removeBlock(bi){form0.blocks.splice(bi,1);ghEditor()}
const nameTaken=name=>configs.some((c,i)=>i!==editing&&c.name.trim().toLowerCase()===name.toLowerCase())
// Tanaman yang akan hilang (baris/polybag/blok dikurangi) tidak boleh punya catatan di pengamatan mana pun
function blocked(){
 if(editing<0)return ''
 for(let r of maps[editing].rows){
  let fb=form0.blocks.find(b=>b.key===r.blockKey),n=fb?fb.rows[r.num-1]||0:0
  let p=r.items.find(p=>p.j>n&&db[editing].some(s=>s.obs[p.id]))
  if(p)return place(p)+' · polybag '+pad(p.j,3)+' sudah punya catatan, jadi '+(!fb?'blok itu':n?'polybag baris itu':'baris itu')+' tidak bisa dikurangi.'
 }
 return ''
}
const look=()=>({stack:form0.stack,showNames:form0.showNames,title:form0.title})
function draftGh(){return makeGh(form0.name.trim(),form0.blocks,form0.slots,'PREVIEW','',{...form0.door},look())}
function preview(){
 let name=form0.name.trim(),bags=form0.blocks.reduce((a,b)=>a+b.rows.reduce((x,n)=>x+n,0),0),plants=bags*form0.slots
 let names=form0.blocks.map(b=>b.name.trim().toLowerCase())
 let err=Array.from(document.querySelectorAll('#editor input')).some(e=>!e.validity.valid)?'Lengkapi isian dan periksa batas angka.':!name?'Nama GH wajib diisi.':nameTaken(name)?'Nama GH sudah dipakai.':
  form0.blocks.length>1&&new Set(names).size<names.length?'Nama blok harus berbeda.':plants>20000?'Maksimal 20.000 tanaman per GH.':blocked()
 let rows=Math.max(...form0.blocks.map(b=>b.rows.length))
 $('#total').textContent=err||(form0.blocks.length>1?form0.blocks.length+' blok · ':'')+rows+' baris · '+num(bags)+' polybag · '+num(plants)+' tanaman'
 $('#total').className=err?'err':''
 $('#app .map').hidden=!!err
 if(!err){let c=draftGh();mountMap(geometry(c),null,'preview',c);dragDoor($('#app canvas'))}
 return !err
}
function newId(){let id;do id='GH-'+Date.now().toString(36).slice(-4).toUpperCase()+Math.floor(Math.random()*36).toString(36).toUpperCase();while(configs.some(c=>c.id===id));return id}
function saveGh(){
 if(!preview()){$('#total').scrollIntoView({block:'center'});return toast($('#total').textContent)}
 let i=editing,name=form0.name.trim(),old=configs[i],list=configs.slice(),id=old?.id||newId()
 let fresh=makeGh(name,form0.blocks,form0.slots,id,old?.store||'petak-'+id,{...form0.door},look()),c=old?{...old,name,slots:form0.slots,blocks:fresh.blocks,door:fresh.door,stack:fresh.stack,showNames:fresh.showNames,title:fresh.title}:fresh
 delete c.beds
 if(i<0)list.push(c);else list[i]=c
 let k=i<0?list.length-1:i,g=geometry(c),data,added=0
 if(old){
  // ID tanaman tetap (blok + baris + polybag + A/B), jadi catatan lama tidak bergeser.
  // Tanaman baru masuk target pengamatan berjalan; yang dihapus (tanpa catatan) keluar dari target.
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
