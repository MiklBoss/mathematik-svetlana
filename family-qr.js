/* QR camera stays inside this app's storage context, including iPhone Home Screen apps.
 * Decoder: locally bundled jsQR 1.4.0, Apache-2.0. No video or images leave the device. */
(() => {
  'use strict';
  let loading,active=false;
  const decoder=()=>window.jsQR?Promise.resolve():loading||(loading=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='./vendor/jsQR-1.4.0.js';
    script.onload=()=>resolve();script.onerror=()=>{loading=null;script.remove();reject(Error('QR-Kamera noch nicht verfügbar. Bitte mit Internet erneut öffnen.'));};document.head.append(script);
  }));
  function codeFromLink(text){
    let url;try{url=new URL(text);}catch{throw Error('Bitte den Familiengeräte-QR aus dem Family Hub scannen.');}
    const code=new URLSearchParams(url.hash.slice(1)).get('fc_code');
    if(url.origin!=='https://miklboss.github.io'||url.pathname!=='/mathematik-svetlana/'||!code||! /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(code))
      throw Error('Das ist kein Geräte-QR für Svetlanas Mathematik. Bitte „Familiengeräte → Svetlana“ öffnen.');
    return code;
  }
  async function scan(connect){
    if(active)return;active=true;
    const dlg=document.createElement('dialog'),title=document.createElement('h2'),video=document.createElement('video'),message=document.createElement('p'),close=document.createElement('button'),canvas=document.createElement('canvas');
    let stream,closed=false,frame=0,last='',lastAt=0;
    title.textContent='Familien-QR scannen';message.textContent='Den QR-Code im Family Hub anzeigen und die Kamera darauf richten. Danach verbindet sich diese App automatisch.';
    message.setAttribute('role','status');video.autoplay=true;video.muted=true;video.playsInline=true;video.setAttribute('playsinline','');video.style.cssText='display:block;width:100%;max-width:480px';
    close.textContent='Schließen';close.type='button';close.onclick=()=>dlg.close();dlg.style.cssText='max-width:min(94vw,520px);border:1px solid #d5dce1;border-radius:12px;padding:18px';dlg.append(title,video,message,close);document.body.append(dlg);dlg.showModal();
    const stop=()=>{if(closed)return;closed=true;cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop());video.srcObject=null;active=false;dlg.remove();};
    dlg.addEventListener('close',stop,{once:true});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&!closed)dlg.close();},{signal:(()=>{const abort=new AbortController();dlg.addEventListener('close',()=>abort.abort(),{once:true});return abort.signal;})()});
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw Error('Die Kamera ist hier nicht verfügbar. Bitte diese App über HTTPS öffnen.');
      // Start on the user click, before loading the decoder, to retain camera user activation.
      const camera=navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
      const decoding=decoder();decoding.catch(()=>{});
      stream=await camera;if(closed){stream.getTracks().forEach(t=>t.stop());return;}
      await decoding;if(closed)return;video.srcObject=stream;await video.play();
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      async function tick(now){
        if(closed)return;
        try{
          if(video.readyState>=2&&video.videoWidth&&now-lastAt>=180){
            lastAt=now;canvas.width=Math.min(720,video.videoWidth);canvas.height=Math.round(video.videoHeight*canvas.width/video.videoWidth);
            ctx.drawImage(video,0,0,canvas.width,canvas.height);const image=ctx.getImageData(0,0,canvas.width,canvas.height),found=window.jsQR(image.data,image.width,image.height);
            if(found&&found.data!==last){
              last=found.data;const code=codeFromLink(found.data);message.textContent='Verbindung wird hergestellt …';
              await connect(code);if(!closed)dlg.close();return;
            }
          }
        }catch(error){message.textContent=error.status===401?'QR-Code abgelaufen. Bitte einen neuen QR-Code im Family Hub anzeigen.':error.message;}
        if(!closed)frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    }catch(error){stream?.getTracks().forEach(t=>t.stop());if(!closed)message.textContent=error.name==='NotAllowedError'?'Bitte den Kamerazugriff für diese App erlauben. Deine gespeicherten Ergebnisse bleiben erhalten.':error.message;}
  }
  window.FamilyQR={scan};
})();
