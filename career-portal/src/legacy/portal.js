

// Portal karier terhubung ke API Recruitment Laravel; tidak menggunakan data demo.

// Status lamaran dari HCM: GET /applications/mine -> [{application_no,job_id,position,created_at,stage,history:[{at,status,note}]}]

// Endpoint: /register, /login, /profile, /vacancies, /applications, /applications/mine.

const API_BASE=document.documentElement.dataset.apiBase||"/api/public/recruitment";

let JOBS=[];

const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

let curApp=0,flash=null,welcome=0,cat="Semua",kw="",user=null,token=null,pendingJob=0,myApps=[];

const show=(el,cls,h)=>{el.className="msg show "+cls;el.innerHTML=h};

const authHeaders=()=>({Accept:"application/json",...(token?{Authorization:"Bearer "+token}:{})});

async function ensureCsrfToken(){
 const r=await fetch("/sanctum/csrf-cookie",{method:"GET",credentials:"same-origin",headers:{Accept:"application/json"}});
 if(!r.ok)throw new Error("Gagal mengambil token keamanan. Muat ulang halaman dan coba lagi.");
 const cookie=document.cookie.split("; ").find(v=>v.startsWith("XSRF-TOKEN="));
 if(!cookie)throw new Error("Cookie keamanan tidak ditemukan. Muat ulang halaman dan coba lagi.");
 return decodeURIComponent(cookie.substring("XSRF-TOKEN=".length));
}

async function request(path,{method="GET",body=null,form=false}={}){
 const verb=method.toUpperCase();
 const sameOrigin=API_BASE.startsWith("/");
 const headers={...authHeaders()};
 if(body&&!form)headers["Content-Type"]="application/json";
 if(!["GET","HEAD","OPTIONS"].includes(verb)&&sameOrigin)headers["X-XSRF-TOKEN"]=await ensureCsrfToken();
 const r=await fetch(API_BASE+path,{method:verb,headers,credentials:sameOrigin?"same-origin":"omit",body:body?(form?body:JSON.stringify(body)):undefined});
 const j=r.status===204?{}:await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(j.message||`Permintaan gagal (${r.status}).`);
 return j;
}

function normalizeUser(u){const p=u?.profile||{};return {...u,phone:p.phone||"",dob:p.dob||"",city:p.city||"",edu:p.edu||"",school:p.school||"",major:p.major||"",cert:p.cert||"",exp:p.exp||"",cv:p.has_cv?(p.cv_original_name||"CV tersimpan"):""};}

function normalizeVacancy(v){const lines=x=>Array.isArray(x)?x:String(x||"").split(/\r?\n/).map(t=>t.trim()).filter(Boolean);return {id:v.code,code:v.code,title:v.title,dept:v.dept,type:v.type,loc:v.location,open:v.opened,close:v.closing,sum:v.summary||v.description||"",req:lines(v.requirements),ben:lines(v.benefits)};}

async function loadVacancies(){const rows=await request("/vacancies");JOBS=(Array.isArray(rows)?rows:[]).map(normalizeVacancy);render();}

async function loadApplications(){if(!token){myApps=[];return;}const rows=await request("/applications/mine");myApps=(Array.isArray(rows)?rows:[]).map(a=>({no:a.code,jobId:a.vacancy_code,position:a.vacancy_title,at:a.applied,stage:a.stage,offering:a.offering||null,history:[{at:a.applied,status:a.stage,note:a.status}]}));}

async function loadAccount(){const u=await request("/me");user=normalizeUser(u);await loadApplications();renderAuth();if(location.hash==="#profil")route();}



const REQ=[["phone","Telepon"],["dob","Tanggal lahir"],["city","Kota domisili"],["edu","Pendidikan terakhir"],["school","Institusi"],["major","Jurusan"],["exp","Pengalaman"],["cv","CV"]];

const STAGES=["Screening","Interview","Offering","Diterima","Ditolak"];

