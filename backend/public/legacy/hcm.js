/* HCM V2 — local presentation data and workflows. No external API. */
const projectSeed=[{id:'PRJ-2026-001',name:'Maintenance Transformator',site:'Cikarang',kind:'Proyek',manager:'Budi Santoso',status:'Aktif'},{id:'PRJ-2026-004',name:'Testing & Commissioning Cubicle',site:'Cikarang',kind:'Proyek',manager:'Budi Santoso',status:'Aktif'},{id:'PRJ-2026-005',name:'Produksi & Instalasi Panel Listrik',site:'Site Surabaya',kind:'Produksi',manager:'Hendra Gunawan',status:'Aktif'},{id:'INT-2026',name:'Internal / Overhead',site:'Kantor Pusat',kind:'Internal',manager:'Rina Wijaya',status:'Aktif'}];
state.projects??=projectSeed;
state.assignments??=[['EMP-001','PRJ-2026-001'],['EMP-004','PRJ-2026-001'],['EMP-008','PRJ-2026-004'],['EMP-006','PRJ-2026-005'],['EMP-013','PRJ-2026-005'],['EMP-010','PRJ-2026-005']].map(([emp,project],i)=>({id:'ASG-'+String(i+1).padStart(3,'0'),emp,project,start:'2026-12-01',end:'2026-12-18',role:'Personel proyek',status:'Aktif'}));
state.requests??=[{id:'MPR-001',project:'PRJ-2026-004',role:'Teknisi pengujian panel',count:2,start:'2026-12-21',end:'2026-12-24',skill:'Cubicle Testing',status:'Menunggu'}];
const skills=['Panel Assembly','Transformer Maintenance','Cubicle Testing','Electrical Troubleshooting','Electrical Safety'];
state.skills??=[['EMP-001',1,4],['EMP-001',4,3],['EMP-006',0,4],['EMP-006',3,3],['EMP-008',2,4],['EMP-008',3,4],['EMP-013',4,4]].map(([emp,i,level],j)=>({id:'SK-'+(j+1),emp,skill:skills[i],level,verified:'Review demo'}));
state.certificates??=[{id:'CERT-001',emp:'EMP-001',name:'Kompetensi pemeliharaan transformator (demo)',issuer:'Lembaga simulasi',number:'DEMO-001',issued:'2024-12-01',expiry:'2027-12-01'},{id:'CERT-002',emp:'EMP-006',name:'Keselamatan kelistrikan (demo)',issuer:'Lembaga simulasi',number:'DEMO-002',issued:'2024-12-20',expiry:'2026-12-20'},{id:'CERT-003',emp:'EMP-008',name:'Pengujian panel (demo)',issuer:'Lembaga simulasi',number:'DEMO-003',issued:'2023-12-01',expiry:'2026-12-01'}];
state.trainings??=[{id:'TRN-001',emp:'EMP-006',name:'Workshop Assembly Panel',date:'2026-11-18',provider:'Internal (demo)',hours:8}];
state.integrationLog??=[]; state.batches??={};
const project=id=>state.projects.find(p=>p.id===id)||{id,name:id,site:'—'};
const activeAssignment=(e,date=TODAY)=>state.assignments.filter(a=>a.emp===e&&a.status==='Aktif'&&a.start<=date&&a.end>=date);
const certStatus=c=>c.expiry<TODAY?'Kedaluwarsa':daysLeft(c.expiry)<=90?'Akan Berakhir':'Valid';
const periodFromDate=d=>MONTHS_FULL[Number(d.slice(5,7))-1]+' '+d.slice(0,4);
const approvedHours=(id,period)=>state.timesheets.filter(t=>t.emp===id&&t.status==='Disetujui'&&(!period||periodFromDate(t.date)===period));
function workDays(a,b){let n=0;for(let d=new Date(a+'T00:00:00Z');d<=new Date(b+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1)){if(d.getUTCDay()!==0&&d.getUTCDay()!==6&&!state.holidays.some(h=>h.date===d.toISOString().slice(0,10)&&h.status==='Aktif'))n++;if(n>366)return 0;}return n;}
const btn=(action,label,primary=false)=>`<button class="btn ${primary?'primary':'small'}" data-action="${esc(action)}">${esc(label)}</button>`;
const picker=()=>`<select class="period" id="period" aria-label="Periode payroll">${options(state.periods.map(p=>p.period),payPeriod)}</select>`;
const projCell=id=>`<b>${esc(id)}</b><br><small class="muted">${esc(project(id).name)}</small>`;
const empField=(id=essEmp)=>fld('Karyawan',`<select class="select" name="emp">${empOptions(id)}</select>`);
const projField=()=>fld('Proyek',sel('project',state.projects.filter(p=>p.id!=='INT-2026').map(p=>p.id)));
const csv='';
const rowStats=(label,value,sub)=>({label,value,sub});
const availability=e=>state.leaves.some(l=>l.emp===e.id&&l.status==='Disetujui'&&l.start<=TODAY&&l.end>=TODAY)?'Cuti':activeAssignment(e.id).length?'Ditugaskan':e.status==='Aktif'?'Tersedia':'Tidak aktif';
function buildAlloc(period,rows){const out=[];Object.entries(rows).forEach(([id,r])=>{const costs=r.gross+(r.employer||0), times=approvedHours(id,period), total=times.reduce((a,t)=>a+t.hours,0), base=Math.max(160,total), grouped={};times.forEach(t=>grouped[t.project]=(grouped[t.project]||0)+t.hours);let allocated=0;Object.entries(grouped).filter(([p])=>p!=='INT-2026').forEach(([p,h])=>{const amount=Math.round(costs*h/base);allocated+=amount;out.push({emp:id,project:p,hours:h,amount});});out.push({emp:id,project:'INT-2026',hours:Math.max(0,base-Object.entries(grouped).filter(([p])=>p!=='INT-2026').reduce((a,[,h])=>a+h,0)),amount:costs-allocated});});return out;}
// Seed historical snapshots independently of future master edits.
for(const period of ['Oktober 2026','November 2026'])if(!state.batches[period]){const rows=Object.fromEntries(state.employees.filter(e=>e.status==='Aktif').map(e=>[e.id,payrollFor(e,period)]));state.batches[period]={status:'Disetujui',journal:'POSTED (MOCK)',rows,allocation:buildAlloc(period,rows),paid:Object.fromEntries(Object.keys(rows).map(id=>[id,{ref:'MOCK-TRF-'+period,date:state.periods.find(p=>p.period===period).payDate}]))};}
persist();
function createBatch(){if(state.batches[payPeriod])return toast('Snapshot periode sudah tersedia.');if(state.adjustments.some(a=>(a.period||'Desember 2026')===payPeriod&&a.status==='Menunggu')||state.timesheets.some(t=>periodFromDate(t.date)===payPeriod&&t.status==='Menunggu')||state.overtimes.some(t=>periodFromDate(t.date)===payPeriod&&t.status==='Menunggu'))return toast('Selesaikan approval timesheet, lembur dan penyesuaian terlebih dahulu.');const rows=Object.fromEntries(state.employees.filter(e=>e.status==='Aktif').map(e=>[e.id,payrollFor(e,payPeriod)]));if(Object.values(rows).some(r=>r.net<0))return toast('Netto negatif perlu review.');state.batches[payPeriod]={status:'Direview',journal:'Belum dikirim',rows,allocation:buildAlloc(payPeriod,rows),paid:{}};state.periods.find(p=>p.period===payPeriod).status='Direview';done('Snapshot payroll dibuat. Belum dibayar.');}
const originalProcess=processPayroll;processPayroll=function(){if(state.batches[payPeriod])return go('payroll-batch-approval');originalProcess();};
const allocRows=(period=payPeriod)=>state.batches[period]?.allocation||buildAlloc(period,Object.fromEntries(state.employees.filter(e=>e.status==='Aktif').map(e=>[e.id,payrollFor(e,period)])));
function allocationView(aggregate=false){const rows=allocRows();const map={};rows.forEach(r=>{const z=map[r.project]??={hours:0,amount:0};z.hours+=r.hours;z.amount+=r.amount;});return {title:aggregate?'Biaya Tenaga Kerja Proyek':'Alokasi Biaya Tenaga Kerja',sub:'Distribusi gross salary + iuran perusahaan; bukan beban tambahan. Periode '+payPeriod,actions:picker(),extraToolbar:csv,cols:aggregate?['Proyek / Cost center','Jam basis','Biaya dialokasikan']:['Karyawan','Proyek / Cost center','Jam basis','Biaya dialokasikan'],rows:aggregate?Object.entries(map).map(([p,r])=>[projCell(p),NUM(r.hours),FMT(r.amount)]):rows.map(r=>[avatarCell(emp(r.emp)),projCell(r.project),NUM(r.hours),FMT(r.amount)]),stats:[rowStats('Total biaya',FMT(rows.reduce((a,r)=>a+r.amount,0)),'gross + employer contribution'),rowStats('Basis demo','160 jam','per karyawan, selisih ke overhead'),rowStats('Status',state.batches[payPeriod]?'Snapshot':'Pratinjau','Mock / bukan jurnal')],note:'Basis alokasi 160 jam ilustratif, bukan kebijakan TekBer. Jam tanpa timesheet proyek masuk overhead. Overtime/kapitalisasi harus mengikuti kebijakan Finance. Tidak ada posting nyata.'};}
function assignmentsView(history=false){return {title:history?'Riwayat Penugasan':'Penugasan Personel',sub:'Referensi proyek dari ERP Project Management (MOCK).',cols:['ID','Personel','Proyek','Lokasi','Mulai','Selesai','Peran','Status','Aksi'],rows:state.assignments.filter(a=>!history||a.status==='Selesai'||a.end<TODAY).map(a=>[esc(a.id),avatarCell(emp(a.emp)),projCell(a.project),esc(project(a.project).site),fmtDate(a.start),fmtDate(a.end),esc(a.role),badge(a.status),a.status==='Aktif'?btn('hcm:finish:'+a.id,'Selesaikan'):'—']),add:history?null:{kind:'assignment',label:'Tambah Penugasan'},extraToolbar:csv,note:'Konflik jadwal dan cuti approved dicek saat penugasan. Sertifikasi wajib perlu verifikasi QHSE.'};}
Object.assign(LIST_BUILDERS,{
'workforce-requests':()=>({title:'Kebutuhan Personel',sub:'Pengajuan kebutuhan teknisi dari proyek; simulasi alur Project Manager → HR.',cols:['ID','Proyek','Posisi','Jumlah','Mulai','Selesai','Kompetensi','Status','Aksi'],rows:state.requests.map(r=>[esc(r.id),projCell(r.project),esc(r.role),r.count,fmtDate(r.start),fmtDate(r.end),esc(r.skill),badge(r.status),r.status==='Menunggu'&&['admin','hrd'].includes(window.userRole)?btn('hcm:reqapprove:'+r.id,'Setujui',true)+btn('hcm:reqreject:'+r.id,'Tolak'):'—']),add:{kind:'manpower',label:'Ajukan Kebutuhan'}}),
'workforce-assignments':()=>assignmentsView(), 'workforce-history':()=>assignmentsView(true),
'workforce-availability':()=>({title:'Ketersediaan Personel',sub:'Kondisi pada tanggal skenario '+fmtDate(TODAY),cols:['Karyawan','Departemen','Status','Penugasan aktif','Sertifikasi'],rows:state.employees.map(e=>[avatarCell(e),esc(e.dept),badge(availability(e)),activeAssignment(e.id).map(a=>esc(project(a.project).name)).join(', ')||'—',state.certificates.filter(c=>c.emp===e.id).map(c=>badge(certStatus(c))).join(' ')||'Belum tercatat']),stats:['Tersedia','Ditugaskan','Cuti'].map(x=>rowStats(x,state.employees.filter(e=>availability(e)===x).length,'personel'))}),
'competency-register':()=>({title:'Kompetensi Karyawan',sub:'Register keterampilan dan level kompetensi teknis.',cols:['Karyawan','Kompetensi','Level','Verifikasi'],rows:state.skills.map(x=>[avatarCell(emp(x.emp)),esc(x.skill),badge(['','Basic','Intermediate','Advanced','Expert'][x.level],'blue'),esc(x.verified)]),add:{kind:'skill',label:'Tambah Kompetensi'},extraToolbar:csv}),
'certification-register':()=>({title:'Register Sertifikasi',sub:'Dokumen dan masa berlaku kompetensi; seluruh sertifikat demo.',cols:['Karyawan','Sertifikat','Nomor','Penerbit','Terbit','Berlaku sampai','Status'],rows:state.certificates.map(c=>[avatarCell(emp(c.emp)),esc(c.name),esc(c.number),esc(c.issuer),fmtDate(c.issued),fmtDate(c.expiry),badge(certStatus(c),certStatus(c)==='Valid'?'green':certStatus(c)==='Kedaluwarsa'?'red':'orange')]),add:{kind:'certificate',label:'Tambah Sertifikat'},extraToolbar:csv}),
'certification-expiry':()=>{const d=LIST_BUILDERS['certification-register']();return {...d,title:'Masa Berlaku Sertifikasi',sub:'Sertifikat kedaluwarsa atau akan berakhir dalam 90 hari (tanggal skenario).',rows:d.rows.filter((_,i)=>certStatus(state.certificates[i])!=='Valid'),add:null};},
 'skill-matrix':()=>({title:'Skill Matrix',sub:'1 Basic · 2 Intermediate · 3 Advanced · 4 Expert. — berarti belum tercatat.',cols:['Karyawan',...skills],rows:state.employees.filter(e=>state.skills.some(s=>s.emp===e.id)).map(e=>[avatarCell(e),...skills.map(k=>{const s=state.skills.find(s=>s.emp===e.id&&s.skill===k);return s?`<span class="skill-level level-${s.level}">${s.level}</span>`:'—';})])}),
 'training-history':()=>({title:'Riwayat Pelatihan',sub:'Riwayat pelatihan sederhana, bukan LMS.',cols:['Karyawan','Pelatihan','Tanggal','Penyelenggara','Jam'],rows:state.trainings.map(t=>[avatarCell(emp(t.emp)),esc(t.name),fmtDate(t.date),esc(t.provider),NUM(t.hours)]),add:{kind:'training',label:'Tambah Pelatihan'}}),
 'timesheet-project':()=>{const d=LIST_BUILDERS['timesheet-daily']();return {...d,title:'Timesheet Proyek',rows:d.rows.filter((_,i)=>project(state.timesheets[i].project).kind==='Proyek'),stats:undefined};},
 'timesheet-production':()=>{const d=LIST_BUILDERS['timesheet-daily']();return {...d,title:'Timesheet Produksi',rows:d.rows.filter((_,i)=>project(state.timesheets[i].project).kind==='Produksi'),stats:undefined};},
 'overtime-approval':()=>{const d=LIST_BUILDERS['overtime-requests']();return {...d,title:'Persetujuan Lembur',add:null,rows:state.overtimes.filter(o=>o.status==='Menunggu').map(o=>{const p=(state.overtimeProjects||[]).find(p=>p.id===o.project)||(state.projects.find(p=>p.id===o.project)||{});return [esc(o.no),avatarCell(o.employee_name?{id:o.emp,name:o.employee_name}:emp(o.emp)),fmtDate(o.date),esc(p.name||o.project||'—'),esc(o.reason),badge(o.status),rowActions('overtime',o.no)]})};},
 'salary-master':()=>({title:'Gaji Karyawan',sub:'Master nominal simulasi. Perubahan tidak mengubah snapshot payroll historis.',cols:['Karyawan','Gaji pokok','Tunjangan','PPh 21','Iuran karyawan','Iuran perusahaan','Aksi'],rows:state.employees.map(e=>[avatarCell(e),FMT(e.base),FMT(allowanceFor(e)),FMT(deductionFor(e).pph),FMT(deductionFor(e).bpjs),FMT(e.employer??250000),btn('hcm:salary:'+e.id,'Ubah nominal')]),note:'Seluruh nominal statutory hanya input ilustratif; Finance harus memverifikasi sebelum produksi.'}),
 'labor-allocation':()=>allocationView(), 'report-labor':()=>allocationView(true),
 'payroll-batch':()=>{const b=state.batches[payPeriod];return {title:'Approval & Integrasi Payroll',sub:'Review → Approval → Posting Accounting (MOCK) → Pembayaran manual.',actions:picker()+(b?b.status==='Direview'?btn('hcm:approvepay','Setujui Payroll',true):b.journal==='Belum dikirim'?btn('hcm:postpay','Simulasi Posting Accounting',true):btn('goto:salary-payments','Konfirmasi Pembayaran',true):btn('process-payroll','Buat Snapshot',true)),cols:['Periode','Status review','Posting Accounting','Pembayaran'],rows:[[esc(payPeriod),badge(b?.status||'Draft'),esc(b?.journal||'Belum dikirim'),b?`${Object.keys(b.paid).length}/${Object.keys(b.rows).length} dibayar`:'0']],note:'Tidak ada API asli, jurnal nyata, transfer otomatis, atau autentikasi. Setiap aksi hanya simulasi peran.'};},
 'salary-payments':()=>{const b=state.batches[payPeriod];return {title:'Catatan Pembayaran',sub:'Finance mencatat pembayaran manual per karyawan setelah posting mock.',actions:picker(),cols:['Karyawan','Netto','Tanggal','Referensi','Status','Aksi'],rows:b?Object.entries(b.rows).map(([id,r])=>[avatarCell(emp(id)),FMT(r.net),b.paid[id]?fmtDate(b.paid[id].date):'—',esc(b.paid[id]?.ref||'—'),badge(b.paid[id]?'Dibayar':'Belum dibayar'),!b.paid[id]&&b.journal==='POSTED (MOCK)'?btn('hcm:pay:'+id,'Konfirmasi'): '—']):[],note:'Tidak ada transfer bank nyata. Status pembayaran per karyawan berbeda dari status payroll.'};},
 'assignment-letters':()=>({title:'Surat Penugasan',sub:'Referensi penugasan personel; pratinjau surat demo dapat dicetak.',cols:['Referensi','Karyawan','Proyek','Periode','Aksi'],rows:state.assignments.map(a=>[esc(a.id),avatarCell(emp(a.emp)),projCell(a.project),fmtDate(a.start)+' — '+fmtDate(a.end),btn('hcm:letter:'+a.id,'Lihat Surat')])}),
 'report-manhour':()=>({title:'Laporan Man-hour',sub:'Jam kerja normal approved per proyek, terpisah dari lembur.',actions:picker(),cols:['Proyek','Personel','Jam approved'],rows:state.projects.map(p=>{const t=state.timesheets.filter(t=>t.project===p.id&&t.status==='Disetujui'&&periodFromDate(t.date)===payPeriod);return [projCell(p.id),new Set(t.map(t=>t.emp)).size,NUM(t.reduce((a,r)=>a+r.hours,0))];}),extraToolbar:csv}),
 'report-utilization':()=>({title:'Ketersediaan & Utilisasi',sub:'Jam proyek approved dibanding basis 160 jam ilustratif. Bukan penilaian kinerja.',actions:picker(),cols:['Karyawan','Status penugasan','Jam proyek / produksi','Utilisasi'],rows:state.employees.map(e=>{const h=approvedHours(e.id,payPeriod).filter(t=>t.project!=='INT-2026').reduce((a,t)=>a+t.hours,0);return [avatarCell(e),badge(availability(e)),NUM(h), (100*h/160).toFixed(1)+'%'];}),extraToolbar:csv}),
 'settings-payroll':()=>({title:'Konfigurasi Payroll',sub:'Parameter rancangan dan batasan perhitungan.',cols:['Parameter','Nilai','Keterangan'],rows:[['Dasar alokasi','160 jam / bulan','Ilustrasi, perlu persetujuan Finance'],['PPh 21 / BPJS / THR','Input nominal','Tidak ada statutory engine'],['Pembayaran','Manual','Finance / Accounting'],['Histori','Snapshot','Tidak dihitung ulang dari master'],['Jurnal','MOCK ONLY','Accounting adalah pemilik GL']]}),
 'settings-roles':()=>({title:'Hak Akses (Konsep)',sub:'Matriks target production; demo tidak menerapkan autentikasi atau RBAC.',cols:['Peran','Akses yang direncanakan'],rows:[['HR Manager / Staff','Master SDM dan workflow HR'],['Project Manager','Penugasan dan timesheet proyek sendiri; tanpa gaji pribadi'],['Finance & Tax','Payroll, jurnal, pembayaran dan pajak'],['QHSE','Kompetensi dan sertifikasi'],['Employee','Data pribadi melalui ESS'],['Applicant','Lamaran sendiri'],['Administrator','Konfigurasi teknis; akses gaji terpisah']]}),
 'integration-status':()=>({title:'Integrasi ERP',sub:'Kontrak integrasi konseptual; seluruh aktivitas tetap lokal (MOCK ONLY).',actions:btn('hcm:sync','Simulasi Sinkron Proyek',true),cols:['Sumber','Data / Event','Referensi','Status'],rows:[['Project Management','Master proyek, lokasi, aktivitas','4 referensi demo',badge('MOCK','blue')],['HCM → Project','Penugasan dan man-hour approved','API rancangan',badge('MOCK','blue')],['HCM → Accounting','Payroll batch & labor allocation','API rancangan',badge('MOCK','blue')],['Accounting → HCM','Jurnal, pembayaran, hasil pajak','API rancangan',badge('MOCK','blue')],...state.integrationLog.map(l=>[esc(l.source),esc(l.event),esc(l.ref),badge('MOCK','blue')])],note:'Tidak ada koneksi jaringan. Production: REST API berversi, UUID, idempotency, audit dan rekonsiliasi. Project memiliki master proyek; HCM master SDM; Accounting GL.'})
});
const oldForm=openForm;
openForm=function(kind,prefill={}){
 const wrap=(title,fields,handler)=>formModal(title,`<div class="formgrid">${fields}</div>`,'Simpan',handler);
 const date=(name,label,value=TODAY)=>fld(label,txt(name,value,'date','required'));
 const text=(name,label,value='')=>fld(label,txt(name,value,'text','required'));
 const number=(name,label,value=1,min=1)=>fld(label,txt(name,value,'number',`min="${min}" required`));
 if(kind==='manpower')return wrap('Ajukan Kebutuhan Personel',projField()+text('role','Posisi / Peran')+number('count','Jumlah personel')+date('start','Mulai')+date('end','Selesai','2026-12-18')+fld('skill',sel('skill',skills)),d=>{if(d.end<d.start)return toast('Rentang tanggal tidak valid.');state.requests.unshift({...d,count:Number(d.count),id:nextId('MPR-',state.requests,'id'),status:'Menunggu'});done('Kebutuhan personel diajukan.');});
 if(kind==='assignment')return wrap('Tambah Penugasan',empField()+projField()+text('role','Peran','Teknisi')+date('start','Mulai')+date('end','Selesai','2026-12-18'),d=>{if(d.end<d.start)return toast('Rentang tanggal tidak valid.');if(emp(d.emp).status!=='Aktif')return toast('Karyawan tidak aktif.');if(state.assignments.some(a=>a.emp===d.emp&&a.status==='Aktif'&&a.start<=d.end&&a.end>=d.start))return toast('Penugasan bertabrakan dengan jadwal existing.');if(state.leaves.some(l=>l.emp===d.emp&&l.status==='Disetujui'&&l.start<=d.end&&l.end>=d.start))return toast('Penugasan bertabrakan dengan cuti approved.');state.assignments.unshift({...d,id:nextId('ASG-',state.assignments,'id'),status:'Aktif'});done('Penugasan tersimpan (mock).');});
 if(kind==='skill')return wrap('Tambah Kompetensi',empField()+fld('Kompetensi',sel('skill',skills))+fld('Level',sel('level',['1','2','3','4']))+text('verified','Catatan verifikasi','Review demo'),d=>{if(state.skills.some(s=>s.emp===d.emp&&s.skill===d.skill))return toast('Kompetensi sudah tercatat.');state.skills.push({...d,level:Number(d.level),id:nextId('SK-',state.skills,'id')});done('Kompetensi tersimpan.');});
 if(kind==='certificate')return wrap('Tambah Sertifikat',empField()+text('name','Nama sertifikat')+text('number','Nomor sertifikat')+text('issuer','Penerbit')+date('issued','Tanggal terbit')+date('expiry','Berlaku sampai','2027-12-07'),d=>{if(d.expiry<d.issued)return toast('Masa berlaku tidak valid.');if(state.certificates.some(c=>c.number===d.number&&c.issuer===d.issuer))return toast('Nomor sertifikat sudah ada.');state.certificates.push({...d,id:nextId('CERT-',state.certificates,'id')});done('Sertifikasi tersimpan.');});
 if(kind==='training')return wrap('Tambah Pelatihan',empField()+text('name','Nama pelatihan')+date('date','Tanggal')+text('provider','Penyelenggara')+number('hours','Durasi (jam)',8),d=>{state.trainings.push({...d,hours:Number(d.hours),id:nextId('TRN-',state.trainings,'id')});done('Riwayat pelatihan tersimpan.');});
 return oldForm(kind,prefill);
};
const oldAct=act;
act=function(action){if(!action?.startsWith('hcm:'))return oldAct(action);const [,cmd,id]=action.split(':');const b=state.batches[payPeriod];
 if(cmd==='reqapprove'||cmd==='reqreject'){const r=state.requests.find(r=>r.id===id);if(!r||r.status!=='Menunggu')return; r.status=cmd==='reqapprove'?'Disetujui':'Ditolak';return done('Kebutuhan personel '+r.status+'.');}
 if(cmd==='finish'){const a=state.assignments.find(a=>a.id===id);if(!a||a.status!=='Aktif')return;return formModal('Selesaikan Penugasan',`<p class="notice">${esc(emp(a.emp).name)} — ${esc(project(a.project).name)}</p>${fld('Tanggal penyelesaian',txt('date',a.end,'date','required'))}`,'Konfirmasi',d=>{if(d.date<a.start||d.date>a.end)return toast('Tanggal harus dalam rentang penugasan.');a.end=d.date;a.status='Selesai';done('Penugasan selesai.');});}
 if(cmd==='salary'){const e=emp(id);return formModal('Ubah Nominal Gaji Demo',`<div class="formgrid">${[['base','Gaji pokok',e.base],['allowance','Tunjangan',allowanceFor(e)],['demoPph','PPh 21 (input demo)',deductionFor(e).pph],['demoBpjs','Iuran karyawan (input demo)',deductionFor(e).bpjs],['employer','Iuran perusahaan (input demo)',e.employer??250000]].map(([k,l,v])=>fld(l,txt(k,v,'number','min="0" step="1" required'))).join('')}</div><p class="footnote">Perubahan hanya memengaruhi payroll yang belum memiliki snapshot. Tanggal efektif formal diperlukan pada production.</p>`,'Simpan',d=>{Object.entries(d).forEach(([k,v])=>e[k]=Number(v));done('Master gaji demo diperbarui.');});}
 if(cmd==='approvepay'&&b?.status==='Direview')return formModal('Approval Payroll',`<p>Periode ${esc(payPeriod)} · ${FMT(payrollTotals(payPeriod).net)} netto.</p>${fld('Konfirmasi review', '<input type="checkbox" required>')}`,'Setujui',()=>{b.status='Disetujui';state.periods.find(p=>p.period===payPeriod).status='Disetujui';done('Payroll disetujui; belum diposting atau dibayar.');});
 if(cmd==='postpay'&&b?.status==='Disetujui'&&b.journal==='Belum dikirim'){b.journal='POSTED (MOCK)';state.integrationLog.push({source:'HCM → Accounting',event:'Payroll approved / allocation',ref:'MOCK-PAY-'+payPeriod});return done('Posting Accounting disimulasikan. Tidak ada jurnal nyata.');}
 if(cmd==='pay'&&b?.journal==='POSTED (MOCK)'&&b.rows[id]&&!b.paid[id])return formModal('Konfirmasi Pembayaran Manual',`<div class="formgrid">${info('Karyawan',esc(emp(id).name))}${info('Netto',FMT(b.rows[id].net))}${fld('Tanggal pembayaran',txt('date',TODAY,'date','required'))}${fld('Referensi transaksi',txt('ref','','text','required'))}</div><p class="notice warning">Simulasi pencatatan saja, tidak mengirim uang.</p>`,'Konfirmasi',d=>{if(!d.ref.trim())return toast('Referensi wajib.');b.paid[id]={date:d.date,ref:d.ref.trim()};state.periods.find(p=>p.period===payPeriod).status=Object.keys(b.paid).length===Object.keys(b.rows).length?'Dibayar':'Dibayar sebagian';done('Pembayaran karyawan tercatat (mock).');});
 if(cmd==='sync'){state.integrationLog.push({source:'Project → HCM',event:'Sinkron referensi proyek',ref:'MOCK-SYNC-'+String(state.integrationLog.length+1)});return done('Sinkronisasi lokal berhasil. Tidak ada API eksternal.');}
 if(cmd==='letter'){
  const a=state.assignments.find(x=>x.id===id);
  if(!a)return;
  const e=emp(a.emp), p=project(a.project);
  if(!e||!p)return toast('Data karyawan atau proyek tidak ditemukan.');
  const dmy=iso=>String(iso||'').slice(8,10)+'-'+String(iso||'').slice(5,7)+'-'+String(iso||'').slice(0,4);
  const workDaysBetween=(s0,e0)=>{let n=0;const d=new Date(s0+'T00:00:00Z'),z=new Date(e0+'T00:00:00Z');if(isNaN(d)||isNaN(z))return 0;for(;d<=z;d.setUTCDate(d.getUTCDate()+1)){const w=d.getUTCDay();if(w!==0&&w!==6)n++;}return n;};
  const ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
  const spkNo=String(parseInt(String(a.id).replace(/\D/g,''),10)||0).padStart(3,'0')+'/TB.SPK/'+ROMAN[Number(String(TODAY).slice(5,7))-1]+'/'+String(TODAY).slice(0,4);
  const hari=Math.max(1,workDaysBetween(a.start,a.end));
  const letter=`<article class="assignment-letter-print">
    <div class="spk-letter">
      <div class="spk-topbar"></div>
      <header class="spk-head">
        <img src="assets/logo-tekber.png" alt="Logo TekBer">
        <div>
          <h1>CV. TEKNOLOGI BERJAYA</h1>
          <p>Office: Griya Pesona Asri Blok J No. 34 RT 005/RW 010 Kel. Medokan Ayu, Kec. Rungkut, Surabaya<br>
          Telp : 081331274649<br>
          Email : teknologiberjaya@gmail.com / cvtekber@gmail.com<br>
          NPWP : 0814 6130 8961 5000</p>
        </div>
      </header>
      <div class="spk-body">
        <h2>SURAT PERINTAH KERJA</h2>
        <p class="spk-no">No. ${esc(spkNo)}</p>

        <p>Yang bertanda tangan di bawah ini:</p>
        <table class="spk-table">
          <tr><td>Nama</td><td>:</td><td><strong>Selina Laili Salsabela</strong></td></tr>
          <tr><td>Jabatan</td><td>:</td><td>Admin Teknik</td></tr>
        </table>

        <p>Dengan ini memberikan perintah kepada:</p>
        <table class="spk-table">
          <tr><td>Nama</td><td>:</td><td><strong>${esc(e.name)}</strong></td></tr>
          <tr><td>Jabatan</td><td>:</td><td>${esc(e.position||'—')}</td></tr>
        </table>

        <p>Untuk melaksanakan pekerjaan ${esc(a.role)} pada proyek ${esc(p.name)}${p.client?' untuk '+esc(p.client):''} dengan ketentuan sebagai berikut:</p>
        <table class="spk-table">
          <tr><td>Waktu pelaksanaan</td><td>:</td><td><strong>${hari} hari kerja</strong></td></tr>
          <tr><td>Tanggal pelaksanaan</td><td>:</td><td>${dmy(a.start)} s.d. ${dmy(a.end)}</td></tr>
          <tr><td>Tempat pelaksanaan</td><td>:</td><td>${esc(p.site)}</td></tr>
        </table>

        <p>Instruksi / Rincian pekerjaan:<br>${esc(a.role)} — ${esc(p.name)}</p>
        <p>Demikian surat perintah kerja ini dibuat untuk dilaksanakan dengan penuh tanggung jawab.</p>

        <div class="spk-sign">
          <div>
            <p>Penerima Perintah,<br><b>${esc(e.position||'Karyawan')}</b></p>
            <div class="spk-sign-space"></div>
            <strong>${esc(e.name)}</strong>
          </div>
          <div>
            <p>Surabaya, ${dmy(TODAY)}<br>Pemberi Perintah,</p>
            <div class="spk-sign-space"></div>
            <strong>Selina Laili Salsabela</strong>
          </div>
        </div>
      </div>
      <div class="spk-bottombar"></div>
    </div>
  </article>`;
  return modal('Pratinjau Surat Penugasan',letter,btn('hcm:printletter:'+id,'Cetak Surat'));
}
if(cmd==='printletter'){
  const cleanup=()=>document.body.classList.remove('print-assignment-letter');
  document.body.classList.add('print-assignment-letter');
  window.addEventListener('afterprint',cleanup,{once:true});
  window.print();
  return;
}
 if(cmd==='attendance'){const e=emp(essEmp);return formModal('Simulasi Check-in / Check-out',`<div class="formgrid">${info('Karyawan',esc(e.name))}${fld('Lokasi demo',sel('location',[e.location,...activeAssignment(e.id).map(a=>project(a.project).site)].filter((x,i,a)=>a.indexOf(x)===i)))}${fld('Aksi',sel('mode',['Check-in','Check-out']))}${fld('Jam skenario',txt('time','08:00','time','required'))}</div><p class="notice warning">GPS dan waktu server tidak tersedia pada demo offline.</p>`,'Simpan',d=>{let a=state.attendanceToday.find(a=>a.emp===e.id);if(!a){a={emp:e.id,shift:'Shift Pagi',in:'-',out:'-',status:'Hadir',location:d.location};state.attendanceToday.push(a);}if(d.mode==='Check-out'&&(a.in==='-'||d.time<a.in))return toast('Check-out memerlukan jam masuk yang valid.');a[d.mode==='Check-in'?'in':'out']=d.time;a.location=d.location;a.status='Hadir';done('Absensi simulasi tersimpan.');});}
};
const oldRender=render;
render=function(){if(current==='workforce-calendar'){const days=Array.from({length:14},(_,i)=>`2026-12-${String(i+7).padStart(2,'0')}`);$('#page').innerHTML=header('Kalender Penugasan','Jadwal 7–20 Desember 2026 · skenario demo',btn('goto:workforce-assignments','Kelola Penugasan',true))+panel('Jadwal Personel','P = proyek / produksi; C = cuti.',table(['Karyawan',...days.map(d=>d.slice(-2))],state.employees.map(e=>[avatarCell(e),...days.map(d=>{const a=activeAssignment(e.id,d)[0];const l=state.leaves.some(l=>l.emp===e.id&&l.status==='Disetujui'&&l.start<=d&&l.end>=d);return l?badge('C','orange'):a?`<span title="${esc(project(a.project).name)}">${badge('P','blue')}</span>`:'—';})])));wire();return;}oldRender();};
const oldDash=dashboard;
dashboard=function(){return oldDash()+`<div class="grid2">${panel('Project Workforce Overview','Ketersediaan personel pada tanggal skenario.',`<div class="statline">${['Ditugaskan','Tersedia','Cuti'].map(x=>`<div class="mini">${x}<b>${state.employees.filter(e=>availability(e)===x).length}</b></div>`).join('')}</div>`+btn('goto:workforce-assignments','Lihat penugasan',true))}${panel('Kompetensi & Sertifikasi','Monitoring kesiapan personel teknis.',`<div class="statline"><div class="mini">Sertifikat tercatat<b>${state.certificates.length}</b></div><div class="mini">Perlu perhatian<b>${state.certificates.filter(c=>certStatus(c)!=='Valid').length}</b></div></div>`+btn('goto:certification-expiry','Lihat sertifikasi'))}</div>`;};
const oldEss=essPortal;
essPortal=function(){const e=emp(essEmp);return oldEss()+panel('Penugasan Saya','Referensi ERP Project (mock).',activeAssignment(e.id).map(a=>`<div class="listrow"><div><strong>${esc(project(a.project).name)}</strong><small>${fmtDate(a.start)} — ${fmtDate(a.end)} · ${esc(project(a.project).site)}</small></div>${badge(a.status)}</div>`).join('')||'<p class="muted">Tidak ada penugasan aktif.</p>',btn('hcm:attendance','Check-in / Check-out (Demo)',true))+panel('Sertifikasi Saya','Data kompetensi simulasi.',state.certificates.filter(c=>c.emp===e.id).map(c=>`<div class="listrow"><div><strong>${esc(c.name)}</strong><small>${fmtDate(c.expiry)}</small></div>${badge(certStatus(c))}</div>`).join('')||'<p class="muted">Belum ada sertifikasi.</p>');};
// Add period control to all payroll tables that depend on it.
LIST_BUILDERS['payroll-batch-approval']=()=>{
  const batches=Object.entries(state.batches||{})
    .filter(([period,b])=>b&&b.pk)
    .map(([period,b])=>({period,b}));

  return {
    title:'Approval Payroll Batch',
    panelTitle:'Approval Payroll Batch',
    panelSub:'Persetujuan berurutan HRD → Finance → Manajemen. Status dan progres ditampilkan dari server.',
    actions:btn('export:csv','Export CSV')+btn('print','Cetak'),
    extraToolbar:picker(),
    cols:['Periode','Status Batch','Tahap Menunggu','Progres Persetujuan','Aksi'],
    rows:batches.map(({period,b})=>{
      const progress=(b.approvalProgress||[])
        .map(s=>esc(s.label)+': '+badge(s.status))
        .join(' · ')||'Belum ada data tahapan';

      const action=b.canDecide&&b.status==='Direview'
        ?btn('hcm:approvepay:'+b.pk,'Setujui',true)
        :'—';

      return [
        esc(period),
        badge(b.status),
        esc(b.pendingApproval||'—'),
        progress,
        action
      ];
    })
  };
};
for(const key of ['salary-periods','salary-calc','salary-adjustments','salary-approval','report-payroll']){const original=LIST_BUILDERS[key];LIST_BUILDERS[key]=()=>{const d=original();return {...d,actions:picker()+(d.actions||'')+(key==='salary-approval'?btn('goto:payroll-batch-approval','Approval Payroll Batch',true):''),note:key==='salary-periods'?'Snapshot, approval, posting mock dan pembayaran dicatat terpisah.':d.note};};}
// Show model status explicitly for recruitment privacy; demo has no actual verification.

