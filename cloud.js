// Sinkron cloud (Firebase Cloud Firestore): semua HP yang membuka link melihat data yang sama.
// localStorage tetap menjadi salinan di HP. Firestore menyimpan antrean saat offline dan mengirimnya saat sinyal kembali.
// Struktur: gh/{id} = {config (JSON), order}; gh/{id}/sessions/{n} = {id,date,label,previous,obs,history}; meta/app = {diseases}
// Perubahan dikirim sebagai selisih per tanaman (obs.<id>), jadi dua orang yang mengisi tanaman berbeda tidak saling menimpa.
// ?cloud=off mematikan sinkron; ?cloud=test memakai koleksi test_gh / test_meta untuk pengujian.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js'
import {getAuth,signInAnonymously,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js'
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,onSnapshot,setDoc,deleteDoc,getDocs,deleteField,arrayUnion,waitForPendingWrites} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js'

const firebaseConfig={
 apiKey:'AIzaSyDiVhtbYDRe2hSNYD-beXWdVM17LgMD9nc',
 authDomain:'petak-monitor.firebaseapp.com',
 projectId:'petak-monitor',
 storageBucket:'petak-monitor.firebasestorage.app',
 messagingSenderId:'75505174507',
 appId:'1:75505174507:web:a8d4ba846b8c9d6a26fbae'
}
const mode=new URLSearchParams(location.search).get('cloud')
if(mode!=='off')start()