const fmt=d=>new Date(d).toLocaleString("id-ID",{day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"});

const fmtD=d=>d?new Date(d+"T00:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"}):"-";

const pct=()=>user?Math.round(REQ.filter(([k])=>String(user[k]||"").trim()).length/REQ.length*100):0;

// slideshow

const sl=[...document.querySelectorAll(".sl")];let si=0,tm;

$("#dots").innerHTML=sl.map((_,i)=>`<button aria-label="Gambar ${i+1}" data-s="${i}"></button>`).join("");

function go(i){si=i;sl.forEach((s,k)=>s.classList.toggle("on",k===i));document.querySelectorAll("#dots button").forEach((b,k)=>b.classList.toggle("on",k===i))}

function auto(){clearInterval(tm);if(!matchMedia("(prefers-reduced-motion:reduce)").matches)tm=setInterval(()=>go((si+1)%sl.length),6000)}

go(0);auto();

// routing

function route(){

 const h=location.hash;

 if(h==="#profil"){

  if(!user){location.hash="#beranda";openAuth("masuk","Masuk untuk membuka profil Anda.");return}

  $("#vHome").hidden=true;$("#vProfil").hidden=false;renderProfil();scrollTo(0,0);return}

 const wasP=!$("#vProfil").hidden;$("#vHome").hidden=false;$("#vProfil").hidden=true;

 if(wasP&&h)setTimeout(()=>document.querySelector(h)?.scrollIntoView(),0);

}

addEventListener("hashchange",route);

function renderAuth(){

 $("#auth").innerHTML=user?`<a class="av" href="#profil" title="Profil saya">${esc(user.name.trim()[0]||"P").toUpperCase()}</a><a class="btn b s" href="#profil">Profil saya</a><button class="btn o s" id="out">Keluar</button>`:`<button class="btn o s" data-auth="daftar">Daftar</button><button class="btn s" data-auth="masuk">Masuk</button>`;

}

// lowongan

function render(){

 const cats=["Semua",...new Set(JOBS.map(j=>j.dept))];

 $("#filters").innerHTML=cats.map(c=>`<button class="${c===cat?"on":""}" data-c="${esc(c)}">${esc(c)}</button>`).join("");

 const list=JOBS.filter(j=>(cat==="Semua"||j.dept===cat)&&(j.title+" "+j.loc).toLowerCase().includes(kw));

 $("#jobs").innerHTML=list.length?list.map(j=>`<article class="job"><h3>${esc(j.title)}</h3><div class="tags"><span class="t">${esc(j.dept)}</span><span>${esc(j.type)}</span><span>${esc(j.loc)}</span><span>Dibuka: ${fmtD(j.open)}</span><span>Ditutup: ${fmtD(j.close)}</span></div><p>${esc(j.sum)}</p>

 <div class="acts"><button class="btn o s" data-d="${j.id}" aria-expanded="false">Lihat detail ↓</button><button class="btn s" data-a="${j.id}">Lamar posisi</button></div>

 <div class="det" id="d${j.id}"><h4>Persyaratan</h4><ul>${j.req.map(r=>`<li>${esc(r)}</li>`).join("")}</ul><h4>Benefit</h4><ul>${j.ben.map(r=>`<li>${esc(r)}</li>`).join("")}</ul></div></article>`).join(""):'<div class="empty">Tidak ada lowongan yang cocok dengan pencarian Anda.</div>';

 const el=$("#jobs"),cards=[...el.querySelectorAll(".job")],n=innerWidth>900?2:1;

 if(cards.length){el.innerHTML="";const cols=Array.from({length:n},()=>{const c=document.createElement("div");c.className="jc";el.append(c);return c});cards.forEach((c,i)=>cols[i%n].append(c))}

}

let wide=innerWidth>900;addEventListener("resize",()=>{if((innerWidth>900)!==wide){wide=innerWidth>900;render()}});

$("#q").addEventListener("input",e=>{kw=e.target.value.trim().toLowerCase();render()});

// profil

function renderProfil(){

 const p=pct(),job=JOBS.find(j=>j.id==pendingJob);

 const f=(k,l,t="text",ph="")=>`<label>${l}<input name="${k}" type="${t}" value="${esc(user[k]||"")}" placeholder="${ph}"></label>`;

 $("#pg").innerHTML=`<aside class="card side"><div class="av">${esc(user.name.trim()[0]||"P").toUpperCase()}</div><b>${esc(user.name)}</b><small>${esc(user.email)}</small>

 <div class="prog"><i style="width:${p}%"></i></div><div class="pc">Kelengkapan profil ${p}%</div>

 <nav class="sn"><a href="#profil" data-go="dd">Data diri</a><a href="#profil" data-go="pp">Pendidikan dan pengalaman</a><a href="#profil" data-go="dk">Dokumen</a><a href="#profil" data-go="lm">Lamaran saya${p<100?" (terkunci)":""}</a></nav></aside>

 <div class="stack">

 ${welcome?`<div class="msg ok show">Akun berhasil dibuat. Selamat datang, <b>${esc(user.name)}</b>! Lengkapi profil Anda untuk mulai melamar lowongan.</div>`:""}

 ${job&&p<100?`<div class="pend"><span>Posisi yang akan dilamar: <b>${esc(job.title)}</b>. Lengkapi data diri sampai 100% terlebih dahulu; setelah itu lamaran otomatis tercatat.</span></div>`:""}

 <form class="card" id="fProfil" novalidate>

  <h3 id="dd">Data diri</h3><div class="g2">

  ${f("name","Nama lengkap")}<label>Email<input value="${esc(user.email)}" disabled></label>${f("phone","Nomor telepon","tel")}${f("dob","Tanggal lahir","date")}

  <div class="full">${f("city","Kota domisili","text","Contoh: Surabaya")}</div></div>

  <h3 id="pp" style="margin-top:26px">Pendidikan dan pengalaman</h3><div class="g2">

  <label>Pendidikan terakhir<select name="edu"><option value="">Pilih</option>${["SMA/SMK","D3","S1","S2"].map(o=>`<option ${user.edu===o?"selected":""}>${o}</option>`).join("")}</select></label>

  ${f("school","Institusi")}${f("major","Jurusan")}${f("cert","Sertifikasi (jika ada)","text","Contoh: K3 Listrik, TKBT2")}

  <label class="full">Ringkasan pengalaman kerja<textarea name="exp" rows="4" placeholder="Tulis pengalaman kerja atau magang Anda. Isi Fresh graduate bila belum ada.">${esc(user.exp||"")}</textarea></label></div>

  <h3 id="dk" style="margin-top:26px">Dokumen</h3><label>CV (PDF atau Word, maksimal 2 MB)<input type="file" name="cvfile" accept=".pdf,.doc,.docx"></label><p class="note" style="margin-top:8px">${user.cv?"File tersimpan: "+esc(user.cv):"Belum ada CV yang diunggah."}</p>

  <div style="margin-top:20px"><button class="btn b" type="submit">Simpan profil</button></div><div class="msg" id="pm" role="status"></div></form>

 <div class="card"><h3 id="lm">Lamaran saya</h3><div id="apps"></div></div></div>`;

 renderApps();

}

function renderApps(){const e=$("#apps");if(!e)return;

 if(pct()<100){const miss=REQ.filter(([k])=>!String(user[k]||"").trim()).map(([,l])=>l);

  e.innerHTML=`<div class="lock"><b>Lamaran saya terkunci.</b> Lengkapi data diri sampai 100% untuk melihat lamaran. Data yang masih kosong:<ul>${miss.map(m=>`<li>${esc(m)}</li>`).join("")}</ul></div>`;return}

 const pendingOffer=myApps.filter(x=>x.offering&&x.offering.status==="Terkirim").length;

 e.innerHTML=(flash?`<div class="msg ${flash.c} show" style="margin:0 0 14px">${flash.h}</div>`:"")

 +(pendingOffer?`<div class="msg in show" style="margin:0 0 14px">Kamu punya ${pendingOffer} offering letter yang menunggu konfirmasi. Konfirmasi langsung pada daftar lamaran di bawah.</div>`:"")

 +(myApps.length?myApps.map(x=>{const n=x.history.length>1;const o=x.offering;const off=o&&o.status==="Terkirim";const offCard=o?`<div class="offering-card" style="margin-top:10px;padding:12px;border:1px solid #e2e8f0;border-radius:10px"><b>Offering Letter ${esc(o.number||"")}</b> · ${esc(o.status)}<dl class="dl" style="margin:8px 0"><dt>Posisi</dt><dd>${esc(o.position_title||"-")}</dd><dt>Tanggal bergabung</dt><dd>${fmtD(o.join_date)}</dd><dt>Gaji</dt><dd>Rp ${Number(o.salary||0).toLocaleString("id-ID")}</dd>${o.contract_type?`<dt>Kontrak</dt><dd>${esc(o.contract_type)}</dd>`:""}${o.work_location?`<dt>Lokasi kerja</dt><dd>${esc(o.work_location)}</dd>`:""}${o.work_time?`<dt>Waktu kerja</dt><dd>${esc(o.work_time)}</dd>`:""}<dt>Berlaku hingga</dt><dd>${fmtD(o.valid_until)}</dd>${o.rejection_reason?`<dt>Alasan penolakan</dt><dd>${esc(o.rejection_reason)}</dd>`:""}</dl><div class="acts" style="justify-content:flex-start;margin-top:8px">${letterButtons(o)}</div>${off?`<label style="font-size:13px">Tanda tangan digital (.png/.jpg - otomatis transparan)</label><input type="file" class="signFile" accept=".png,.jpg,.jpeg" style="display:block;margin:6px 0"><div class="signPreview" style="margin:4px 0 8px"></div><label style="font-size:13px">Alasan (wajib jika menolak)</label><textarea class="offReason" rows="2" style="width:100%;margin:6px 0 10px"></textarea><div class="acts" style="justify-content:flex-start"><button class="btn b s" data-off="${o.id}" data-decision="terima">Setuju &amp; Tanda Tangan Kontrak</button><button class="btn o s" data-off="${o.id}" data-decision="tolak">Tolak Penawaran</button></div>`:""}</div>`:"";return `<div class="app"><div><b>${esc(x.position)}</b>${esc(x.no)}</div><div><button class="btn o s" data-v="${x.jobId}">Lihat detail</button><span class="upd${n||off?" n":""}">${off?"Offering letter menunggu konfirmasi":n?"Ada pembaruan status":"Belum ada perubahan"}</span></div>${offCard}</div>`}).join(""):'<p class="note">Belum ada lamaran. Untuk melamar, pilih posisi di halaman <a href="#lowongan" style="color:var(--blue-d);font-weight:700">Lowongan Kerja</a>.</p>')}

function openApp(id){

 const a=myApps.find(x=>x.jobId===id);if(!a)return;curApp=id;flash=null;

 const job=JOBS.find(j=>j.id===id)||{},u=a.history.length>1;

 $("#dAppBody").innerHTML=`<dl class="dl"><dt>Posisi dilamar</dt><dd>${esc(a.position)}</dd><dt>Divisi dan lokasi</dt><dd>${esc(job.dept||"-")}, ${esc(job.loc||"-")}</dd><dt>Nomor lamaran</dt><dd>${esc(a.no)}</dd><dt>Tanggal dan waktu daftar</dt><dd>${fmt(a.at)}</dd><dt>Lowongan dibuka</dt><dd>${fmtD(job.open)}</dd><dt>Lowongan ditutup</dt><dd>${fmtD(job.close)}</dd><dt>Status lamaran</dt><dd>${esc(a.stage)}</dd></dl>${a.offering?`<div class="offering-card" style="margin-top:18px;padding:14px;border:1px solid #e2e8f0;border-radius:12px"><b>Offering Letter ${esc(a.offering.number||"")}</b><dl class="dl"><dt>Posisi</dt><dd>${esc(a.offering.position_title||"-")}</dd><dt>Tanggal bergabung</dt><dd>${fmtD(a.offering.join_date)}</dd><dt>Gaji</dt><dd>Rp ${Number(a.offering.salary||0).toLocaleString("id-ID")}</dd>${a.offering.allowance?`<dt>Tunjangan / fasilitas</dt><dd>${esc(a.offering.allowance)}</dd>`:""}${a.offering.contract_type?`<dt>Kontrak</dt><dd>${esc(a.offering.contract_type)}</dd>`:""}${a.offering.work_location?`<dt>Lokasi kerja</dt><dd>${esc(a.offering.work_location)}</dd>`:""}${a.offering.work_time?`<dt>Waktu kerja</dt><dd>${esc(a.offering.work_time)}</dd>`:""}<dt>Berlaku hingga</dt><dd>${fmtD(a.offering.valid_until)}</dd><dt>Status penawaran</dt><dd>${esc(a.offering.status)}</dd>${a.offering.rejection_reason?`<dt>Alasan penolakan</dt><dd>${esc(a.offering.rejection_reason)}</dd>`:""}</dl><div class="acts" style="justify-content:flex-start;margin-top:8px"><div class="acts" style="justify-content:flex-start;margin-top:8px">${letterButtons(a.offering)}</div>${a.offering.status==="Terkirim"?`<label style="font-size:13px">Tanda tangan digital (.png/.jpg - otomatis transparan)</label><input type="file" class="signFile" accept=".png,.jpg,.jpeg" style="display:block;margin:6px 0"><div class="signPreview" style="margin:4px 0 8px"></div><label style="font-size:13px">Alasan (wajib jika menolak)</label><textarea class="offReason" rows="2" style="width:100%;margin:6px 0 10px"></textarea><div class="acts" style="justify-content:flex-start"><button class="btn b s" data-off="${a.offering.id}" data-decision="terima">Setuju &amp; Tanda Tangan Kontrak</button><button class="btn o s" data-off="${a.offering.id}" data-decision="tolak">Tolak Penawaran</button></div>`:""}</div>`:""}

 <div class="acts" style="justify-content:flex-end;margin-top:22px"><button class="btn b s" id="printApp">Cetak bukti</button><button class="btn o s" id="closeApp">Tutup</button></div>`;

 $("#dApp").showModal()}

function printProof(id){

 const a=myApps.find(x=>x.jobId===id);if(!a)return;const job=JOBS.find(j=>j.id===id)||{};

 const r=[["Nomor lamaran",a.no],["Nama pelamar",user.name],["Email",user.email],["Telepon",user.phone||"-"],["Posisi dilamar",a.position],["Divisi",job.dept||"-"],["Lokasi",job.loc||"-"],["Tanggal dan waktu daftar",fmt(a.at)],["Periode lowongan",fmtD(job.open)+" sampai "+fmtD(job.close)],["Status saat dicetak",a.stage]];

 $("#printArea").innerHTML=`<img src="${document.querySelector(".logo").src}" alt="Teknologi Berjaya" style="height:48px"><h2>Bukti Pendaftaran Lamaran</h2><p>Bawa dokumen ini saat datang ke CV Teknologi Berjaya sebagai bukti bahwa Anda telah mendaftar.</p><table>${r.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table><p style="font-size:12px">Dicetak pada ${fmt(new Date())}</p>`;

 window.print()}

// auth dialog

function openAuth(tab,info){

 $("#fMasuk").style.display=tab==="masuk"?"grid":"none";$("#fDaftar").style.display=tab==="daftar"?"grid":"none";

 document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("on",b.dataset.tab===tab));

 const i=$("#info");i.className=info?"msg in show":"msg in";i.textContent=info||"";$("#mm").className="msg";$("#md").className="msg";

 if(!$("#dlg").open)$("#dlg").showModal();

}

