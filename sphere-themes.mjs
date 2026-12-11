export const activeTheme = 'base';

// model: local self-contained GLB path, for example assets/spheres/winter.glb.
// environment: optional local HDR path. GLB materials are embedded in the model.
// material and light configure the built-in procedural sphere.
export const themes = {
  base: {
    model:null, fallback:'assets/favicon-sphere-192.png?v=2',
    material:['#ffffed','#eef9bd','#a9ce56','#556d26'], light:[87,77],
    palette:{'--sphere-banner':'#c0ff01','--sphere-ink':'#191b16','--sphere-glow':'#ceff40'},
  },
  halloween: {
    model:null, fallback:'assets/favicon-sphere-192.png?v=2',
    material:['#ffe6ad','#ec8b30','#a83d13','#301320'], light:[78,67],
    palette:{'--sphere-banner':'#2e1729','--sphere-ink':'#ffd095','--sphere-glow':'#ff8728'},
  },
  newYear: {
    model:null, fallback:'assets/favicon-sphere-192.png?v=2',
    material:['#fff','#d9faff','#78a9cc','#244463'], light:[96,63],
    palette:{'--sphere-banner':'#122e3c','--sphere-ink':'#c9ffea','--sphere-glow':'#9becff'},
  },
};
