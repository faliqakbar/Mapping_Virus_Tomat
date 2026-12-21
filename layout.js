let draft=master(0),drafts=read('petakDrafts',[]),openBed=0
draft.name='GH baru'
function builder(){
 const field=(title,obj,k,path,min,max,step=1)=>`<label>${title}<input required ${min==null?'maxlength="48"':'type="number" inputmode="numeric" min="'+min+'" max="'+max+'" step="'+step+'"'} value="${esc(obj[k])}" oninput="${path}.${k}=${min==null?'this.value.trim()':'+this.value'};preview()"></label>`
 const main=(title,k,...args)=>field(title,draft,k,'draft',...args)
 app.innerHTML='<div><h1>Pengaturan layout</h1><small>Draf tersimpan terpisah dari kedua GH demo. Jarak dalam satuan relatif.</small></div>'+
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