async function afterAuth(u,t,toProfile){token=t;try{sessionStorage.setItem("tb_applicant_token",t)}catch{} user=normalizeUser(u);await loadApplications();$("#dlg").close();renderAuth();if(toProfile||pendingJob){if(location.hash==="#profil")route();else location.hash="#profil"}}

async function api(path,body,method="POST"){return request(path,{method,body});}

function apply(id){

 pendingJob=id;

 if(!user)return openAuth("masuk","Daftar atau masuk untuk melamar posisi ini.");

 if(pct()<100){if(location.hash==="#profil")route();else location.hash="#profil";return}

 sendApp(id)

}

async function sendApp(id){

 const job=JOBS.find(j=>j.id==id);if(!job)return;

 const go=()=>{if(location.hash==="#profil")route();else location.hash="#profil";setTimeout(()=>$("#lm")?.scrollIntoView(),80)};

 if(myApps.some(a=>a.jobId===job.id)){pendingJob=0;flash={c:"in",h:"Anda sudah melamar posisi ini."};return go()}

 try{const j=await api("/applications",{vacancy_code:job.code});await loadApplications();pendingJob=0;flash={c:"ok",h:`Lamaran untuk <b>${esc(job.title)}</b> berhasil dikirim dengan nomor ${esc(j.application?.code||"")}.`};go();}

 catch(x){flash={c:"er",h:esc(x.message||"Lamaran belum tersimpan. Coba lagi.")};go()}

}

