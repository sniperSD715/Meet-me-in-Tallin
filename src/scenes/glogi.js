import * as THREE from 'three';
import { createStopKit, createMug, createSteam } from './stopKit.js';
import { solveTwoBone } from '../world/avatar/rig.js';
import { showNote } from '../ui/notes.js';
import { sfx, buzz } from '../audio/sfx.js';

// Cena 7: barraca de glögi. Os dois chegam, sentam no banco com a manta
// xadrez, recebem duas canecas fumegantes, brindam ("Terviseks!") e aparece
// o bilhete 1. Depois voltam para a praça.

const SEAT_Y = 0.55;
const UP = new THREE.Vector3(0, 1, 0);
const qParent = new THREE.Quaternion();
const qWant = new THREE.Quaternion();

export function createGlogi(ctx) {
  const { content, manager, ui } = ctx;
  const c = content.glogi;
  const kit = createStopKit(ctx);
  const { couple, stallPoint, stallYaw } = kit;
  const ry = stallYaw('glogi');
  const out = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)); // para fora da barraca
  const side = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry));
  const bench = stallPoint('glogi', 0, 0, 1.75);
  const standAt = stallPoint('glogi', 0, 0, 3.4);

  // Canecas: os dois seguram com a mão direita; no brinde as canecas se
  // encontram na frente, entre os dois (braços por cinemática inversa).
  const mugM = createMug(0xc8283c);
  const mugD = createMug(0xf5f1e8);
  const steamM = createSteam();
  const steamD = createSteam();
  kit.group.add(steamM.points, steamD.points);
  steamM.points.visible = steamD.points.visible = false;
  let toast = 0;
  let toastWant = 0;

  // O casal chega de frente para a barraca.
  couple.group.position.copy(standAt);
  couple.group.rotation.y = ry + Math.PI;
  const front = (d, h) => bench.clone().addScaledVector(out, d).add(new THREE.Vector3(0, h, 0));
  kit.shot(front(6.2, 2.6).addScaledVector(side, 1.6), stallPoint('glogi', 0, 1.3, 0.8), { snap: true });

  // Braço direito de cada um: caneca no colo (toast 0) ou no brinde (toast 1).
  const sM = new THREE.Vector3();
  const sD = new THREE.Vector3();
  const tgt = new THREE.Vector3();
  const rest = new THREE.Vector3();
  const pole = new THREE.Vector3();
  const DOWN = new THREE.Vector3(0, -1, 0);
  function armsIK(t) {
    const bm = couple.marta.rig.bones;
    const bd = couple.daniel.rig.bones;
    bm.arm_R.getWorldPosition(sM);
    bd.arm_R.getWorldPosition(sD);
    // Ponto do brinde: no meio dos dois (entre os peitos), à frente, na altura dos ombros.
    const cM = bm.chest.getWorldPosition(new THREE.Vector3());
    const cD = bd.chest.getWorldPosition(new THREE.Vector3());
    const mid = cM.lerp(cD, 0.5).addScaledVector(out, 0.42);
    mid.y = (sM.y + sD.y) / 2 - 0.08;
    const sip = 0.01 * Math.sin(t * 1.3);
    for (const [b, sh, dir] of [[bm, sM, 1], [bd, sD, -1]]) {
      rest.copy(sh).addScaledVector(out, 0.3).addScaledVector(DOWN, 0.3 + sip).addScaledVector(side, 0.06 * dir);
      // As canecas encostam (não entram uma na outra): cada uma fica de um lado.
      tgt.copy(mid).addScaledVector(side, -0.085 * dir);
      tgt.lerpVectors(rest, tgt, toast);
      pole.copy(sh).addScaledVector(DOWN, 0.5).addScaledVector(out, -0.15).addScaledVector(side, -0.25 * dir);
      solveTwoBone(b.arm_R, b.forearm_R, b.hand_R, tgt, pole);
      b.hand_R.rotation.set(0, 0, 0);
    }
  }

  async function run() {
    kit.showTitle(c.title);
    await kit.wait(600);
    await kit.waitTap(c.hint);
    sfx.tap();
    // Viram, sentam no banco e a câmera chega mais perto.
    couple.group.position.copy(bench);
    couple.group.rotation.y = ry;
    couple.sit(SEAT_Y);
    kit.shot(front(2.9, 1.25).addScaledVector(side, 0.55), front(0.2, 0.95), { speed: 1.2 });
    await kit.wait(1300);
    couple.marta.holdItem('R', mugM, [0, -0.09, 0.05]);
    couple.daniel.holdItem('R', mugD, [0, -0.09, 0.05]);
    couple.marta.anim.setCup('R', 0);
    couple.daniel.anim.setCup('R', 0);
    steamM.points.visible = steamD.points.visible = true;
    sfx.open();
    await kit.wait(1500);
    await kit.waitTap(c.toastHint);
    toastWant = 1;
    await kit.wait(550);
    sfx.clink();
    buzz([25]);
    kit.pop(c.cheers);
    await kit.wait(1100);
    toastWant = 0;
    await kit.wait(900);
    kit.showTitle('');
    await showNote({ ui, content, progress: manager.progress, id: 'glogi' });
    kit.album.refresh();
    manager.go('square');
  }

  return {
    enter() {
      kit.enter();
      run();
    },
    update(dt, t) {
      toast += (toastWant - toast) * Math.min(1, dt * 7);
      if (couple.mode === 'sit' && mugM.parent) {
        couple.marta.anim.setCup('R', toast);
        couple.daniel.anim.setCup('R', toast);
      }
      kit.update(dt, t);
      if (mugM.parent) armsIK(t);
      // A caneca fica sempre em pé (a mão gira, a caneca não).
      for (const [mug, yawOff] of [[mugM, 0.4], [mugD, -0.4]]) {
        if (!mug.parent) continue;
        mug.parent.getWorldQuaternion(qParent);
        qWant.setFromAxisAngle(UP, ry + yawOff + (toast * yawOff) * -2);
        mug.quaternion.copy(qParent.invert().multiply(qWant));
      }
      if (steamM.points.visible) {
        steamM.update(t, mugM);
        steamD.update(t + 0.5, mugD);
      }
    },
    exit: () => kit.exit(),
  };
}