function start(){
 const P=mode==='test'?'test_':'',flagKey='petakCloud',flag=P+firebaseConfig.projectId
 const app=initializeApp(firebaseConfig),auth=getAuth(app)
 const fs=initializeFirestore(app,{ignoreUndefinedProperties:true,localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})})
 const ghCol=collection(fs,P+'gh'),metaDoc=doc(fs,P+'meta','app')
 const sessCol=id=>collection(fs,P+'gh',id,'sessions'),sessDoc=(id,n)=>doc(fs,P+'gh',id,'sessions',String(n))
 const clone=v=>v===undefined?v:JSON.parse(JSON.stringify(v)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
 // Bentuk yang disimpan di cloud: tanpa targets (tidak ditampilkan di mana pun, dan besar)
 const pack=s=>clone({id:s.id,date:s.date,label:s.label,previous:s.previous,obs:s.obs||{},history:s.history||[]})
 const unpack=s=>({targets:[],history:[],obs:{},...s})
 const cfgData=(c,i)=>({config:JSON.stringify(c),order:i})
 window.cloudOn=true
 if(page===0)render()

 // Bayangan = keadaan terakhir yang sudah dikirim atau diterima; perubahan lokal dikirim sebagai selisih terhadapnya
 let shadow={},cfgShadow={},disShadow=''
 const takeLocal=()=>{shadow={};cfgShadow={};configs.forEach((c,i)=>{shadow[c.id]=db[i].map(pack);cfgShadow[c.id]=JSON.stringify(cfgData(c,i))});disShadow=JSON.stringify(diseases)}
 takeLocal()
 let ready=false,muted=false,started=false,migrating=false,dirty=new Set(),unsub={},remote={gh:null,ghServer:false,meta:undefined,metaServer:false,sess:{}}

 // Status di pojok kanan atas
 const status=t=>{let el=document.querySelector('#local');if(el)el.textContent=t}
 let waiting=0
 function syncing(){
  if(!navigator.onLine)return status('○ Offline · tersimpan di HP, dikirim saat online')
  status('● Menyinkron…');let n=++waiting
  waitForPendingWrites(fs).then(()=>{if(n===waiting)status('● Tersinkron')}).catch(()=>{})
 }
 const fail=e=>{console.warn('cloud',e);status(e?.code==='permission-denied'?'⚠ Cloud menolak akses (cek Rules)':'⚠ Sinkron gagal · data tetap di HP')}
 const send=p=>{p.catch(fail);return p}
 addEventListener('offline',()=>status('○ Offline · tersimpan di HP, dikirim saat online'))
 addEventListener('online',()=>{if(!auth.currentUser)login();else syncing()})

 // ---- Kirim perubahan lokal (dipanggil dari write() di app.js) ----
 window.cloudWrite=(k,v)=>{
  if(muted)return
  if(!ready){dirty.add(k);return}
  // Gagal kirim tidak boleh menggagalkan simpan lokal
  try{push(k,v);syncing()}catch(e){fail(e)}
 }
 function push(k,v){
  if(k==='petakGH')pushConfigs(v)
  else if(k==='petakDiseases')pushDiseases(v)
  else{let c=configs.find(c=>c.store===k);if(c&&cfgShadow[c.id])pushSessions(c.id,v)}
 }
 function pushDiseases(list){
  let js=JSON.stringify(list);if(js===disShadow)return
  disShadow=js;send(setDoc(metaDoc,{diseases:clone(list)}))
 }
 function pushConfigs(list){
  let ids=new Set()
  list.forEach((c,i)=>{
   ids.add(c.id);let data=cfgData(c,i),js=JSON.stringify(data)
   if(cfgShadow[c.id]===js)return
   let fresh=!cfgShadow[c.id];cfgShadow[c.id]=js;send(setDoc(doc(ghCol,c.id),data))
   // GH baru: data pengamatannya sudah ditulis ke localStorage sebelum daftar GH
   if(fresh){shadow[c.id]=[];pushSessions(c.id,read(c.store,[]))}
  })
  for(let id of Object.keys(cfgShadow))if(!ids.has(id)){
   for(let s of shadow[id]||[])send(deleteDoc(sessDoc(id,s.id)))
   send(deleteDoc(doc(ghCol,id)));delete cfgShadow[id];delete shadow[id]
  }
 }
 function pushSessions(id,list){
  let old=new Map((shadow[id]||[]).map(s=>[s.id,s]))
  for(let s of list.map(pack)){
   let o=old.get(s.id);old.delete(s.id)
   if(!o){send(setDoc(sessDoc(id,s.id),s));continue}
   let part={id:s.id},n=0,obs={}
   for(let k of new Set([...Object.keys(s.obs),...Object.keys(o.obs)]))if(!same(s.obs[k],o.obs[k])){obs[k]=s.obs[k]??deleteField();n++}
   // Banyak perubahan sekaligus (misalnya impor ulang): kirim pengamatan utuh, lebih ringkas daripada ribuan kolom
   if(n>200){send(setDoc(sessDoc(id,s.id),s));continue}
   if(n)part.obs=obs
   for(let f of ['date','label','previous'])if(s[f]!==o[f]){part[f]=s[f]??deleteField();n++}
   if(!same(s.history,o.history)){
    n++;let oh=o.history
    part.history=s.history.length>oh.length&&same(s.history.slice(0,oh.length),oh)?arrayUnion(...s.history.slice(oh.length)):s.history
   }
   if(n)send(setDoc(sessDoc(id,s.id),part,{merge:true}))
  }
  for(let o of old.values())send(deleteDoc(sessDoc(id,o.id)))
  shadow[id]=list.map(pack)
 }

 // ---- Terima perubahan dari HP lain ----
 function listen(){
  onSnapshot(metaDoc,{includeMetadataChanges:true},snap=>{remote.meta=snap.exists()?snap.data():null;remote.metaServer=!snap.metadata.fromCache;tick()},fail)
  onSnapshot(ghCol,{includeMetadataChanges:true},snap=>{
   remote.gh=snap.docs.map(d=>({id:d.id,...d.data()}));remote.ghServer=!snap.metadata.fromCache
   let ids=new Set(remote.gh.map(d=>d.id))
   for(let id of ids)if(!unsub[id])unsub[id]=onSnapshot(sessCol(id),s=>{remote.sess[id]=s.docs.map(d=>d.data()).sort((a,b)=>a.id-b.id);tick()},fail)
   for(let id of Object.keys(unsub))if(!ids.has(id)){unsub[id]();delete unsub[id];delete remote.sess[id]}
   tick()
  },fail)
 }
 let timer=0
 function tick(){
  if(!ready){
   // Pertama kali HP ini tersambung: gabungkan data HP ke cloud setelah keadaan server pasti diketahui
   if(!migrating&&remote.ghServer&&remote.metaServer&&remote.meta!==undefined){
    migrating=true
    migrate().then(()=>{localStorage.setItem(flagKey,flag);shadow={};cfgShadow={};disShadow='';ready=true;dirty.clear();tick()}).catch(e=>{migrating=false;fail(e)})
   }
   return
  }
  clearTimeout(timer);timer=setTimeout(apply,120)
 }
 function apply(){
  if(!remote.gh||remote.gh.some(d=>!remote.sess[d.id]))return
  // Cloud kosong (misalnya semua dokumen terhapus): isi lagi dari HP ini
  if(!remote.gh.length){takeLocal();cfgShadow={};pushConfigs(configs);pushDiseases(diseases);syncing();return}
  let list=remote.gh.slice().sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id))
  let next=list.map(d=>JSON.parse(d.config)),curId=configs[gh]?.id,wasLast=week>=db[gh].length-1
  let structural=!same(next,configs),changed=new Set()
  let nextDb=next.map((c,i)=>{
   let r=remote.sess[c.id]
   if(!same(shadow[c.id],r))changed.add(c.id)
   shadow[c.id]=clone(r);cfgShadow[c.id]=JSON.stringify({config:list[i].config,order:list[i].order})
   let old=configs.findIndex(x=>x.id===c.id)
   return !changed.has(c.id)&&old>=0?db[old]:r.length?r.map(unpack):[session(geometry(c),today())]
  })
  for(let id of Object.keys(cfgShadow))if(!next.some(c=>c.id===id)){delete cfgShadow[id];delete shadow[id]}
  let dis=remote.meta?.diseases
  if(dis)disShadow=JSON.stringify(dis)
  // Cloud masih memakai nama lama: ganti nama lalu kirim balik (indeks tetap)
  if(dis&&renameDiseases(dis=clone(dis)))setTimeout(()=>pushDiseases(diseases),0)
  let disChanged=dis&&!same(dis,diseases)
  if(!structural&&!changed.size&&!disChanged){syncedIfIdle();return}
  muted=true
  try{
   if(structural){configs=next;maps=configs.map(geometry);write('petakGH',configs)}
   db=nextDb
   configs.forEach((c,i)=>{if(changed.has(c.id))write(c.store,db[i])})
   if(disChanged){diseases=dis;write('petakDiseases',diseases)}
  }finally{muted=false}
  status('● Menyinkron…')
  gh=Math.max(0,configs.findIndex(c=>c.id===curId));if(!configs[gh])gh=0
  week=wasLast?db[gh].length-1:Math.min(week,db[gh].length-1)
  repaint(structural||disChanged,changed.has(configs[gh].id))
  syncedIfIdle()
 }
 const syncedIfIdle=()=>{if(navigator.onLine)waitForPendingWrites(fs).then(()=>status('● Tersinkron')).catch(()=>{})}
 // Gambar ulang tanpa mengganggu: tunggu form tertutup; di Scouting hanya gambar ulang peta (zoom tetap)
 let later=false
 function repaint(full,mine){
  if(dlg.open){later=true;return}
  if(page===3&&editing!==null)return
  if(page===1&&!full){if(mine)refresh();return}
  if(page===2&&!full&&!mine)return
  render()
 }
 dlg.addEventListener('close',()=>{if(later){later=false;setTimeout(()=>repaint(true,true),50)}})

 // Gabung pertama: GH yang belum ada di cloud diunggah. GH yang sudah ada memakai data cloud,
 // kecuali cloud masih kosong catatannya sementara HP ini punya catatan. Indeks penyakit disamakan lewat namanya.
 async function migrate(){
  status('● Menyambungkan ke cloud…')
  let cloud=new Map(remote.gh.map(d=>[d.id,d])),cloudDis=remote.meta?.diseases
  let target=clone(cloudDis||diseases);renameDiseases(target)
  let map=diseases.map(d=>{let i=target.findIndex(x=>x.name.toLowerCase()===d.name.toLowerCase());if(i<0){target.push(clone(d));i=target.length-1}return i})
  const fix=list=>list.map(s=>{let t=pack(s);for(let o of [...Object.values(t.obs),...t.history])if(o.d)o.d=o.d.map(i=>map[i]??i);return t})
  let order=cloud.size,jobs=[]
  for(let [i,c] of configs.entries()){
   let hasObs=db[i].some(s=>Object.keys(s.obs).length)
   if(!cloud.has(c.id)){
    jobs.push(setDoc(doc(ghCol,c.id),cfgData(c,order++)))
    for(let s of fix(db[i]))jobs.push(setDoc(sessDoc(c.id,s.id),s))
   }else if(hasObs){
    let snap=await getDocs(sessCol(c.id))
    if(!snap.docs.some(d=>Object.keys(d.data().obs||{}).length)){
     let keep=new Set(db[i].map(s=>String(s.id)))
     for(let d of snap.docs)if(!keep.has(d.id))jobs.push(deleteDoc(d.ref))
     for(let s of fix(db[i]))jobs.push(setDoc(sessDoc(c.id,s.id),s))
    }
   }
  }
  if(!cloudDis||!same(target,cloudDis))jobs.push(setDoc(metaDoc,{diseases:target}))
  await Promise.all(jobs)
 }

 const login=()=>signInAnonymously(auth).catch(e=>{console.warn('login',e);status(navigator.onLine?'⚠ Gagal masuk ke cloud':'○ Offline · tersimpan di HP')})
 onAuthStateChanged(auth,u=>{
  if(!u)return login()
  if(started)return
  started=true
  if(localStorage.getItem(flagKey)===flag){
   ready=true
   for(let k of dirty)push(k,read(k,null)??[])
   dirty.clear()
  }else status('● Menyambungkan ke cloud…')
  listen()
 })
}
