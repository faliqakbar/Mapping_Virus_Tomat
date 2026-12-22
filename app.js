const $=q=>document.querySelector(q),app=$('#app'),dlg=$('dialog')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const btn=(name,action,cls='',disable=false)=>`<button class="${cls}" onclick="${action}" ${disable?'disabled':''}>${name}</button>`
let timer
function toast(msg,undo){
 let el=$('output');el.textContent=msg;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,undo?6000:3000)
 if(!undo)return
 let b=document.createElement('button');b.textContent='Urungkan';b.onclick=()=>{el.hidden=true;undo()};el.append(b)
}
function read(k,fallback){
 try{return JSON.parse(localStorage.getItem(k))??fallback}
 catch{$('#local').textContent='⚠ Gagal membaca';return fallback}
}
function write(k,v){
 try{localStorage.setItem(k,JSON.stringify(v));$('#local').textContent='● Tersimpan lokal';return true}
 catch{$('#local').textContent='⚠ Gagal menyimpan';toast('Gagal menyimpan. Periksa ruang dan izin browser.');return false}
}
diseases=read('petakDiseases',diseases)
if(read('petakDiseaseVersion',1)<2){
 diseases=diseases.map(d=>d.note?{...d,color:d.color==='#f2c500'?'#e040fb':d.color}:{...d,active:false})
 for(let [name,color] of diseaseList){
  let k=diseases.findIndex(d=>d.name.toLowerCase()===name.toLowerCase())
  if(k>=0)diseases[k]={...diseases[k],active:true};else diseases.push({name,color,active:true,note:false})
 }
 if(write('petakDiseases',diseases))write('petakDiseaseVersion',2)
}
// Urutan tampil: penyakit aktif, "Lainnya" paling bawah
const order=()=>diseases.map((d,i)=>i).filter(i=>diseases[i].active).sort((a,b)=>diseases[a].note-diseases[b].note||a-b)
const short=n=>n.replace(/\s*\(.*\)\s*$/,'')||n,longName=n=>(n.match(/\((.*)\)\s*$/)||[])[1]
let configs=[master(0),master(1)],maps=configs.map(geometry),db=maps.map((g,i)=>read('petak'+i,seed(g)))
let gh=0,page=0,row=-1,seg=0,week=1,filter=-1,selected=null,quick=false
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
 let lines=[['sesi','tanggal','gh','siklus','bedengan','baris','polybag','tanaman','status','gejala','catatan','alasan_eradikasi','tanggal_eradikasi','terbawa_sesi_lalu','diperbarui']]
 for(let s of db[gh])for(let p of geo().plants){
  let o=s.obs[p.id]
  lines.push([s.id,s.date,configs[gh].id,configs[gh].cycle,p.bed,p.row,p.j,p.slot,labels[o?.s||0],(o?.d||[]).map(i=>diseases[i].name).join('; '),o?.note,o?.reason,o?.removed,o?.carried?'ya':'tidak',o?.updated])
 }
 return lines.map(l=>l.map(cell).join(',')).join('\n')+'\n'
}
function downloadCsv(){download(configs[gh].id+'-'+current().date+'.csv',csv(),'text/csv');toast('CSV diunduh · semua sesi '+configs[gh].name)}
// Riwayat browser: tombol Kembali HP berpindah halaman, bukan keluar aplikasi
function remember(){
 let old=history.state,now={page,gh,row,seg}
 history[old&&(old.page!==page||old.gh!==gh||old.row!==row)?'pushState':'replaceState'](now,'')
}
function restore(state){
 ({page,gh,row,seg}={page:0,gh:0,row:-1,seg:0,...state})
 filter=-1;week=db[gh].length-1;$('output').hidden=true
 if(dlg.open)dlg.close()
 render()
}
window.onpopstate=e=>{restore(e.state);window.scrollTo(0,0)}
function boot(){restore(history.state);remember()}
function go(n,i=gh){
 page=n;gh=i;row=-1;seg=0;filter=-1;week=db[i].length-1;$('output').hidden=true
 remember();log('menu',n);render();window.scrollTo(0,0)
}
const options=(list,n)=>list.map((s,i)=>`<option value="${i}" ${n===i?'selected':''}>${esc(s)}</option>`).join('')
const marks=['·','✓','!','×','○']
const shortDate=d=>new Date(d+'T00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})
const sessionName=(s,i)=>(i<2?'Minggu ':'Sesi ')+s.id+' · '+shortDate(s.date)
const icons=['<path d="M4 20V10l8-6 8 6v10zM4 11h16M12 4v16"/>','<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17l2.5 2.5L21 15"/>','<path d="M5 20v-7M12 20V5M19 20v-10M3 20h18"/>','<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>']
function progress(t){
 return `<div class="line"><b>${t.done} / ${t.target} diperiksa</b><strong>${pct(t.done,t.target)}</strong></div><progress aria-label="Progres pemeriksaan" max="${t.target||1}" value="${t.done}"></progress><small><span class="${t.count[2]?'hot':''}">${t.count[2]} bergejala</span> · ${t.count[0]} belum diperiksa</small>`
}
function mini(t){
 return `<div class="line"><span><b>${t.done}/${t.target}</b> diperiksa · <span class="${t.count[2]?'hot':''}">${t.count[2]} bergejala</span></span><strong>${pct(t.done,t.target)}</strong></div><progress aria-label="Progres pemeriksaan" max="${t.target||1}" value="${t.done}"></progress>`
}
const tile=(n,l,cls='')=>`<div class="${cls}"><b>${n}</b><small>${l}</small></div>`
const quickSwitch=()=>`<label class="quick"><span>⚡ <b>Catat cepat</b><span class="more"> · ketuk = tanpa gejala</span></span><input type="checkbox" role="switch" ${quick?'checked':''} onchange="setQuick(this.checked)"></label>`
function setQuick(on){quick=on;log('catat cepat',on);toast(on?'Ketuk tanaman abu-abu untuk mencatat tanpa gejala':'Catat cepat dimatikan')}
function tapPlant(i){
 let p=geo().plants[i]
 if(quick&&!current().obs[p.id]?.s)save([p],{s:1,d:[],note:''})
 else panel(i)
}
const firstLeft=()=>geo().plants.find(p=>!current().obs[p.id]?.s)
function resume(){let p=firstLeft();openRow(geo().rows.findIndex(r=>r.id===p.row),0);jump(p.j)}
function home(){
 let all=configs.map((c,i)=>stats(db[i].at(-1),null,maps[i].plants)),left=all.reduce((a,t)=>a+t.count[0],0)
 return `<div class="hero"><svg viewBox="0 0 150 110" aria-hidden="true"><path d="M12 104V50L75 12l63 38v54zM12 50h126M75 12v38M43 31v19M107 31v19"/><path d="M42 104V74M75 104V66M108 104V74M42 88c-10 0-13-6-13-12 9 0 13 5 13 12M75 84c10 0 14-6 14-13-10 0-14 6-14 13M108 88c-10 0-13-6-13-12 9 0 13 5 13 12"/><g><circle cx="50" cy="84" r="5"/><circle cx="67" cy="77" r="5"/><circle cx="83" cy="92" r="5"/><circle cx="116" cy="84" r="5"/></g></svg>
 <small>Scouting penyakit tomat</small><h1>${left?left.toLocaleString('id-ID')+' tanaman<br>belum diperiksa':'Semua tanaman<br>sudah diperiksa'}</h1></div><div class="cards">`+configs.map((c,i)=>{
 let t=all[i],g=maps[i]
 return `<section><div class="line"><div><h2>${c.name}</h2><small>${methods[i]}</small></div><span class="tag">${shortDate(db[i].at(-1).date)}</span></div>
 <div class="tiles">${tile(pct(t.done,t.target),'Diperiksa')+tile(t.count[2],'Bergejala',t.count[2]?'bad':'')+tile(t.count[0],'Belum')}</div>
 <progress aria-label="Progres pemeriksaan" max="${t.target||1}" value="${t.done}"></progress>
 <div class="line fill">${btn('Laporan','go(2,'+i+')')}${btn('Lanjut scouting ›','go(1,'+i+')','primary')}</div>
 <small>${g.rows.length} baris · ${g.plants.length/c.slots} polybag · ${g.plants.length.toLocaleString('id-ID')} tanaman</small></section>`
 }).join('')+'</div>'+btn('Unduh log pengujian (JSON)','downloadLog()','quiet')+'<small class="center">Data simulasi, tersimpan di browser ini saja.<br>Versi '+appVersion()+'</small>'
}const topbar=()=>`<div class="line"><div class="seg" role="group" aria-label="Pilih GH">${configs.map((c,i)=>`<button class="${gh===i?'active':''}" aria-pressed="${gh===i}" onclick="go(page,${i})">${c.name}</button>`).join('')}</div><button class="icon" aria-label="Kelola sesi" onclick="menu()">⋮</button></div>`
function render(){
 $('nav').innerHTML=['GH','Scouting','Laporan','Pengaturan'].map((n,i)=>btn(`<span><svg viewBox="0 0 24 24" aria-hidden="true">${icons[i]}</svg></span>${n}`,'go('+i+')',page===i?'active':'')).join('')
 app.className=page===1&&gh===1?'full':''
 if(full&&!app.className)setFull(false)
 if(!page){app.innerHTML=home();return}
 if(page===3){builder();return}
 let s=page===1?current():db[gh][week],g=geo()
 if(page===1&&row>=0){detail();return}
 app.innerHTML=topbar()
 if(page===2){report(s,g);return}
 let t=stats(s,null,g.plants),left=!gh&&firstLeft()
 app.innerHTML+='<div id="progress">'+(gh?mini:progress)(t)+'</div>'+
 (gh?quickSwitch():(left?btn('Lanjut di '+rowName(left.row)+' · polybag '+pad(left.j,3)+' ›','resume()','primary'):'<p class="ok">✓ Semua tanaman sudah diperiksa</p>')+'<h3>Atau ketuk baris</h3>')+mapHTML(gh===1,s)+changes()+(gh?'':'<h3>Daftar baris</h3><div class="grid rows">'+g.rows.map((r,i)=>{
 let t=stats(s,null,r.items),full=t.done===t.target
 return btn(`<div class="line"><b>${rowName(r.id)}</b><small>${full?'✓ Selesai':r.n+' polybag'}</small></div><progress aria-hidden="true" max="${t.target||1}" value="${t.done}"></progress><small>${t.done}/${t.target}${t.cases?' · <span class="hot">'+t.cases+' gejala</span>':''}</small>`,'openRow('+i+')','row'+(full?' full':''))
 }).join('')+'</div>')
 if(gh)setFull(full)
 mountMap(g,s,gh===1?'manual':'guided')
}
function sheet(html){dlg.onclose=null;dlg.innerHTML='<form onsubmit="event.preventDefault()">'+html+'</form>';if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function menu(){
 sheet(`<div><h2>${configs[gh].name}</h2><small>${sessionName(current(),db[gh].length-1)}</small></div><div class="foot stack">${btn('Mulai sesi baru','newSession()','primary')}${btn('Unduh CSV untuk RStudio','downloadCsv();dlg.close()')}${btn('Reset data demo','resetDemo()','danger')}${btn('Tutup','dlg.close()')}</div>`)
}
function ask(title,text,yes,action,cls='primary'){
 sheet(`<h2>${title}</h2><p>${text}</p><div class="foot">${btn('Batal','dlg.close()')}<button class="${cls}" name="yes">${yes}</button></div>`)
 $('dialog [name=yes]').onclick=()=>{dlg.close();action()}
}
function commit(next){
 if(!write('petak'+gh,next))return false
 db[gh]=next;return true
}
function resetDemo(){
 ask('Reset '+configs[gh].name+'?','Semua perubahan dan sesi tambahan di GH ini akan dihapus.','Hapus & reset',()=>{if(commit(seed(geo())))go(1)},'danger')
}
function newSession(){
 sheet(`<h2>Sesi baru</h2><p>Riwayat akan dikunci. Eradikasi dan posisi kosong dipertahankan.</p><label>Tanggal<input type="date" required min="${current().date}" value="${[today(),current().date].sort().at(-1)}"></label><div class="foot"><button type="button" onclick="dlg.close()">Batal</button><button class="primary">Mulai</button></div>`)
 dlg.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  if(commit([...db[gh],session(geo(),$('dialog input').value,current())])){dlg.close();go(1)}
 }
}
function openRow(i,n=0){row=i;seg=n;remember();log('baris/segmen',[i+1,n+1]);render();window.scrollTo(0,0)}
const leftover=all=>geo().rows[row].items.filter(p=>(all||Math.floor((p.j-1)/10)===seg)&&!current().obs[p.id]?.s)
function detail(){
 let r=geo().rows[row],n=Math.ceil(r.n/10),slots=configs[gh].slots
 let group=r.items.slice(seg*10*slots,(seg+1)*10*slots),part=leftover(false).length,all=leftover(true).length
 app.innerHTML=`<div class="line"><button class="icon" aria-label="Kembali ke peta" onclick="go(1)">‹</button>
 <select class="pick" aria-label="Baris" onchange="openRow(+this.value)">${options(geo().rows.map(r=>rowName(r.id)),row)}</select>
 <form class="find" onsubmit="event.preventDefault();jump(+this.elements[0].value)"><input type="number" inputmode="numeric" aria-label="Nomor polybag" placeholder="No. 1–${r.n}" required min="1" max="${r.n}"><button>Cari</button></form></div>
 <div>${mini(stats(current(),null,r.items))}<small>${configs[gh].name} › ${rowName(r.id)} · 001 di pintu · A kiri, B kanan</small></div>
 ${quickSwitch()}
 <div class="grid bags">${group.filter(p=>p.slot==='A').map(p=>`<div class="bag" id="bag${p.j}"><b>${pad(p.j,3)}</b>${r.items.slice((p.j-1)*slots,p.j*slots).map(q=>{
 let o=current().obs[q.id],s=o?.s||0
 return `<button class="s${s}" ${s===2&&o.d.length?`style="${paint(o.d)}"`:''} aria-label="Polybag ${p.j} tanaman ${q.slot}, ${describe(o)}" onclick="tapPlant(${geo().plants.indexOf(q)})">${q.slot} ${marks[s]}</button>`
 }).join('')}</div>`).join('')}</div>${legend()}
 <section><b>Tandai sisanya tanpa gejala</b><div class="line fill">${btn('Segmen ini ('+part+')','bulk(false)','',!part)}${btn('Satu baris ('+all+')','bulk(true)','',!all)}</div></section>
 <div class="pager"><button aria-label="Segmen sebelumnya" onclick="openRow(row,seg-1)" ${seg?'':'disabled'}>‹</button><select aria-label="Segmen" onchange="openRow(row,+this.value)">${options(Array.from({length:n},(_,i)=>'Polybag '+pad(i*10+1,3)+'–'+pad(Math.min(r.n,i*10+10),3)),seg)}</select>${seg<n-1?'<button class="primary" aria-label="Segmen berikutnya" onclick="openRow(row,seg+1)">›</button>':geo().rows[row+1]?'<button class="primary next" aria-label="Baris berikutnya" onclick="openRow(row+1)">'+geo().rows[row+1].id+' ›</button>':'<button class="primary" aria-label="Kembali ke peta" onclick="go(1)">✓</button>'}</div>`
}
function jump(j){openRow(row,Math.floor((j-1)/10));let b=$('#bag'+j);b.classList.add('hit');b.scrollIntoView({block:'center'})}
function refresh(){
 if(page===1&&gh===1){$('#progress').innerHTML=mini(stats(current(),null,geo().plants));drawMap();$('#app .legend').outerHTML=legend();$('#upd').outerHTML=changes()}
 else render()
}
function save(items,data){
 let before=db[gh],s=current(),obs={...s.obs},history=s.history.slice()
 for(let p of items){
  if(obs[p.id])history.push({id:p.id,...obs[p.id],changed:stamp()})
  obs[p.id]={...data,updated:stamp()}
 }
 if(!commit([...db[gh].slice(0,-1),{...s,obs,history}]))return false
 log('simpan',items.length===1?items[0].key:items.length)
 dlg.close();selected=null
 refresh()
 let what=items.length===1?rowName(items[0].row)+' · '+pad(items[0].j,3)+' · '+items[0].slot:items.length+' tanaman'
 toast('✓ '+what+' · '+labels[data.s],()=>{if(commit(before)){log('urungkan',what);refresh();toast('Dibatalkan · '+what)}})
 return true
}
function bulk(all){
 let a=leftover(all)
 if(!a.length)return toast('Tidak ada tanaman tersisa')
 ask('Tandai '+a.length+' tanaman?','Semua yang belum diperiksa di '+(all?'baris':'segmen')+' ini dicatat tanpa gejala. Catatan lain tidak berubah.','Ya, tandai',()=>save(a,{s:1,d:[],note:''}))
}
function describe(o){return labels[o?.s||0]+(o?.d.length?' · '+o.d.map(i=>esc(short(diseases[i].name))).join(', '):'')}
function panel(i){
 let p=geo().plants[i],s=current(),old=s.obs[p.id],a=db[gh].at(-2)?.obs[p.id]
 selected=p;log('pilih',p.key);if(gh)drawMap()
 let next=!gh&&geo().plants[i+1]?.row===p.row
 let head=`<div class="line"><div><h2>${rowName(p.row)} · ${pad(p.j,3)} · ${p.slot}</h2><small>${configs[gh].name} · Siklus ${configs[gh].cycle}<br>${shortDate(s.date)}</small></div><button type="button" class="icon" aria-label="Tutup" onclick="dlg.close()">✕</button></div>`
 if(old?.carried)sheet(head+'<p>Posisi ini sudah '+labels[old.s].toLowerCase()+' pada sesi sebelumnya.</p><div class="foot">'+btn('Tutup','dlg.close()')+'</div>')
 else{
 sheet(`${head}<small>Pemeriksaan lalu: <b>${describe(a)}</b></small>
 <fieldset id="symptoms"><legend>Centang penyakit yang terlihat</legend><div class="opts">${[...order(),...(old?.d||[]).filter(k=>!diseases[k].active)].map(k=>{let d=diseases[k],more=longName(d.name);return `<label class="opt many"><input type="checkbox" value="${k}" ${old?.d.includes(k)?'checked':''}><i style="${paint([k])}"></i><span><b>${esc(short(d.name))}</b>${more?'<small>'+esc(more)+'</small>':''}</span></label>`}).join('')}</div></fieldset>
 <label>Catatan<textarea name="note" rows="2">${esc(old?.note)}</textarea></label>
 <fieldset><legend>Kondisi tanaman</legend><div class="opts three">${[[0,'Ada'],[3,'Eradikasi'],[4,'Kosong']].map(([k,l])=>`<label class="opt"><input type="radio" name="kind" value="${k}" ${(old?.s>=3?old.s:0)===k?'checked':''}>${l}</label>`).join('')}</div></fieldset>
 <div id="reason" class="grid"><label>Tanggal eradikasi<input type="date" name="removed" max="${s.date}" value="${old?.removed||s.date}"></label><label>Alasan<input name="reason" value="${esc(old?.reason)}"></label></div>
 ${old?.s?'<button type="button" class="quiet" name="clear">Kembalikan ke belum diperiksa</button>':''}
 <div class="foot"><p class="err" role="alert" hidden></p><p id="result" role="status"></p><button class="${next?'':'primary'}">${old?.s?'Simpan perubahan':'Simpan'}</button>${next?'<button class="primary" name="next">Simpan & lanjut ›</button>':''}</div>`)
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
 if(f.clear)f.clear.onclick=()=>save([p],{s:0,d:[],note:''})
 form.onsubmit=e=>{
  e.preventDefault()
  let v=status(),d=v===4?[]:ticked(),note=f.note.value.trim()
  if(d.some(i=>diseases[i].note)&&!note)return fail('Tulis penyakit lainnya di catatan.',f.note)
  if(v===3&&!f.reason.value.trim())return fail('Isi alasan eradikasi.',f.reason)
  if(v===3&&(!f.removed.value||f.removed.value>s.date))return fail('Tanggal eradikasi harus diisi, paling lambat '+shortDate(s.date)+'.',f.removed)
  if(save([p],{s:v,d,note,reason:v===3?f.reason.value.trim():'',removed:v===3?f.removed.value:''})&&e.submitter?.name==='next'){
   let n=Math.floor((geo().plants[i+1].j-1)/10)
   if(n!==seg)openRow(row,n)
   panel(i+1)
  }
 }
 }
 dlg.onclose=()=>{if(!dlg.open){selected=null;if(gh&&page===1)drawMap()}}
}
function report(s,g){
 let prev=db[gh][week-1],t=stats(s,prev,g.plants,filter),a=prev&&stats(prev,null,g.plants,filter)
 let cumulative=new Set(db[gh].slice(0,week+1).flatMap(v=>Object.keys(v.obs).filter(k=>v.obs[k].s===2)))
 let shown=[...order(),...diseases.map((d,i)=>i).filter(i=>!diseases[i].active&&used(i))]
 let diff=(x,y)=>y==null?'—':(x-y)+' ('+relative(x,y)+')'
 let table=(head,body)=>'<section><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead>'+body.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</table></section>'
 app.innerHTML+=`<label>Periode · ${week===db[gh].length-1?'berjalan':'riwayat terkunci'}<select onchange="week=+this.value;render()">${options(db[gh].map(sessionName),week)}</select></label>
 <label>Gejala<select onchange="filter=+this.value;render()"><option value="-1">Semua gejala</option>${shown.map(i=>`<option value="${i}" ${filter===i?'selected':''}>${esc(diseases[i].name)}</option>`).join('')}</select></label>
 <section class="dark"><div class="line"><div><div class="big">${t.cases}</div><small>tanaman bergejala</small></div><div style="text-align:right"><div class="big">${t.inc}</div><small>insidensi</small></div></div>
 ${a?`<small>Periode lalu ${a.cases} · ${a.inc}<br>Perubahan ${diff(t.cases,a.cases)} · ${a.exam&&t.exam?(100*(t.cases/t.exam-a.cases/a.exam)).toFixed(1)+' poin persentase':'N/A'}</small>
 <div class="tiles">${tile(t.fresh,'Kasus baru')+tile(t.continued,'Berlanjut')+tile(t.gone,'Tidak lagi teramati')+tile(t.first,'Temuan pertama')+tile(t.removed,'Eradikasi baru')+tile(cumulative.size,'Kumulatif, semua gejala')}</div>`:'<small>Periode pertama · kumulatif bergejala '+cumulative.size+'</small>'}</section>
 ${t.done<t.target||a&&a.done<a.target?'<p class="warn">⚠ Pemeriksaan belum lengkap. Hasil antarperiode belum setara.</p>':''}
 <h3>Peta status</h3><div class="rwrap"><canvas id="rmap"></canvas></div><small>Geser ke samping untuk melihat seluruh GH. Polybag 001 di sisi pintu (kanan), B1 di bawah.</small>${btn('Unduh gambar peta (PNG)','downloadR()')}
 <h3>Perubahan penyakit${prev?' dari '+sessionName(prev,week-1):''}</h3>${updates(s,prev,g,shown)}`+
 '<h3>Status tanaman</h3><section><div>'+progress(t)+'</div><div>'+[1,2,3,4,0].map(i=>`<div class="count"><span><i class="s${i}">${marks[i]}</i>${labels[i]}</span><b>${t.count[i]}</b></div>`).join('')+'</div><small>Posisi awal '+g.plants.length+' · Hidup '+(t.exam+t.count[0])+' · Hidup diperiksa '+t.exam+'</small></section>'+
 '<h3>Per baris</h3>'+table(['Baris','Diperiksa','Kasus','Insidensi'],g.rows.map(r=>{let x=stats(s,prev,r.items,filter);return [rowName(r.id),x.done+'/'+x.target,x.cases,x.inc]}))+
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
  let chip=d==null?'<span class="chip same">Periode pertama</span>':`<span class="chip ${cls}">${d>0?'▲ +':d<0?'▼ ':'= '}${d} (${relative(x.cases,y.cases)})</span>`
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