window.hcmSalaryMasterRows = () => state.employees.map(employee => {
  const { pph, bpjs } = deductionFor(employee);
  return { id: employee.id, name: employee.name, base: employee.base ?? 0,
    allowance: allowanceFor(employee), demoPph: pph, demoBpjs: bpjs,
    employer: employee.employer ?? 250000 };
});
window.hcmSaveSalaryMaster = (id, values) => {
  const employee = state.employees.find(row => row.id === id);
  if (!employee) throw new Error('Karyawan tidak ditemukan.');
  Object.assign(employee, values);
  done('Master gaji demo diperbarui.');
};

window.hcmLaborAllocation = selected => {
  const periods = state.periods.map(item => item.period);
  const period = periods.includes(selected) ? selected
    : periods.includes(payPeriod) ? payPeriod : periods[0] || '';
  const saved = state.batches[period]?.allocation;
  const rows = period ? allocRows(period).map(row => ({
    ...row,
    employeeName: emp(row.emp).name,
    projectName: project(row.project).name,
  })) : [];
  return { periods, period, rows, fromSnapshot: Boolean(saved) };
};

window.hcmPayrollBatch = () => {
  const periods = state.periods.map(item => item.period);
  const period = periods.includes(payPeriod) ? payPeriod : periods[0] || '';
  const batch = state.batches[period];
  return {
    periods, period, exists: Boolean(batch),
    status: batch?.status || 'Draft',
    journal: batch?.journal || 'Belum dikirim',
    canApprove: batch?.status === 'Direview' && (!window.__payrollLive || batch.canDecide === true),
    pendingApproval: batch?.pendingApproval,
    employees: Object.entries(batch?.rows || {}).map(([id, row]) => ({
      id, name: emp(id).name, net: row.net, paid: Boolean(batch.paid?.[id]),
    })),
  };
};
window.hcmPayrollBatchSelect = period => {
  window.hcmSelectSalaryCalcPeriod(period);
  render();
};
window.hcmPayrollBatchAction = (period, action) => {
  window.hcmSelectSalaryCalcPeriod(period);
  return act(action);
};

window.hcmPayrollApprovalRows = () => Object.entries(state.batches || {})
  .filter(([, batch]) => batch?.pk)
  .map(([period, batch]) => ({
    id: batch.pk, period, status: batch.status,
    pendingApproval: batch.pendingApproval,
    progress: batch.approvalProgress || [],
    canDecide: batch.canDecide === true && batch.status === 'Direview',
  }));
