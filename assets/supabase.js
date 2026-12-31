const U='https://aaogzvfxcvnbihcdojxs.supabase.co',K='sb_publishable_yulFneji6oX-ngSLcYUC9g_mN_6vhiJ',S='simpel-sb';
export const auth={currentUser:null};
let ses=null,cb=()=>{};
const site=()=>location.origin+location.pathname;
async function call(path,{method='GET',body,headers={},token=true,raw}={}){
 if(token)await fresh();
 const h={apikey:K,...headers};if(token&&ses)h.Authorization='Bearer '+ses.access_token;
 if(body&&!raw){h['Content-Type']='application/json';body=JSON.stringify(body)}
 const r=await fetch(U+path,{method,headers:h,body});
 if(!r.ok){const e=await r.json().catch(()=>({}));const c=e.error_code||e.code;
  throw Error(c==='invalid_credentials'?'Email atau sandi tidak sesuai.':c==='email_not_confirmed'?'Email belum diverifikasi. Cek email atau hubungi Kepala SPPG.':c==='user_already_exists'?'Email sudah terdaftar. Silakan masuk.':e.msg||e.message||e.error_description||'Gagal ('+r.status+')')}
 return r}
const json=async(p,o)=>{const t=await(await call(p,o)).text();return t?JSON.parse(t):null};
function keep(s){ses=s&&{access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at||Date.now()/1000+Number(s.expires_in),user:s.user};
 ses?localStorage.setItem(S,JSON.stringify(ses)):localStorage.removeItem(S);
 auth.currentUser=ses&&{uid:ses.user.id,email:ses.user.email,emailVerified:true}}