document.addEventListener("click",e=>{

 const c=e.target.closest("[data-c]"),d=e.target.closest("[data-d]"),a=e.target.closest("[data-a]"),au=e.target.closest("[data-auth]"),t=e.target.closest("[data-tab]"),s=e.target.closest("[data-s]"),g=e.target.closest("[data-go]");

 if(c){cat=c.dataset.c;render()}

 if(d){const p=$("#d"+d.dataset.d),o=p.classList.toggle("open");d.textContent=o?"Tutup detail ↑":"Lihat detail ↓";d.setAttribute("aria-expanded",o)}

 if(a)apply(a.dataset.a);

 if(au)openAuth(au.dataset.auth);if(t)openAuth(t.dataset.tab);

 if(s){go(+s.dataset.s);auto()}

 if(g){e.preventDefault();document.getElementById(g.dataset.go).scrollIntoView({behavior:"smooth"})}

 if(e.target.id==="out"){request("/logout",{method:"POST"}).catch(()=>{});try{sessionStorage.removeItem("tb_applicant_token")}catch{} user=null;token=null;myApps=[];pendingJob=0;flash=null;renderAuth();location.hash="#beranda";route()}

 const v=e.target.closest("[data-v]");if(v)openApp(v.dataset.v);

 const lb=e.target.closest("[data-letter]");if(lb){const w=window.open("","_blank");fetch(API_BASE+"/applications/offering-document?offering_id="+encodeURIComponent(lb.dataset.letter)+"&signed="+(lb.dataset.signed==="0"?"0":"1"),{headers:authHeaders(),credentials:"same-origin"}).then(async res=>{if(!res.ok){const j=await res.json().catch(()=>({}));throw new Error(j.message||"Gagal memuat surat ("+res.status+").")}return res.text()}).then(html=>{if(!w){alert("Popup diblokir. Izinkan popup untuk melihat surat.");return}w.document.open();w.document.write(html);w.document.close()}).catch(err=>{if(w)w.close();alert(err.message)})}

 const ob=e.target.closest("[data-off]");if(ob){const decision=ob.dataset.decision,card=ob.closest(".offering-card"),signFile=card&&card.querySelector(".signFile"),reasonEl=card&&card.querySelector(".offReason"),reason=((reasonEl||{}).value||"").trim();if(decision==="terima"&&signFile&&signFile.files.length&&!card.dataset.signReady){alert("Tanda tangan masih diproses, coba lagi sebentar.");return}if(decision==="tolak"&&!reason){if(reasonEl)reasonEl.focus();return}if(!confirm(decision==="terima"?"Setuju dengan penawaran dan tanda tangan kontrak?":"Tolak penawaran ini?"))return;const fd=new FormData();fd.append("offering_id",ob.dataset.off);fd.append("decision",decision);fd.append("reason",reason);if(decision==="terima"&&card&&card.__signFile)fd.append("signature",card.__signFile);ob.disabled=true;request("/applications/offering-response",{method:"POST",form:true,body:fd}).then(async()=>{await loadApplications();const d=$("#dApp");if(d&&d.open)d.close();flash={c:"ok",h:decision==="terima"?"Offering letter disetujui. Selamat!":"Penolakan offering letter tersimpan."};renderApps()}).catch(err=>{ob.disabled=false;alert(err.message)})}

 if(e.target.id==="printApp")printProof(curApp);

 if(e.target.id==="xApp"||e.target.id==="closeApp")$("#dApp").close();

});

