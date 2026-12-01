import * as THREE from 'three';

// Restaurante arequipeño de 6 × 4 × 3 m creado con geometrías (no necesita Blender).
// Medidas en metros. Paredes: fondo (z = -2) e izquierda (x = -3). El frente queda abierto para ver el interior.
export function createRestaurant() {
  const group = new THREE.Group();
  const materials = {};
  const mat = (color, roughness = 0.8) => materials[color + roughness] ||= new THREE.MeshStandardMaterial({ color, roughness });
  const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); group.add(mesh); return mesh; };
  const box = (w, h, d, x, y, z, color, roughness) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, roughness)), x, y, z);
  const cyl = (top, bottom, h, x, y, z, color, seg = 24) => add(new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, seg), mat(color)), x, y, z);
  const sphere = (r, x, y, z, color, sx = 1, sy = 1, sz = 1) => {
    const mesh = add(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(color)), x, y, z);
    mesh.scale.set(sx, sy, sz); return mesh;
  };

  function canvasPlane(w, h, px, py, draw, x, y, z, rotY = 0) {
    const canvas = document.createElement('canvas'); canvas.width = px; canvas.height = py;
    draw(canvas.getContext('2d'), px, py);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture })), x, y, z);
    mesh.rotation.y = rotY; return mesh;
  }

  // ── Piso, paredes y zócalo ──
  box(6.4, .12, 4.4, 0, -.06, 0, '#b9c6d3');
  box(6, .04, 4, 0, .02, 0, '#c9a77c');
  for (let x = -2.9; x < 3; x += .3) box(.01, .005, 3.95, x, .045, 0, '#a9885f');
  box(6, 3, .12, 0, 1.5, -2.06, '#f1e6d3');           // pared del fondo
  box(.12, 3, 4, -3.06, 1.5, 0, '#e8dcc7');           // pared izquierda
  box(6, .5, .05, 0, .25, -1.97, '#8b3a2f');          // zócalo rojo rocoto
  box(.05, .5, 4, -2.97, .25, 0, '#8b3a2f');
  box(6.1, .08, .16, 0, 3.02, -2.04, '#5c3b28');      // moldura superior
  box(.16, .08, 4.1, -3.04, 3.02, 0, '#5c3b28');
  box(5.6, .05, 3.6, 0.1, .05, .2, '#8b3a2f', .95);   // alfombra
  box(5.4, .055, 3.4, 0.1, .052, .2, '#d9b98a', .95);

  // ── Letrero y pizarra del menú ──
  canvasPlane(2.6, .95, 640, 234, (ctx, w, h) => {
    ctx.fillStyle = '#1a365d'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#00b4d8'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = 'bold 100px sans-serif'; ctx.fillText('El Rocoto', w / 2, 130);
    ctx.fillStyle = '#9fe3f3'; ctx.font = '26px sans-serif'; ctx.fillText('COCINA AREQUIPEÑA', w / 2, 184);
  }, 1.55, 2.35, -1.99);
  canvasPlane(1.5, 1, 480, 320, (ctx, w, h) => {
    ctx.fillStyle = '#2b2f33'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8a5a35'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#f5f1e8'; ctx.textAlign = 'center'; ctx.font = 'bold 44px sans-serif'; ctx.fillText('MENÚ DEL DÍA', w / 2, 70);
    ctx.font = '30px sans-serif'; ctx.textAlign = 'left';
    ['Rocoto relleno', 'Adobo arequipeño', 'Chupe de camarones', 'Ocopa', 'Queso helado'].forEach((t, i) => ctx.fillText('· ' + t, 60, 125 + i * 38));
  }, 1.9, 1.3, -1.99);

  // ── Ventana en la pared izquierda ──
  box(.05, 1.5, 2.2, -2.98, 1.85, .35, '#a8c8d8');
  for (const z of [-.75, 1.45]) box(.1, 1.6, .08, -2.94, 1.85, z, '#5c3b28');
  for (const y of [1.05, 2.65]) box(.1, .08, 2.3, -2.94, y, .35, '#5c3b28');
  box(.08, 1.5, .05, -2.94, 1.85, .35, '#5c3b28');
  box(.2, .06, 2.4, -2.9, 1.0, .35, '#5c3b28');

  // ── Barra de servicio contra la pared del fondo ──
  box(3.2, .95, .7, -1.35, .475, -1.55, '#6b3a2a');
  box(3.3, .06, .8, -1.35, .98, -1.55, '#d6b88a');
  for (let x = -2.85; x < 1.2; x += .25) box(.02, .75, .02, x, .5, -1.19, '#4d281c');
  // Repisas con botellas y frascos
  for (const y of [1.65, 2.2]) {
    box(2.8, .06, .3, -1.35, y, -1.85, '#5c3b28');
    for (let x = -2.6; x < -.1; x += .26) {
      const c = ['#3f7d4f', '#b5651d', '#e0c88e', '#7a2e2e'][Math.round((x + 3) * 4) % 4];
      cyl(.055, .055, .28, x, y + .17, -1.85, c, 12);
      cyl(.02, .02, .08, x, y + .35, -1.85, '#2b2b2b', 8);
    }
  }
  // Caja y cuenco con rocotos sobre la barra
  box(.35, .22, .3, .0, 1.12, -1.55, '#3a3a3a');
  cyl(.18, .13, .1, -.3, 1.04, -1.4, '#8c5a3a');
  for (let i = 0; i < 5; i++) sphere(.055, -.3 + Math.sin(i * 2.2) * .07, 1.12 + (i % 2) * .03, -1.4 + Math.cos(i * 2.2) * .07, '#d6281f', 1, .9, 1);

  // ── Plato: queso helado (barra) ──
  cyl(.1, .07, .1, -2.2, 1.06, -1.45, '#f5ecd9');          // copa
  sphere(.095, -2.2, 1.14, -1.45, '#f4d9b1');
  sphere(.03, -2.2, 1.24, -1.45, '#a5602f');
  // ── Jarra de chicha ──
  cyl(.1, .08, .26, -1.4, 1.14, -1.45, '#c7622b');         // jarra
  cyl(.1, .1, .02, -1.4, 1.27, -1.45, '#e8a95b');
  box(.05, .18, .03, -1.27, 1.14, -1.45, '#c7622b');       // asa
  cyl(.045, .04, .1, -1.1, 1.03, -1.4, '#e8a95b', 16);     // vaso

  // ── Mesas y sillas ──
  const tables = [
    { x: -1.7, z: .7, dish: 'rocoto' },
    { x: .2, z: .8, dish: 'adobo' },
    { x: 2.0, z: .7, dish: 'chupe' },
    { x: 1.9, z: -.75, dish: 'ocopa' }
  ];
  for (const t of tables) {
    cyl(.5, .5, .05, t.x, .76, t.z, '#9b6a43');
    cyl(.05, .05, .72, t.x, .38, t.z, '#3b2a20', 12);
    cyl(.24, .26, .03, t.x, .03, t.z, '#3b2a20');
    box(.5, .005, .5, t.x, .79, t.z, '#f8f4ec');          // mantelito
    for (const [dx, dz] of [[-.72, 0], [.72, 0], [0, .72]]) {
      if (t.z - .75 < -2 && dz < 0) continue;
      const cx = t.x + dx, cz = t.z + dz;
      box(.38, .05, .38, cx, .46, cz, '#7b4a2d');
      box(.38, .45, .05, cx + (dz === 0 ? (dx < 0 ? -.17 : .17) : 0), .72, cz + (dz > 0 ? .17 : 0), '#7b4a2d');
      for (const [px, pz] of [[-.15, -.15], [.15, -.15], [-.15, .15], [.15, .15]]) box(.04, .44, .04, cx + px, .22, cz + pz, '#3b2a20');
    }
    // vasito con flor
    cyl(.025, .02, .09, t.x + .32, .84, t.z - .12, '#e9e5dc', 10);
    sphere(.03, t.x + .32, .91, t.z - .12, '#e24b3b');
  }

  const plate = (x, z) => { cyl(.2, .15, .03, x, .82, z, '#fbf9f4'); cyl(.14, .13, .01, x, .84, z, '#ece6d8'); };

  // ── Rocoto relleno ──
  plate(-1.7, .7);
  for (const dx of [-.07, .07]) { sphere(.085, -1.7 + dx, .92, .7, '#d6281f', 1, .85, 1); sphere(.03, -1.7 + dx, .99, .7, '#2f7d3a'); }
  box(.12, .03, .1, -1.7, .86, .82, '#f1c85b');            // pastel de papa
  // ── Adobo ──
  cyl(.19, .13, .11, .2, .87, .8, '#3d2b20');
  cyl(.17, .17, .01, .2, .925, .8, '#8a4b1e');
  for (const [dx, dz] of [[-.06, .02], [.06, -.03], [0, .07]]) box(.08, .05, .07, .2 + dx, .95, .8 + dz, '#b9783d');
  sphere(.035, .2, .96, .8, '#e8b04a');
  // ── Chupe de camarones ──
  cyl(.21, .13, .13, 2.0, .88, .7, '#f3efe4');
  cyl(.185, .185, .01, 2.0, .945, .7, '#e0782b');
  sphere(.05, 2.04, .95, .7, '#f0b199', 1.2, .7, .8);
  sphere(.04, 1.95, .95, .74, '#f0b199', 1.2, .7, .8);
  sphere(.035, 2.0, .955, .64, '#f6e7a1');
  // ── Ocopa ──
  plate(1.9, -.75);
  for (const [dx, dz] of [[-.07, -.04], [.0, .05], [.07, -.03]]) cyl(.055, .055, .025, 1.9 + dx, .865, -.75 + dz, '#f1d27a');
  cyl(.1, .1, .008, 1.9, .84, -.75, '#9fb36a');
  sphere(.03, 1.9, .875, -.75, '#fbf6e4');

  // ── Lámparas colgantes ──
  for (const [x, z] of [[-1.7, .7], [.2, .8], [2.0, .7]]) {
    cyl(.01, .01, .9, x, 2.55, z, '#3b2a20', 6);
    cyl(.1, .3, .22, x, 2.0, z, '#8b3a2f');
    cyl(.24, .24, .02, x, 1.89, z, '#ffe3a8');
  }

  // ── Plantas ──
  for (const [x, z] of [[-2.65, -1.65], [2.75, -1.7], [-2.7, 1.75]]) {
    cyl(.22, .17, .4, x, .2, z, '#b4552e');
    cyl(.03, .03, .8, x, .75, z, '#5b6d3f', 8);
    for (let i = 0; i < 7; i++) sphere(.23, x + Math.sin(i * 2.4) * .22, .7 + i * .13, z + Math.cos(i * 2.4) * .2, i % 2 ? '#3f7d4f' : '#5a9a5f', .5, 1.25, .6);
  }
  // ── Cuadros en la pared ──
  for (const [x, c] of [[-0.2, '#d6281f'], [.55, '#e8a95b']]) {
    box(.55, .7, .03, x, 2.0, -1.98, '#3b2a20');
    box(.47, .62, .035, x, 2.0, -1.975, c);
  }
  return group;
}