async function fresh(){if(!ses||ses.expires_at-60>Date.now()/1000)return;
 try{keep(await json('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:ses.refresh_token},token:false}))}catch(e){keep(null);cb();throw Error('Sesi berakhir. Silakan masuk lagi.')}}
async function start(){
 const h=new URLSearchParams(location.hash.slice(1));
 try{if(h.get('access_token')){const t=h.get('access_token');history.replaceState(null,'',site());
   const user=await json('/auth/v1/user',{headers:{Authorization:'Bearer '+t},token:false});
   keep({access_token:t,refresh_token:h.get('refresh_token'),expires_in:h.get('expires_in'),user});
   if(h.get('type')==='recovery'){const p=prompt('Masukkan kata sandi baru (minimal 8 karakter)');if(p&&p.length>=8){await json('/auth/v1/user',{method:'PUT',body:{password:p}});alert('Sandi diganti.')}else alert('Sandi tidak diganti.')}}
  else{const s=JSON.parse(localStorage.getItem(S));if(s){keep(s);await fresh()}}}catch(e){keep(null)}
 cb()}
export function onAuth(f){cb=f;start();return()=>{cb=()=>{}}}
export async function signIn(email,password){keep(await json('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password},token:false}))}
export async function signUp(email,password){await json('/auth/v1/signup?redirect_to='+encodeURIComponent(site()),{method:'POST',body:{email,password},token:false})}
export async function reset(email){await json('/auth/v1/recover?redirect_to='+encodeURIComponent(site()),{method:'POST',body:{email},token:false})}
export async function signOut(){try{await call('/auth/v1/logout',{method:'POST'})}catch(e){}keep(null);cb()}
async function all(q){let out=[];for(let i=0;;i+=1000){const r=await json(q+'&limit=1000&offset='+i);out=out.concat(r);if(r.length<1000)return out}}
const user=()=>{if(!auth.currentUser)throw Error('Silakan masuk.');return auth.currentUser};
export async function load(){const u=user(),email=u.email.toLowerCase();
 const me=await json('/rest/v1/members?select=role&email=eq.'+encodeURIComponent(email));
 if(!me.length)throw Error('Akun menunggu persetujuan Kepala SPPG. Hubungi petugas untuk mengaktifkan akses.');
 const role=me[0].role,rows=await all('/rest/v1/records?select=kind,record_id,data&order=id');
 return{user:{userId:u.uid,email,displayName:email,role},records:rows.map(r=>({kind:r.kind,id:r.record_id,data:r.data})),members:role==='Kepala SPPG'?await all('/rest/v1/members?select=email,role&order=email'):[]}}
const merge={Prefer:'resolution=merge-duplicates,return=minimal'};
const rec=(k,i)=>'/rest/v1/records?id=eq.'+encodeURIComponent(k+'__'+i);
const get=async(k,i)=>(await json(rec(k,i)+'&select=data'))[0]?.data;
const put=(kind,record_id,data)=>call('/rest/v1/records',{method:'POST',headers:merge,body:{id:kind+'__'+record_id,kind,record_id,data,updated_at:new Date().toISOString(),updated_by:user().uid}});
export async function save(kind,id,data,del=false){const u=user();
 if(!id||id.includes('/')||id.length>200)throw Error('ID tidak valid.');
 if(kind==='members'){const e=id.trim().toLowerCase();if(e===u.email.toLowerCase())throw Error('Akun sendiri tidak dapat diubah.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))throw Error('Email tidak valid.');
  await call('/rest/v1/members'+(del?'?email=eq.'+encodeURIComponent(e):''),del?{method:'DELETE'}:{method:'POST',headers:merge,body:{email:e,role:data.role}});return}
 if(!del){const n=(v,int)=>v!==''&&v!=null&&Number.isFinite(+v)&&+v>=0&&(!int||Number.isInteger(+v));
  if(kind==='master'&&(!data.name?.trim()||!['Sekolah','Posyandu'].includes(data.type)||!['a','b','c'].every(m=>data[m]===''||data[m]==null||n(data[m],1))))throw Error('Periksa nama, jenis dan jumlah KPM.');
  if(kind==='distribution'&&!n(data.actual,1))throw Error('Realisasi harus angka bulat minimal nol.');
  if(kind==='cash'&&(!n(data.amount,1)||+data.amount<=0||!data.description?.trim()))throw Error('Periksa nominal dan uraian.');
  if(kind==='menu'&&!['energy','proteinG','fat','carbsG'].every(m=>data[m]===''||data[m]==null||n(data[m])))throw Error('Nilai gizi tidak valid.')}
 const old=await get(kind,id);
 if(del)await call(rec(kind,id),{method:'DELETE'});else await put(kind,id,data);
 const days=new Set;
 if(['distribution','menu','report','holiday'].includes(kind))days.add(kind==='distribution'?id.slice(0,10):id);
 if(['stock','cash','documents'].includes(kind)){if(old?.date)days.add(old.date);if(!del&&data?.date)days.add(data.date)}
 for(const d of days){const v=await get('verify',d);if(v?.status==='Disetujui')await put('verify',d,{...v,status:'Menunggu verifikasi',note:'Data operasional berubah; perlu diperiksa kembali.'})}}
export async function upload(f){user();
 if(f.size>20*1024*1024||!f.size||!/\.(pdf|docx?|xlsx?|jpe?g|png|webp)$/i.test(f.name))throw Error('Pilih dokumen atau gambar maksimal 20 MB.');
 const key=crypto.randomUUID()+'__'+f.name.replace(/[^\w.-]+/g,'_').slice(-80);
 await call('/storage/v1/object/documents/'+key,{method:'POST',body:f,raw:true,headers:{'Content-Type':f.type||'application/octet-stream'}});
 return{key,name:f.name}}
export async function download(key){user();if(!key||key.includes('/'))throw Error('File tidak tersedia.');
 const b=await(await call('/storage/v1/object/authenticated/documents/'+encodeURIComponent(key))).blob(),a=document.createElement('a');
 a.href=URL.createObjectURL(b);a.download=key.split('__').pop();a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