$("#x").onclick=()=>$("#dlg").close();

$("#burger").onclick=()=>$("#nav").classList.toggle("open");$("#nav").onclick=()=>$("#nav").classList.remove("open");

$("#fDaftar").addEventListener("submit",async e=>{

 e.preventDefault();const fd=new FormData(e.target),v=Object.fromEntries(fd),m=$("#md");

 if(!v.name.trim()||!v.phone.trim()||!/^\S+@\S+\.\S+$/.test(v.email))return show(m,"er","Lengkapi nama, email, dan nomor telepon dengan benar.");

 if(v.password.length<8)return show(m,"er","Kata sandi minimal 8 karakter.");

 if(v.password!==v.password2)return show(m,"er","Kata sandi dan pengulangannya tidak sama.");

 if(!v.agree)return show(m,"er","Centang persetujuan pemrosesan data pribadi untuk melanjutkan.");

 try{let j;

  j=await api("/register",{name:v.name,email:v.email,phone:v.phone,password:v.password,password_confirmation:v.password,privacy:v.agree?1:0});



  e.target.reset();welcome=1;await afterAuth(j.user,j.token,true);

 }catch(x){show(m,"er",esc(x.message||"Pendaftaran belum berhasil. Coba lagi."))}

});

$("#fMasuk").addEventListener("submit",async e=>{

 e.preventDefault();const v=Object.fromEntries(new FormData(e.target)),m=$("#mm");

 if(!v.email||!v.password)return show(m,"er","Isi email dan kata sandi.");

 try{let j;

  j=await api("/login",v);



  e.target.reset();await afterAuth(j.user,j.token,false);

 }catch(x){show(m,"er",esc(x.message||"Masuk belum berhasil. Coba lagi."))}

});

