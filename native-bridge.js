(function(){
 // The native Android host handles file saving via document picker, never silent writes.
 if(window.__simpelAndroid)return;
 window.__simpelAndroid=true;
 const origin='https://appassets.androidplatform.net';
 if(location.origin!==origin)return;
 document.documentElement.classList.add('native-android');
 const doSave=async(anchor)=>{
  try{
   const response=await fetch(anchor.href);
   const blob=await response.blob();
   if(blob.size>25*1024*1024){alert('File terlalu besar (maksimal 25 MB).');return;}
   const reader=new FileReader();
   reader.onerror=()=>alert('File tidak dapat dibaca.');
   reader.onload=()=>{
    const base64=String(reader.result).split(',')[1]||'';
    if(prompt('SIMPEL_SAVE_START',JSON.stringify({name:anchor.download||'Dokumen_SIMPEL',mime:blob.type||'application/octet-stream',size:blob.size}))!=='ok')return;
    for(let i=0;i<base64.length;i+=65536){if(prompt('SIMPEL_SAVE_CHUNK',base64.slice(i,i+65536))!=='ok'){prompt('SIMPEL_SAVE_CANCEL','');alert('Gagal menyiapkan file.');return}}
    prompt('SIMPEL_SAVE_END','');
   };
   reader.readAsDataURL(blob);
  }catch(e){alert('Tidak dapat menyimpan file: '+e.message)}
 };
 const click=HTMLAnchorElement.prototype.click;
 HTMLAnchorElement.prototype.click=function(){if(this.href.startsWith('blob:')&&this.hasAttribute('download')){doSave(this);return;}return click.apply(this,arguments)};
 document.addEventListener('click',function(e){let a=e.target.closest?.('a[download]');if(a&&a.href.startsWith('blob:')){e.preventDefault();e.stopImmediatePropagation();doSave(a)}},true);
 window.print=function(){prompt('SIMPEL_PRINT','')};
})();
