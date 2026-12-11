const SIZE = 240;
const CENTER = SIZE / 2;
const RADIUS = 90;

function makeStamp() {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = SIZE;
  const context = sprite.getContext('2d');
  context.font = '950 105px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('4', CENTER, CENTER + 4);
  const pixels = context.getImageData(0,0,SIZE,SIZE).data;
  return (u,v) => {
    const x = Math.floor(CENTER + u * 145);
    const y = Math.floor(CENTER + v * 145);
    if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return 0;
    return pixels[(y * SIZE + x) * 4 + 3] / 255;
  };
}

export function mountSphere(host,{material,light}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  canvas.setAttribute('aria-hidden','true');
  host.append(canvas);

  const shell = context.createRadialGradient(...light,4,117,120,105);
  [0,.34,.72,1].forEach((stop,index)=>shell.addColorStop(stop,material[index]));
  context.beginPath();
  context.arc(CENTER,CENTER,RADIUS,0,Math.PI*2);
  context.fillStyle=shell;
  context.fill();
  const tintSample=document.createElement('canvas').getContext('2d');
  tintSample.fillStyle=getComputedStyle(host).getPropertyValue('--sphere-glow').trim() || '#c0ff01';
  tintSample.fillRect(0,0,1,1);
  const tint=tintSample.getImageData(0,0,1,1).data;

  const base=context.getImageData(0,0,SIZE,SIZE);
  const image=context.createImageData(SIZE,SIZE);
  const stamp=makeStamp();
  const surface=[];
  for(let y=0;y<SIZE;y++) {
    for(let x=0;x<SIZE;x++) {
      const px=(x+.5-CENTER)/RADIUS;
      const py=(y+.5-CENTER)/RADIUS;
      const depth=1-px*px-py*py;
      if(depth<=0) continue;
      const z=Math.sqrt(depth);
      const diffusion=Math.exp(-((px-.28)**2+(py-.34)**2)*4.7);
      const scatter=Math.exp(-((px+.39)**2+(py-.21)**2)*2.5);
      const highlight=Math.exp(-((px+.31)**2*17+(py+.46)**2*40));
      const rim=(1-z)**3;
      const grain=(((x*193+y*97)^(x*y*13))&31)/31-.5;
      const offset=(y*SIZE+x)*4;
      for(let channel=0;channel<3;channel++){
        const color=base.data[offset+channel];
        const filtered=tint[channel]*.72+68;
        const mix=(diffusion*.68+scatter*.13)*(.25+.75*z);
        base.data[offset+channel]=color+(filtered-color)*mix+highlight*40+rim*47+grain*6;
      }
      surface.push([px,py,z,offset]);
    }
  }
  host.dataset.renderer='projected';

  return (yaw,pitch) => {
    const cy=Math.cos(yaw), sy=Math.sin(yaw);
    const cp=Math.cos(pitch), sp=Math.sin(pitch);
    image.data.set(base.data);
    for(const [x,y,z,offset] of surface) {
      const upright=y*cp-z*sp;
      const depth=y*sp+z*cp;
      const localX=x*cy-depth*sy;
      const localZ=x*sy+depth*cy;
      if(localZ<=0) continue;
      const u=Math.atan2(localX,localZ);
      const v=Math.asin(Math.max(-1,Math.min(1,upright)));
      const center=stamp(u,v);
      const upper=stamp(u-.015,v-.018);
      const lower=stamp(u+.015,v+.018);
      const relief=((lower-upper)*45-center*31)*Math.min(1,localZ*4);
      for(let channel=0;channel<3;channel++) image.data[offset+channel]+=relief;
    }
    context.putImageData(image,0,0);
  };
}