document.addEventListener("submit",async e=>{

 if(e.target.id!=="fProfil")return;e.preventDefault();const fd=new FormData(e.target),m=$("#pm"),file=fd.get("cvfile");

 if(file&&file.size>2*1024*1024)return show(m,"er","Ukuran CV maksimal 2 MB.");

 const v=Object.fromEntries(fd);delete v.cvfile;if(!v.name.trim())return show(m,"er","Nama lengkap wajib diisi.");

 try{

  const body=new FormData();Object.entries(v).forEach(([k,val])=>body.append(k,val));if(file&&file.size)body.append("cv",file);body.append("_method","PUT");

  const saved=await request("/profile",{method:"POST",body,form:true});

  user=normalizeUser(saved.user||await request("/profile"));await loadApplications();welcome=0;

  if(pct()===100&&pendingJob){renderAuth();return sendApp(pendingJob)}

  renderAuth();renderProfil();show($("#pm"),"ok",pct()===100?"Profil tersimpan dan sudah lengkap 100%. Lamaran saya sekarang terbuka.":"Profil tersimpan.");

 }catch{show(m,"er","Profil belum tersimpan. Coba lagi.")}

});

try{if(!localStorage.getItem("tb_ck"))$("#ck").classList.add("show")}catch{$("#ck").classList.add("show")}

