const $=q=>document.querySelector(q),app=$('#app'),dlg=$('dialog')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const btn=(name,action,cls='',disable=false)=>`<button class="${cls}" onclick="${action}" ${disable?'disabled':''}>${name}</button>`
let timer
function toast(msg,undo){
 let el=$('output');el.textContent=msg;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,undo?6000:3000)
 if(!undo)return
 let b=document.createElement('button');b.textContent='Urungkan';b.onclick=()=>{el.hidden=true;undo()};el.append(b)
}
// Pengamatan (daftar sesi) disimpan terkompresi per sesi dengan lz-string: ±20x lebih kecil, agar muat di batas ±5 MB
// localStorage. Hanya sesi yang berubah yang dikompres ulang (packMemo: JSON sesi → hasil kompres). Format cloud tetap.
const lzTag='lz1\u0001',lzSep='\u0001',packMemo={}
const isSessions=v=>Array.isArray(v)&&v.length>0&&v.every(s=>s&&typeof s==='object'&&'obs' in s)
function encode(k,v){
 if(!window.LZString||!isSessions(v))return JSON.stringify(v)
 let old=packMemo[k]||new Map(),next=new Map()
 let parts=v.map(s=>{let j=JSON.stringify(s),c=old.get(j)??LZString.compressToUTF16(j);next.set(j,c);return c})
 packMemo[k]=next
 return lzTag+parts.join(lzSep)
}
function decode(k,raw){
 if(raw==null||!raw.startsWith(lzTag))return JSON.parse(raw)
 let memo=new Map(),v=raw.slice(lzTag.length).split(lzSep).map(c=>{let j=LZString.decompressFromUTF16(c);memo.set(j,c);return JSON.parse(j)})
 packMemo[k]=memo;return v
}
// Sekali per HP: pengamatan lama yang masih JSON biasa dipadatkan satu sesi per jeda agar layar tidak macet
function compactLater(){
 let jobs=configs.map((c,i)=>i).filter(i=>{try{let raw=localStorage.getItem(configs[i].store);return raw&&!raw.startsWith(lzTag)}catch{return false}})
 const step=()=>{
  let i=jobs[0];if(i==null||!window.LZString)return
  let k=configs[i]?.store,list=db[i]||[],memo=packMemo[k]??=new Map()
  let s=list.find(s=>!memo.has(JSON.stringify(s)))
  if(s){let j=JSON.stringify(s);memo.set(j,LZString.compressToUTF16(j))}
  else{jobs.shift();try{let raw=localStorage.getItem(k);if(raw&&!raw.startsWith(lzTag)&&!(k in unsaved))localStorage.setItem(k,encode(k,list))}catch{}}
  setTimeout(step,30)
 }
 setTimeout(step,1500)
}
// Pengamatan disimpan ke localStorage tertunda (0,7 detik setelah perubahan terakhir, atau saat halaman disembunyikan)
// agar kompresi tidak memperlambat setiap ketukan; cloud tetap dikirim langsung. read() mendahulukan yang belum tersimpan.
const unsaved={},saveTimer={}
function flush(k){
 clearTimeout(saveTimer[k]);if(!(k in unsaved))return true
 let v=unsaved[k];delete unsaved[k]
 try{localStorage.setItem(k,encode(k,v));$('#local').textContent='● Tersimpan lokal';return true}
 catch{$('#local').textContent='⚠ Gagal menyimpan';toast('Gagal menyimpan. Periksa ruang dan izin browser.');return false}
}
const flushAll=()=>Object.keys(unsaved).forEach(flush)
addEventListener('pagehide',flushAll)
document.addEventListener?.('visibilitychange',()=>{if(document.visibilityState==='hidden')flushAll()})
function read(k,fallback){
 if(k in unsaved)return unsaved[k]
 try{return decode(k,localStorage.getItem(k))??fallback}
 catch{$('#local').textContent='⚠ Gagal membaca';return fallback}
}
function write(k,v){
 if(window.LZString&&isSessions(v)){
  unsaved[k]=v;clearTimeout(saveTimer[k]);saveTimer[k]=setTimeout(()=>flush(k),700)
  window.cloudWrite?.(k,v);return true
 }
 try{localStorage.setItem(k,encode(k,v));$('#local').textContent='● Tersimpan lokal';window.cloudWrite?.(k,v);return true}
 catch{$('#local').textContent='⚠ Gagal menyimpan';toast('Gagal menyimpan. Periksa ruang dan izin browser.');return false}
}
function drop(k){clearTimeout(saveTimer[k]);delete unsaved[k];try{localStorage.removeItem(k)}catch{}}
// Mulai bersih: data lama (demo SIM-01/SIM-02, sesi, log, draf, daftar penyakit) dihapus sekali di tiap HP
const dataVersion=3
if(read('petakVersion',0)<dataVersion){
 try{Object.keys(localStorage).filter(k=>k.startsWith('petak')).forEach(k=>localStorage.removeItem(k))}catch{}
 write('petakVersion',dataVersion)
}
// Nama penyakit disamakan dengan laporan (PPT). Urutan/indeks tidak berubah, jadi catatan lama tetap benar.
const diseaseRename={'late blight (phytophthora)':'Phytophthora','late blight':'Phytophthora','botrytis cinerea':'Botrytis'}
function renameDiseases(list){let n=0;for(let d of list||[]){let r=diseaseRename[d.name.trim().toLowerCase()];if(r&&!list.some(x=>x.name===r)){d.name=r;n++}}return n}
diseases=read('petakDiseases',diseases)
if(renameDiseases(diseases))write('petakDiseases',diseases)
// Urutan tampil: penyakit aktif, "Lainnya" paling bawah
const order=()=>diseases.map((d,i)=>i).filter(i=>diseases[i].active).sort((a,b)=>diseases[a].note-diseases[b].note||a-b)
const short=n=>n.replace(/\s*\(.*\)\s*$/,'')||n,longName=n=>(n.match(/\((.*)\)\s*$/)||[])[1]
// Semua GH memakai Manual Zoom Mapping; tiap GH punya kunci penyimpanan sendiri, sesi pertama kosong bertanggal hari dibuat
let configs=read('petakGH',[master()]),maps=configs.map(geometry),db=configs.map((c,i)=>read(c.store,[session(maps[i],today())]))
compactLater()
let gh=Math.min(configs.length-1,Math.max(0,+read('petakNow',0)||0)),page=0,week=0,filter=-1,selected=null
const current=()=>db[gh].at(-1),geo=()=>maps[gh]
const used=i=>db.some(list=>list.some(s=>Object.values(s.obs).some(o=>o.d.includes(i))))
// Latar tombol dan kotak warna: satu warna, atau bergaris bila beberapa penyakit
function paint(d){
 let c=d.map(i=>esc(diseases[i].color)),w=100/c.length
 return 'background:'+(c.length===1?c[0]:'linear-gradient(90deg,'+c.map((v,i)=>v+' '+i*w+'% '+(i+1)*w+'%').join(',')+')')
}
let logs=read('petakLog',[])
function log(event,value=''){
 logs.push({time:stamp(),gh:configs[gh].id,event,value})
 if(logs.length>2000)logs.shift()
 write('petakLog',logs)
}
function download(name,text,type){
 let a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([text],{type}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
const downloadLog=()=>download('petak-log.json',JSON.stringify(logs),'application/json')
// Satu baris per tanaman per sesi, siap dibaca read.csv() di RStudio
function csv(){
 const cell=v=>/[",\r\n]/.test(v=String(v??''))?'"'+v.replaceAll('"','""')+'"':v
 let lines=[['pengamatan','tanggal','gh','siklus','blok','baris','polybag','tanaman','status','gejala','catatan','alasan_eradikasi','tanggal_eradikasi','terbawa_pengamatan_lalu','diperbarui']]
 for(let s of db[gh])for(let p of geo().plants){
  let o=s.obs[p.id]
  lines.push(['P'+s.id,s.date,configs[gh].id,configs[gh].cycle,p.blockName,rowName(p.row),p.j,p.slot,labels[o?.s||0],(o?.d||[]).map(i=>diseases[i].name).join('; '),o?.note,o?.reason,o?.removed,o?.carried||o?.kept?'ya':'tidak',o?.updated])
 }
 return lines.map(l=>l.map(cell).join(',')).join('\n')+'\n'
}
function downloadCsv(){download(configs[gh].id+'-'+current().date+'.csv',csv(),'text/csv');toast('CSV diunduh · semua pengamatan '+configs[gh].name)}
// Riwayat browser: tombol Kembali HP berpindah halaman, bukan keluar aplikasi
function remember(){
 let old=history.state,now={page,gh}
 history[old&&(old.page!==page||old.gh!==gh)?'pushState':'replaceState'](now,'')
}
function restore(state){
 page=Math.min(3,Math.max(0,+state?.page||0));if(state&&configs[state.gh])gh=state.gh
 filter=-1;week=db[gh].length-1;$('output').hidden=true
 if(dlg.open)dlg.close()
 render()
}
window.onpopstate=e=>{restore(e.state);window.scrollTo(0,0)}
function boot(){restore(history.state);remember()}
// Pindah GH lalu buka halaman n; GH terakhir diingat saat aplikasi dibuka lagi
function pick(i,n=page){gh=i;write('petakNow',i);go(n)}
function go(n){
 page=n;filter=-1;week=db[gh].length-1;$('output').hidden=true
 remember();log('menu',n);render();window.scrollTo(0,0)
}
const options=(list,n)=>list.map((s,i)=>`<option value="${i}" ${n===i?'selected':''}>${esc(s)}</option>`).join('')
const marks=['✓','✓','!','×','○']
const shortDate=d=>new Date(d+'T00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})
// Pengamatan hasil impor memakai label minggu (CSV tidak punya tanggal)
const sessionName=s=>'P'+s.id+' · '+(s.label||shortDate(s.date))
const icons=['<path d="M4 20V10l8-6 8 6v10zM4 11h16M12 4v16"/>','<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17l2.5 2.5L21 15"/>','<path d="M5 20v-7M12 20V5M19 20v-10M3 20h18"/>','<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>']
// Ringkasan status: tanaman yang tidak ditandai dihitung sehat
function progress(t){
 return `<div class="line"><b class="${t.count[2]?'hot':''}">${num(t.count[2])} tanaman bergejala</b><strong>insidensi ${t.inc}</strong></div><small>${num(t.count[3])} eradikasi · ${num(t.count[1])} sehat${t.count[4]?' · '+num(t.count[4])+' tidak ada tanaman':''}</small>`
}
function mini(t,s=current()){
 return `<div class="line"><span><b class="${t.count[2]?'hot':''}">${num(t.count[2])} bergejala</b> · ${num(t.count[3])} eradikasi · ${num(t.count[1])} sehat</span><strong>${t.inc}</strong></div>`+
 `<small class="kept">${s.previous?num(t.touched)+' tanaman diubah di pengamatan ini · lainnya terbawa dari pengamatan lalu':'Tandai hanya tanaman bergejala, eradikasi atau tidak ada tanaman. Yang tidak ditandai dihitung sehat.'}</small>`
}const tile=(n,l,cls='')=>`<div class="${cls}"><b>${n}</b><small>${l}</small></div>`


function tapPlant(i){
 let p=geo().plants[i]
 panel(i)
}
// Beranda: ringkasan semua GH lalu daftar GH yang ringkas (ketuk = buka scouting)
function home(){
 let all=configs.map((c,i)=>stats(db[i].at(-1),null,maps[i].plants)),sum=k=>all.reduce((a,t)=>a+t.count[k],0)
 let sick=sum(2),exam=all.reduce((a,t)=>a+t.exam,0)
 const share=(n,t)=>t?(100*n/t).toFixed(2)+'%':'0%'
 return `<div class="hero"><small>Ringkasan pengamatan terakhir${configs.length>1?' · '+configs.length+' GH':''}</small>
 <h1>${sick?num(sick)+' tanaman bergejala':'Belum ada tanaman bergejala'}</h1>
 <div class="kpi">${tile(pct(sick,exam),'Insidensi')+tile(num(sum(3)),'Eradikasi')+tile(num(sum(1)),'Sehat')}</div></div>
 <div class="line head"><h3>Greenhouse</h3>${btn('+ Tambah GH','editGh(-1)','quiet')}</div><div class="cards">`+configs.map((c,i)=>{
  let t=all[i],g=maps[i],live=t.count[1]+t.count[2]+t.count[3]||1
  return `<section class="gh"><button class="open" onclick="pick(${i},1)" aria-label="Buka scouting ${esc(c.name)}">
  <span class="line"><b class="name">${esc(c.name)}</b><span class="tag">${esc(sessionName(db[i].at(-1)))}</span></span>
  <span class="bar" aria-hidden="true"><i class="b2" style="width:${share(t.count[2],live)}"></i><i class="b3" style="width:${share(t.count[3],live)}"></i></span>
  <span class="nums"><span><b class="${t.count[2]?'hot':''}">${num(t.count[2])}</b> bergejala</span><span><b>${num(t.count[3])}</b> eradikasi</span><span>insidensi <b>${t.inc}</b></span></span>
  <small>${g.rows.length} baris · ${num(g.plants.length)} tanaman</small></button>
  <button class="icon rep" onclick="pick(${i},2)" aria-label="Laporan ${esc(c.name)}" title="Laporan"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[2]}</svg></button></section>`
 }).join('')+'</div>'+
 '<div class="about"><small>'+(window.cloudOn?'Data tersinkron ke cloud: semua HP yang membuka link ini melihat data yang sama.':'Data tersimpan di browser HP ini saja.')+' · Versi '+appVersion()+'</small>'+btn('Unduh log pengujian (JSON)','downloadLog()','quiet')+'</div>'
}
// Lebih dari satu GH: pilih lewat daftar di atas halaman Scouting dan Laporan
const topbar=()=>`<div class="line"><div class="ghpick">${configs.length>1?`<select aria-label="Pilih GH" onchange="pick(+this.value)">${options(configs.map(c=>c.name),gh)}</select>`:`<h2>${esc(configs[gh].name)}</h2>`}<small>${esc(sessionName(current()))}</small></div><button class="icon" aria-label="Kelola pengamatan" onclick="menu()">⋮</button></div>`
function render(){
 $('nav').innerHTML=['GH','Scouting','Laporan','Pengaturan'].map((n,i)=>btn(`<span><svg viewBox="0 0 24 24" aria-hidden="true">${icons[i]}</svg></span>${n}`,'go('+i+')',page===i?'active':'')).join('')
 app.className=page===1?'full':''
 if(full&&!app.className)setFull(false)
 if(!page){app.innerHTML=home();return}
 if(page===3){builder();return}
 let s=page===1?current():db[gh][week],g=geo()
 app.innerHTML=topbar()
 if(page===2){report(s,g);return}
 app.innerHTML+='<div id="progress">'+mini(stats(s,null,g.plants))+'</div>'+mapHTML(true,s)+changes()
 setFull(full)
 mountMap(g,s,'manual')
}
function sheet(html){dlg.onclose=null;dlg.innerHTML='<form onsubmit="event.preventDefault()">'+html+'</form>';if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function menu(){
 sheet(`<div><h2>${esc(configs[gh].name)}</h2><small>${sessionName(current())}</small></div><div class="foot stack">${btn('Mulai pengamatan baru','newSession()','primary')}${btn('Unduh CSV untuk RStudio','downloadCsv();dlg.close()')}${btn('Hapus semua data','resetData()','danger')}${btn('Tutup','dlg.close()')}</div>`)
}
function ask(title,text,yes,action,cls='primary'){
 sheet(`<h2>${title}</h2><p>${text}</p><div class="foot">${btn('Batal','dlg.close()')}<button class="${cls}" name="yes">${yes}</button></div>`)
 $('dialog [name=yes]').onclick=()=>{dlg.close();action()}
}
function commit(next){
 if(!write(configs[gh].store,next))return false
 db[gh]=next;return true
}
function resetData(){
 ask('Hapus semua data?','Semua pengamatan dan catatan tanaman di '+esc(configs[gh].name)+' akan dihapus, lalu dimulai lagi dari P1 tanggal hari ini. Unduh CSV dulu bila perlu. Tindakan ini tidak bisa dibatalkan.','Hapus semua',()=>{if(commit([session(geo(),today())])){log('hapus data');go(1);toast('Data dihapus · P1 dimulai')}},'danger')
}
function newSession(){
 sheet(`<h2>Pengamatan baru: P${current().id+1}</h2><p>${esc(sessionName(current()))} akan dikunci dan tidak bisa diubah lagi. Semua hasilnya terbawa ke P${current().id+1}: ubah hanya tanaman yang kondisinya berubah. Eradikasi dan posisi kosong tetap terkunci.</p><label>Tanggal<input type="date" required min="${current().date}" value="${[today(),current().date].sort().at(-1)}"></label><div class="foot"><button type="button" onclick="dlg.close()">Batal</button><button class="primary">Mulai</button></div>`)
 dlg.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  if(commit([...db[gh],session(geo(),$('dialog input').value,current())])){dlg.close();go(1)}
 }
}
function refresh(){
 if(page===1){$('#progress').innerHTML=mini(stats(current(),null,geo().plants));drawMap();$('#app .legend').outerHTML=legend();$('#upd').outerHTML=changes()}
 else render()
}
function save(items,data){
 let before=db[gh],s=current(),obs={...s.obs},history=s.history.slice()
 for(let p of items){
  if(obs[p.id])history.push({id:p.id,...obs[p.id],changed:stamp()})
  // Sehat tidak disimpan: tanaman tanpa catatan = sehat
  if(data.s<=1)delete obs[p.id];else obs[p.id]={...data,updated:stamp()}
 }
 if(!commit([...db[gh].slice(0,-1),{...s,obs,history}]))return false
 log('simpan',items.length===1?items[0].key:items.length)
 dlg.close();selected=null
 refresh()
 let what=items.length===1?place(items[0])+' · '+pad(items[0].j,3)+' · '+items[0].slot:items.length+' tanaman'
 toast('✓ '+what+' · '+labels[data.s],()=>{if(commit(before)){log('urungkan',what);refresh();toast('Dibatalkan · '+what)}})
 return true
}
function describe(o){return labels[o?.s||0]+(o?.d.length?' · '+o.d.map(i=>esc(short(diseases[i].name))).join(', '):'')}
function panel(i){
 let p=geo().plants[i],s=current(),old=s.obs[p.id],a=db[gh].at(-2)?.obs[p.id]
 selected=p;log('pilih',p.key);drawMap()
 let head=`<div class="line"><div><h2>${esc(place(p))} · ${pad(p.j,3)} · ${p.slot}</h2><small>${configs[gh].name} · Siklus ${configs[gh].cycle}<br>${shortDate(s.date)}</small></div><button type="button" class="icon" aria-label="Tutup" onclick="dlg.close()">✕</button></div>`
 if(old?.carried)sheet(head+'<p>Posisi ini sudah '+labels[old.s].toLowerCase()+' pada pengamatan sebelumnya.</p><div class="foot">'+btn('Tutup','dlg.close()')+'</div>')
 else{
 sheet(`${head}${old?.kept?'<p class="kept-note">Terbawa dari P'+old.kept+'. Simpan bila kondisinya masih sama, atau ubah sesuai kondisi sekarang.</p>':''}<small>Pemeriksaan lalu: <b>${describe(a)}</b></small>
 <fieldset id="symptoms"><legend>Centang penyakit yang terlihat</legend><div class="opts">${[...order(),...(old?.d||[]).filter(k=>!diseases[k].active)].map(k=>{let d=diseases[k],more=longName(d.name);return `<label class="opt many"><input type="checkbox" value="${k}" ${old?.d.includes(k)?'checked':''}><i style="${paint([k])}"></i><span><b>${esc(short(d.name))}</b>${more?'<small>'+esc(more)+'</small>':''}</span></label>`}).join('')}</div></fieldset>
 <label>Catatan<textarea name="note" rows="2">${esc(old?.note)}</textarea></label>
 <fieldset><legend>Kondisi tanaman</legend><div class="opts three">${[[0,'Ada'],[3,'Eradikasi'],[4,'Tidak ada tanaman']].map(([k,l])=>`<label class="opt"><input type="radio" name="kind" value="${k}" ${(old?.s>=3?old.s:0)===k?'checked':''}>${l}</label>`).join('')}</div></fieldset>
 <div id="reason" class="grid"><label>Tanggal eradikasi<input type="date" name="removed" max="${s.date}" value="${old?.removed||s.date}"></label><label>Alasan<input name="reason" value="${esc(old?.reason)}"></label></div>
 <div class="foot"><p class="err" role="alert" hidden></p><p id="result" role="status"></p><button class="primary">${old?.s>1?'Simpan perubahan':'Simpan'}</button></div>`)
 let form=$('dialog form'),f=form.elements,err=$('dialog .err')
 const fail=(msg,field)=>{err.textContent=msg;err.hidden=false;field?.focus();field?.scrollIntoView({block:'center'})}
 form.noValidate=true
 // Tidak ada penyakit dicentang = tanpa gejala
 const ticked=()=>Array.from(form.querySelectorAll(':checked[type=checkbox]'),el=>+el.value)
 const status=()=>+f.kind.value||(ticked().length?2:1)
 form.onchange=e=>{
  let v=status(),n=ticked().length
  $('#reason').hidden=v!==3;$('#symptoms').hidden=v===4;err.hidden=true
  $('#result').innerHTML=`Dicatat sebagai <i class="s${v}">${marks[v]}</i><b>${labels[v]}${n&&v<4?' · '+n+' penyakit':''}</b>`
  if(v===3&&e?.target.name==='kind')$('#reason').scrollIntoView({block:'center'})
 }
 form.onchange()
 form.onsubmit=e=>{
  e.preventDefault()
  let v=status(),d=v===4?[]:ticked(),note=f.note.value.trim()
  if(d.some(i=>diseases[i].note)&&!note)return fail('Tulis penyakit lainnya di catatan.',f.note)
  if(v===3&&!f.reason.value.trim())return fail('Isi alasan eradikasi.',f.reason)
  if(v===3&&(!f.removed.value||f.removed.value>s.date))return fail('Tanggal eradikasi harus diisi, paling lambat '+shortDate(s.date)+'.',f.removed)
  save([p],{s:v,d,note,reason:v===3?f.reason.value.trim():'',removed:v===3?f.removed.value:''})
 }
 }
 dlg.onclose=()=>{if(!dlg.open){selected=null;if(page===1)drawMap()}}
}
function report(s,g){
 let prev=db[gh][week-1],t=stats(s,prev,g.plants,filter),a=prev&&stats(prev,null,g.plants,filter)
 let cumulative=new Set(db[gh].slice(0,week+1).flatMap(v=>Object.keys(v.obs).filter(k=>v.obs[k].s===2)))
 let shown=[...order(),...diseases.map((d,i)=>i).filter(i=>!diseases[i].active&&used(i))]
 let diff=(x,y)=>y==null?'—':(x-y)+' ('+relative(x,y)+')'
 let table=(head,body)=>'<section><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead>'+body.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</table></section>'
 app.innerHTML+=`<label>Pengamatan · ${week===db[gh].length-1?'berjalan':'riwayat terkunci'}<select onchange="week=+this.value;render()">${options(db[gh].map(sessionName),week)}</select></label>
 <label>Gejala<select onchange="filter=+this.value;render()"><option value="-1">Semua gejala</option>${shown.map(i=>`<option value="${i}" ${filter===i?'selected':''}>${esc(diseases[i].name)}</option>`).join('')}</select></label>
 <section class="dark"><div class="line"><div><div class="big">${t.cases}</div><small>tanaman bergejala</small></div><div style="text-align:right"><div class="big">${t.inc}</div><small>insidensi</small></div></div>
 ${a?`<small>Pengamatan lalu ${a.cases} · ${a.inc}<br>Perubahan ${diff(t.cases,a.cases)} · ${a.exam&&t.exam?(100*(t.cases/t.exam-a.cases/a.exam)).toFixed(1)+' poin persentase':'N/A'}</small>
 <div class="tiles">${tile(t.fresh,'Kasus baru')+tile(t.continued,'Berlanjut')+tile(t.gone,'Tidak lagi teramati')+tile(t.first,'Temuan pertama')+tile(t.removed,'Eradikasi baru')+tile(cumulative.size,'Kumulatif, semua gejala')}</div>`:'<small>Pengamatan pertama · kumulatif bergejala '+cumulative.size+'</small>'}</section>
 <h3>Peta status</h3><div class="rwrap"><canvas id="rmap"></canvas></div><small>Geser ke samping untuk melihat seluruh GH. B1 di bawah; posisi pintu dan blok mengikuti Pengaturan → GH.</small>${btn('Unduh gambar peta (PNG)','downloadR()')}
 <h3>Rekap perkembangan penyakit</h3>${recapHTML()}<small>Jumlah tanaman dan persentase dari seluruh ${num(g.plants.length)} tanaman. Angka sebelum panah = perubahan dari pengamatan sebelumnya. Satu tanaman bisa terhitung di beberapa penyakit.</small>${btn('Unduh tabel rekap (PNG)','downloadRecap()')}
 <h3>Perubahan penyakit${prev?' dari '+sessionName(prev,week-1):''}</h3>${updates(s,prev,g,shown)}`+
 '<h3>Status tanaman</h3><section><div>'+progress(t)+'</div><div>'+[1,2,3,4].map(i=>`<div class="count"><span><i class="s${i}">${marks[i]}</i>${labels[i]}</span><b>${t.count[i]}</b></div>`).join('')+'</div><small>Total '+num(g.plants.length)+' posisi tanaman · hidup '+num(t.exam)+'. Tanaman yang tidak ditandai dihitung sehat.</small></section>'+
 '<h3>Per baris</h3>'+table(['Baris','Bergejala','Eradikasi','Insidensi'],g.rows.map(r=>{let x=stats(s,prev,r.items,filter);return [esc((r.blockName?blockLabel(r.blockName)+' · ':'')+rowName(r.id)),x.cases,x.count[3],x.inc]}))+
 '<small>Satu tanaman dapat memiliki beberapa gejala. Perubahan kategori memakai pasangan pengamatan hidup yang valid. Gejala yang hilang tidak membuktikan bebas patogen.</small>'
 app.innerHTML+=btn('Unduh CSV untuk RStudio','downloadCsv()','primary')
 let r=g.rows.length&&$('.rwrap');drawR(s,g,configs[gh].name+' · '+sessionName(s,week),prev);r.scrollLeft=r.scrollWidth
}
// Daftar perubahan per penyakit: naik paling banyak di atas
// Perubahan per penyakit (dipakai halaman dan gambar PNG): kenaikan terbesar di atas
function diseaseChanges(s,prev,g,shown=[...order(),...diseases.map((d,i)=>i).filter(i=>!diseases[i].active&&used(i))]){
 let list=shown.map(i=>({i,x:stats(s,prev,g.plants,i),y:prev&&stats(prev,null,g.plants,i)})).filter(v=>v.x.cases||v.y?.cases)
 return list.sort((a,b)=>(b.x.cases-(b.y?.cases||0))-(a.x.cases-(a.y?.cases||0))||b.x.cases-a.x.cases)
}
function updates(s,prev,g,shown=[...order(),...diseases.map((d,i)=>i).filter(i=>!diseases[i].active&&used(i))]){
 let list=diseaseChanges(s,prev,g,shown)
 if(!list.length)return '<p class="ok">✓ Tidak ada tanaman bergejala</p>'
 return '<section class="upd">'+list.map(({i,x,y})=>{
  let d=y?x.cases-y.cases:null,cls=d>0?'up':d<0?'down':'same'
  let chip=d==null?'<span class="chip same">Pengamatan pertama</span>':`<span class="chip ${cls}">${d>0?'▲ +':d<0?'▼ ':'= '}${d} (${relative(x.cases,y.cases)})</span>`
  return `<div class="line"><div><b><i class="dot" style="${paint([i])}"></i>${esc(short(diseases[i].name))}</b><small>${y?'Lalu '+y.cases+' · ':''}${x.fresh} kasus baru · insidensi ${x.inc}</small></div><div class="num"><div class="big">${x.cases}</div>${chip}</div></div>`
 }).join('')+'</section>'
}
// Versi diambil dari ?v= pada alamat app.js, agar mudah dicek apakah HP sudah memuat yang terbaru
function appVersion(){let v=(document.querySelector('script[src*="app.js"]')?.src.match(/v=(\d{12})/)||[])[1];return v?v.slice(6,8)+'/'+v.slice(4,6)+'/'+v.slice(0,4)+' '+v.slice(8,10)+'.'+v.slice(10):'lokal'}
// Perubahan penyakit sesi berjalan dibanding sesi sebelumnya, tampil di bawah peta Scouting
function changes(){
 let prev=db[gh].at(-2)
 return `<div id="upd"><h3>Perubahan penyakit${prev?' dari '+sessionName(prev,db[gh].length-2):''}</h3>${updates(current(),prev,geo())}</div>`
}