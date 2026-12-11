export async function mountSphere(host, theme) {
  await import('./vendor/model-viewer.mjs');
  await customElements.whenDefined('model-viewer');
  const viewer=document.createElement('model-viewer');
  viewer.setAttribute('aria-hidden','true');
  viewer.setAttribute('interaction-prompt','none');
  viewer.setAttribute('loading','eager');
  viewer.setAttribute('interpolation-decay','0');
  if (theme.environment) viewer.setAttribute('environment-image',theme.environment);
  viewer.style.visibility='hidden';
  const loaded=new Promise((resolve,reject)=>{
    viewer.addEventListener('load',resolve,{once:true});
    viewer.addEventListener('error',reject,{once:true});
  });
  const timeout=AbortSignal.timeout(12000);
  const timedOut=new Promise((_,reject)=>timeout.addEventListener('abort',()=>reject(timeout.reason),{once:true}));
  viewer.src=theme.model;
  host.append(viewer);
  try { await Promise.race([loaded,timedOut]); }
  catch(error) { viewer.remove(); throw error; }
  viewer.style.visibility='';
  host.dataset.renderer='model';
  return (yaw,pitch)=>{
    viewer.cameraOrbit=`${-yaw}rad ${Math.PI/2-pitch}rad auto`;
    viewer.jumpCameraToGoal();
  };
}
