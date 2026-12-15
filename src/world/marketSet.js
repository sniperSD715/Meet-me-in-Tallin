import * as THREE from 'three';
import { createOldTown, createOlafSpire } from './oldtown.js';
import { createTownHall, createTree, createStalls, createCarousel, createSantaHouse, createSignpost, createStage, createFestoons, createCrowd } from './market.js';
import { STALLS, STALL_LAYOUT } from './stallsConfig.js';
import { createStallProps } from './stallProps.js';
import { createVendors } from './vendors.js';
import { createSnowDecor } from './snowDecor.js';

// Cenário completo do mercado de Natal na praça da Prefeitura, usado pela
// caminhada (square) e pelas paradas (glogi, gingerbread, tree, carousel),
// que mostram o mesmo lugar de perto.

export function cobbleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#dfe6f2';
  g.fillRect(0, 0, 256, 256);
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 9; x++) {
      const v = 160 + Math.floor(rnd() * 30);
      g.fillStyle = `rgb(${v - 4},${v - 8},${v - 14})`;
      g.beginPath();
      g.roundRect(x * 32 + (y % 2 ? 16 : 0) - 16 + 3, y * 32 + 3, 26, 26, 8);
      g.fill();
      if (rnd() > 0.45) {
        g.fillStyle = 'rgba(245,248,255,0.9)';
        g.beginPath();
        g.ellipse(x * 32 + 8 + rnd() * 16, y * 32 + 8 + rnd() * 16, 7 + rnd() * 8, 4 + rnd() * 5, rnd() * 3, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(28, 24);
  t.anisotropy = 4;
  return t;
}

// Caminhos do público: voltas retangulares pelos corredores entre as barracas.
export function loopPath(i) {
  const lanes = [
    { x0: -9.5, x1: 9.5, z0: -3.6, z1: 4.6 },
    { x0: -16.5, x1: 16.5, z0: -9.0, z1: 10.0 },
    { x0: -10.5, x1: 10.5, z0: -4.0, z1: 5.0 },
  ];
  const L = lanes[i % lanes.length];
  const off = ((i * 37) % 10) / 10 - 0.5;
  const x0 = L.x0 + off;
  const x1 = L.x1 - off;
  const z0 = L.z0 + off * 0.6;
  const z1 = L.z1 - off * 0.6;
  const w = x1 - x0;
  const hgt = z1 - z0;
  const per = 2 * (w + hgt);
  const dir = i % 2 ? 1 : -1;
  return {
    speed: 1.0 + ((i * 7) % 5) * 0.12,
    at(t) {
      let d = (((t * dir) % per) + per) % per;
      let x;
      let z;
      let hd;
      if (d < w) (x = x0 + d), (z = z0), (hd = Math.PI / 2);
      else if ((d -= w) < hgt) (x = x1), (z = z0 + d), (hd = 0);
      else if ((d -= hgt) < w) (x = x1 - d), (z = z1), (hd = -Math.PI / 2);
      else (d -= w), (x = x0), (z = z1 - d), (hd = Math.PI);
      if (dir < 0) hd += Math.PI;
      return [x, z, hd, true];
    },
  };
}

/**
 * content: o content.js inteiro. Opções: crowd (quantas pessoas, 0 = nenhuma).
 * Retorna { group, tree, carousel, built, props, vendors, stalls, fronts,
 * stallMatrix(id), update(dt, t, camera, renderer) }.
 */
export function createMarketSet(content, { crowd: crowdCount = 34 } = {}) {
  const c = content.square;
  const group = new THREE.Group();
  // ---------- cenário ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(46, 40), new THREE.MeshStandardMaterial({ map: cobbleTexture(), color: 0xd6ccc4, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0.01, 1.5);
  group.add(ground);

  const hall = createTownHall();
  hall.position.set(-3, 0, -14.6);
  group.add(hall);
  // Casas nos quatro lados, com telhados nevados (uma malha só por material).
  group.add(
    createOldTown([
      { x: -21.6, z: 1, ry: Math.PI / 2, repeat: 2, shift: 1 },
      { x: 21.6, z: 1, ry: -Math.PI / 2, repeat: 2, shift: 3 },
      { x: 0, z: 18.4, ry: Math.PI, repeat: 2, shift: 2 },
      { x: 15.2, z: -15, ry: 0, repeat: 1, shift: 4 },
    ]),
  );
  const olaf = createOlafSpire();
  olaf.position.set(-12, 0, -30);
  group.add(olaf);

  const tree = createTree({ height: 13 });
  group.add(tree);

  // Barracas em fileiras, com corredores (como nas fotos), cada uma pela sua
  // ficha (stallsConfig.js): estrutura numa malha por material, produtos
  // instanciados por tipo e atendentes instanciados por peça.
  const stalls = STALL_LAYOUT;
  const built = createStalls(stalls, STALLS, c.stalls);
  group.add(built.group);
  const props = createStallProps(built.matrices, STALLS);
  group.add(props.group);
  const vendors = createVendors(built.matrices, STALLS);
  group.add(vendors.group);
  if (import.meta.env.DEV) {
    const count = (o) => {
      let n = 0;
      o.traverse((m) => {
        if (!m.geometry) return;
        const g = m.geometry;
        const k = (g.index ? g.index.count : g.attributes.position.count) / 3;
        n += m.isInstancedMesh ? k * m.count : m.isPoints ? 0 : k;
      });
      return Math.round(n);
    };
    window.__squareStats = { structure: count(built.group), props: count(props.group), vendors: count(vendors.group) };
  }
  // Ponto na frente do balcão de cada barraca (para o balão e as fotos).
  const fronts = stalls.map((st) => ({ id: st.id, x: st.x + Math.sin(st.ry) * 0.6, z: st.z + Math.cos(st.ry) * 0.6 }));

  const stageTent = createStage();
  stageTent.position.set(4.5, 0, -11.6);
  group.add(stageTent);
  const carousel = createCarousel();
  // No fim do corredor central, longe das barracas.
  carousel.group.position.set(0, 0, 14.2);
  group.add(carousel.group);
  // Neve espalhada (montinhos e manchas no chão).
  group.add(createSnowDecor(stalls, built.matrices, carousel.group.position));
  const santa = createSantaHouse();
  santa.position.set(-13.5, 0, 12.6);
  santa.rotation.y = Math.PI;
  group.add(santa);
  const rinkSign = createSignpost(content.rink.title, -1);
  rinkSign.position.set(-18.6, 0, 13.6);
  const viewSign = createSignpost(content.viewpoint.title, -1);
  viewSign.position.set(-18.6, 0, -7.4);
  group.add(rinkSign, viewSign);
  // Varais de luz do topo da árvore até a cumeeira das barracas mais próximas.
  const ends = stalls
    .filter((st) => Math.abs(st.z) < 8)
    .map((st) => [st.x - Math.sin(st.ry) * 1.2, 3.5, st.z - Math.cos(st.ry) * 1.2]);
  group.add(createFestoons([0, 12.4, 0], ends, { sag: 1.6 }));

  const crowd = crowdCount ? createCrowd(crowdCount, loopPath) : null;
  if (crowd) group.add(crowd.group);

  return {
    group,
    tree,
    carousel,
    built,
    props,
    vendors,
    stalls,
    fronts,
    stallMatrix: (id) => built.matrices[id],
    carouselSpeed: 0.4,
    update(dt, t, camera, renderer) {
      tree.userData.update(t, renderer);
      carousel.update(dt, t, this.carouselSpeed);
      crowd?.update(dt, t);
      props.update(dt, t, camera.position);
      vendors.update(dt, t, camera.position);
    },
  };
}
