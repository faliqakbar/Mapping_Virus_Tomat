let draft=master(0),drafts=read('petakDrafts',[]),openBed=0,tab=0
draft.name='GH baru'
const spare=['#c2378f','#8a5a2b','#00a3b4','#1b2f8f','#ff9e9e','#b5a100','#5c1a1a','#e36bd2']
const tabs=()=>'<div class="seg" role="group" aria-label="Pengaturan">'+['Penyakit','Layout GH'].map((n,i)=>`<button class="${tab===i?'active':''}" aria-pressed="${tab===i}" onclick="tab=${i};builder();window.scrollTo(0,0)">${n}</button>`).join('')+'</div>'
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
 app.innerHTML=tabs()+'<div><h1>Daftar penyakit</h1><small>Ketuk kotak warna atau nama untuk mengubah. Tersimpan otomatis di HP ini dan berlaku untuk kedua GH.</small></div><section>'+
 order().map(i=>[diseases[i],i]).map(([d,i])=>d.active?`<div class="line disease"><input type="color" aria-label="Warna ${esc(d.name)}" value="${esc(d.color)}" onchange="colorDisease(${i},this)"><input id="disease${i}" aria-label="Nama penyakit" maxlength="40" enterkeyhint="done" value="${esc(d.name)}" onchange="renameDisease(${i},this)" onkeydown="if(event.key==='Enter')this.blur()">${d.note?'<small class="must">wajib catatan</small>':`<button class="icon danger" aria-label="Nonaktifkan ${esc(d.name)}" onclick="toggleDisease(${i},false)">✕</button>`}</div>`:'').join('')+'</section>'+
 btn('+ Tambah penyakit','addDisease()','primary')+
 (off.length?'<h3>Dinonaktifkan</h3><section>'+off.map(i=>`<div class="line"><span><i class="dot" style="${paint([i])}"></i>${esc(diseases[i].name)}</span>${btn('Aktifkan','toggleDisease('+i+',true)')}</div>`).join('')+'</section>':'')+
 '<small>Mengganti nama atau warna juga mengubah tampilan catatan lama. Untuk penyakit yang berbeda, tambahkan yang baru. Penyakit yang dinonaktifkan hilang dari form, tetapi catatan lamanya tetap ada di laporan.</small>'
}
function builder(){
 if(!tab){diseaseSettings();return}
 const field=(title,obj,k,path,min,max,step=1)=>`<label>${title}<input required ${min==null?'maxlength="48"':'type="number" inputmode="numeric" min="'+min+'" max="'+max+'" step="'+step+'"'} value="${esc(obj[k])}" oninput="${path}.${k}=${min==null?'this.value.trim()':'+this.value'};preview()"></label>`
 const main=(title,k,...args)=>field(title,draft,k,'draft',...args)
 app.innerHTML=tabs()+'<div><h1>Pengaturan layout</h1><small>Draf tersimpan terpisah dari kedua GH demo. Jarak dalam satuan relatif.</small></div>'+
 (drafts.length?'<div class="chips">'+drafts.map((v,i)=>btn(esc(v.name),'draft=structuredClone(drafts['+i+']);openBed=0;builder()')).join('')+'</div>':'')+
 '<div id="editor"><section><div class="grid">'+[['Nama GH','name'],['Kebun','farm'],['Komoditas','crop'],['Siklus','cycle'],['Arah belakang','orientation'],['Pintu dari kiri (%)','door',0,100],['Lebar lorong','gap',4,100],['Tanaman/polybag','slots',1,4]].map(a=>main(...a)).join('')+
 '</div><label>Metode<select onchange="draft.mode=+this.value">'+options(methods,draft.mode)+'</select></label></section>'+
 draft.beds.map((bed,i)=>`<details ${i===openBed?'open':''} ontoggle="if(this.open)openBed=${i}"><summary>BED-${pad(i+1)}<small>${bed.length} baris</small></summary><div class="in">`+
 bed.map((r,j)=>{
 let path='draft.beds['+i+']['+j+']'
 return '<div class="grid rowbox">'+[['ID baris','id'],['Polybag','n',1,200],['Jarak pusat','pitch',10,100],['Offset awal','offset',0,500]].map(([l,k,...a])=>field(l,r,k,path,...a)).join('')+
 `<label class="check"><input type="checkbox" ${r.reverse?'checked':''} onchange="${path}.reverse=this.checked;preview()">Balik nomor</label>`+
 btn('Hapus baris','draft.beds['+i+'].splice('+j+',1);builder()','danger',bed.length===1)+'</div>'
 }).join('')+'<div class="line fill">'+btn('Hapus bedengan','draft.beds.splice('+i+',1);builder()','danger',draft.beds.length===1)+btn('+ Baris','addRow('+i+')')+'</div></div></details>').join('')+
 btn('+ Bedengan','draft.beds.push([]);addRow(draft.beds.length-1)')+'</div><h3 id="total" role="status"></h3><div class="map"><canvas></canvas></div>'+btn('Simpan sebagai draf baru','saveDraft()','primary')
 preview()
}
function addRow(i){
 let n=1
 while(draft.beds.flat().some(r=>r.id==='R'+pad(n)))n++
 draft.beds[i].push({id:'R'+pad(n),n:30,pitch:14,offset:0,reverse:false});openBed=i;builder()
}
function preview(){
 let rows=draft.beds.flat(),ids=rows.map(r=>r.id.toUpperCase()),bags=rows.reduce((a,r)=>a+r.n,0)
 let err=Array.from(document.querySelectorAll('#editor input')).some(e=>!e.validity.valid||!e.value.trim())?'Lengkapi isian dan periksa batas angka.':new Set(ids).size!==ids.length?'ID baris harus unik.':bags*draft.slots>20000?'Batas pratinjau 20.000 tanaman.':''
 $('#total').textContent=err||rows.length+' baris · '+bags+' polybag · '+bags*draft.slots+' tanaman'
 $('#total').className=err?'err':''
 $('#app .map').hidden=!!err
 if(!err)mountMap(geometry(draft),null,'preview',draft)
 return !err
}
function saveDraft(){
 if(!preview()){$('#total').scrollIntoView({block:'center'});return toast($('#total').textContent)}
 let next=[...drafts,{...structuredClone(draft),id:'draft-'+Date.now()}]
 if(write('petakDrafts',next)){drafts=next;builder();toast('Draf tersimpan')}
}