const ckx=()=>{$("#ck").classList.remove("show");try{localStorage.setItem("tb_ck","1")}catch{}};$("#ckok").onclick=ckx;$("#ckno").onclick=ckx;

function letterButtons(o){if(!o||!o.id)return "";if(!o.has_signature)return `<button class="btn o s" data-letter="${o.id}" data-signed="0">Lihat surat</button>`;return `<button class="btn o s" data-letter="${o.id}" data-signed="0">Surat sebelum ttd</button><button class="btn o s" data-letter="${o.id}">Surat bertanda tangan</button>`}

function makeTransparent(file){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{try{const canvas=document.createElement("canvas");canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const ctx=canvas.getContext("2d");ctx.drawImage(img,0,0);const data=ctx.getImageData(0,0,canvas.width,canvas.height),p=data.data;for(let i=0;i<p.length;i+=4){const lum=(p[i]+p[i+1]+p[i+2])/3;if(lum>228)p[i+3]=Math.max(0,Math.round(p[i+3]*(255-lum)/(255-228)))}ctx.putImageData(data,0,0);canvas.toBlob(blob=>{URL.revokeObjectURL(url);if(!blob)return reject(new Error("Gagal membuat PNG transparan."));resolve(new File([blob],(file.name||"ttd").replace(/\.[^.]+$/,"")+".png",{type:"image/png"}))},"image/png")}catch(err){URL.revokeObjectURL(url);reject(err)}};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("File bukan gambar yang valid."))};img.src=url})}

document.addEventListener("change",event=>{const input=event.target.closest(".signFile");if(!input||!input.files[0])return;const card=input.closest(".offering-card"),preview=card&&card.querySelector(".signPreview");if(card){delete card.dataset.signReady;card.__signFile=null}makeTransparent(input.files[0]).then(file=>{if(card){card.__signFile=file;card.dataset.signReady="1"}if(preview)preview.innerHTML=`<img src="${URL.createObjectURL(file)}" alt="Tanda tangan" style="height:48px;background:#fff;border:1px dashed #cbd5e1;padding:4px">`}).catch(err=>{if(preview)preview.textContent="Gagal memproses tanda tangan: "+err.message})});

render();renderAuth();route();

(async()=>{try{await loadVacancies();}catch(e){const el=$("#jobs");if(el)el.innerHTML=`<div class="empty">Lowongan belum dapat dimuat. Muat ulang halaman beberapa saat lagi.</div>`;}

 try{const saved=sessionStorage.getItem("tb_applicant_token");if(saved){token=saved;await loadAccount();}}catch(e){try{sessionStorage.removeItem("tb_applicant_token")}catch{} token=null;user=null;myApps=[];renderAuth();}})();
