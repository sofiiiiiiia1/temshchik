// ===== 3D-персонаж (Three.js): пацан в спортивном костюме =====
import * as THREE from 'three';

let renderer, scene, camera, clock, raf;
let group, torso, head;
let armL, armR;          // пивоты рук (вращаются от плеча)
let phoneGrp, cashGrp;   // реквизит в правой руке
let capGrp, accShirt, accTie, accChain;
let matSuit, matCap, stripes = [];

let mode = 'idle';       // idle | celebrate | fail | sleep
let modeStart = 0;
let inited = false;
let suitOverride = null;  // цвет костюма от косметики (Часть III)

export function setSuitColor(hex) {
  suitOverride = hex;
  if (matSuit) matSuit.color.set(hex);
}

// ---------- публичный API ----------
export async function mount(container, stage = 1) {
  if (!inited) { init(); inited = true; }
  const w = container.clientWidth || 380;
  const h = container.clientHeight || 200;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (renderer.domElement.parentElement !== container) container.appendChild(renderer.domElement);
  setOutfit(stage);
  if (!raf) animate();
}

export function react(type) {
  if (mode === 'sleep') return;
  mode = type === 'fail' ? 'fail' : 'celebrate';
  modeStart = clock ? clock.getElapsedTime() : 0;
}

export function setSleeping(v) {
  mode = v ? 'sleep' : 'idle';
  if (!group) return;
  if (v) {
    group.rotation.set(0, 0.2, -Math.PI / 2);
    group.position.set(1.0, 0.5, 0.3);
  } else {
    group.rotation.set(0, 0, 0);
    group.position.set(-0.55, 0, 0);
  }
}

// смена одежды по этапу (тиры: 1 костюм → 4 люкс)
export function setOutfit(stage) {
  if (!matSuit) return;
  const tier = stage >= 6 ? 4 : stage >= 4 ? 3 : stage >= 2 ? 2 : 1;
  const looks = {
    1: { suit: 0x2c3a54, cap: 0xb52a36, capOn: true,  stripesOn: true,  shirt: false, tie: false, chain: false },
    2: { suit: 0x3b3f47, cap: 0x16181d, capOn: true,  stripesOn: true,  shirt: false, tie: false, chain: false },
    3: { suit: 0x232a36, cap: 0x000000, capOn: false, stripesOn: false, shirt: true,  tie: true,  chain: false },
    4: { suit: 0x18141f, cap: 0x000000, capOn: false, stripesOn: false, shirt: true,  tie: false, chain: true  },
  };
  const L = looks[tier];
  matSuit.color.set(suitOverride || L.suit);
  matCap.color.setHex(L.cap);
  if (capGrp) capGrp.visible = L.capOn;
  stripes.forEach(s => s.visible = L.stripesOn);
  if (accShirt) accShirt.visible = L.shirt;
  if (accTie) accTie.visible = L.tie;
  if (accChain) accChain.visible = L.chain;
}

// ---------- инициализация ----------
function init() {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 1.8, 0.1, 100);
  camera.position.set(0.2, 2.0, 6.6);
  camera.lookAt(0, 1.45, 0);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x33260f, 1.05); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1da, 2.3);
  key.position.set(-3.5, 6, 4.5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1; key.shadow.camera.far = 22;
  key.shadow.camera.left = -4; key.shadow.camera.right = 4;
  key.shadow.camera.top = 6; key.shadow.camera.bottom = -1;
  key.shadow.bias = -0.0006; scene.add(key);
  const rim = new THREE.PointLight(0x8fbcff, 1.3, 22); rim.position.set(3.5, 3.4, -2.5); scene.add(rim);
  const faceFill = new THREE.PointLight(0xfff3e0, 0.9, 16); faceFill.position.set(0, 2.4, 4.2); scene.add(faceFill);
  const fill = new THREE.DirectionalLight(0xffffff, 0.55); fill.position.set(4, 2, 3.5); scene.add(fill);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.ShadowMaterial({ opacity: 0.4 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  buildCharacter();
  clock = new THREE.Clock();
  window.__setSuitColor = setSuitColor; // для косметики (Часть III)
}

// ---------- хелперы ----------
function capsule(mat, r, len, seg = 14) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, seg), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}
function box(mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x, y, z), mat);
  m.castShadow = true; return m;
}
function makeShoe(mat) {
  const g = new THREE.Group();
  const sole = box(mat, 0.3, 0.12, 0.64);
  const top = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.34, 4, 12), mat);
  top.rotation.z = Math.PI / 2; top.rotation.y = Math.PI / 2;
  top.position.set(0, 0.08, -0.06); top.castShadow = true;
  g.add(sole, top); return g;
}

// рука как пивот от плеча (capsule + лампас + кисть)
function makeArm(suit, stripe, skin, side) {
  const pivot = new THREE.Group();
  const up = capsule(suit, 0.135, 0.72); up.position.y = -0.42;
  const str = box(stripe, 0.04, 0.86, 0.05); str.position.set(side * 0.16, -0.42, 0.02); stripes.push(str);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), skin);
  hand.position.set(0, -0.86, 0.02); hand.castShadow = true;
  pivot.add(up, str, hand);
  pivot.userData.hand = hand;
  return pivot;
}

// ---------- сборка персонажа ----------
function buildCharacter() {
  group = new THREE.Group();
  group.position.x = -0.55;

  const skin   = new THREE.MeshStandardMaterial({ color: 0xd9a472, roughness: 0.8 });
  matSuit      = new THREE.MeshStandardMaterial({ color: 0x2c3a54, roughness: 0.6, metalness: 0.05 });
  const stripe = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.55 });
  matCap       = new THREE.MeshStandardMaterial({ color: 0xb52a36, roughness: 0.55 });
  const shoe   = new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.45 });
  const dark   = new THREE.MeshStandardMaterial({ color: 0x0e1218, roughness: 0.6 });
  const hair   = new THREE.MeshStandardMaterial({ color: 0x1c1712, roughness: 0.8 });
  const gold   = new THREE.MeshStandardMaterial({ color: 0xffcf3a, roughness: 0.3, metalness: 0.7 });
  const white  = new THREE.MeshStandardMaterial({ color: 0xf3f3f3, roughness: 0.5 });

  // ноги
  const legL = capsule(matSuit, 0.2, 0.85); legL.position.set(-0.24, 0.78, 0);
  const legR = capsule(matSuit, 0.2, 0.85); legR.position.set(0.24, 0.78, 0);
  const sL = box(stripe, 0.05, 1.1, 0.07); sL.position.set(-0.42, 0.78, 0.02); stripes.push(sL);
  const sR = box(stripe, 0.05, 1.1, 0.07); sR.position.set(0.42, 0.78, 0.02); stripes.push(sR);
  const shoeL = makeShoe(shoe); shoeL.position.set(-0.24, 0.08, 0.1);
  const shoeR = makeShoe(shoe); shoeR.position.set(0.24, 0.08, 0.1);
  group.add(legL, legR, sL, sR, shoeL, shoeR);

  // торс
  torso = capsule(matSuit, 0.36, 0.62);
  torso.scale.set(1.16, 1.02, 0.74); torso.position.set(0, 1.78, 0);
  const zip = box(dark, 0.05, 0.95, 0.04); zip.position.set(0, 1.78, 0.31);
  group.add(torso, zip);

  // аксессуары (вид по этапу)
  accShirt = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 0.5, 12, 1, true, -0.5, 1.0), white);
  accShirt.position.set(0, 1.95, 0.18); accShirt.scale.z = 0.6; accShirt.visible = false; group.add(accShirt);
  accTie = box(new THREE.MeshStandardMaterial({ color: 0x8a1320, roughness: 0.5 }), 0.07, 0.5, 0.03);
  accTie.position.set(0, 1.85, 0.33); accTie.visible = false; group.add(accTie);
  accChain = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 8, 24), gold);
  accChain.rotation.x = Math.PI / 2.2; accChain.position.set(0, 2.12, 0.18); accChain.visible = false; group.add(accChain);

  // руки-пивоты
  armL = makeArm(matSuit, stripe, skin, -1); armL.position.set(-0.5, 2.12, 0);
  armR = makeArm(matSuit, stripe, skin, 1);  armR.position.set(0.5, 2.12, 0);
  group.add(armL, armR);

  // реквизит в правой руке: телефон (idle) и деньги (celebrate)
  phoneGrp = new THREE.Group();
  const phBody = box(new THREE.MeshStandardMaterial({ color: 0x0a0c12, roughness: 0.4 }), 0.16, 0.3, 0.03);
  const phScreen = box(new THREE.MeshStandardMaterial({ color: 0x2aa2ff, emissive: 0x1b6cff, emissiveIntensity: 0.6, roughness: 0.3 }), 0.13, 0.26, 0.01);
  phScreen.position.z = 0.02; phoneGrp.add(phBody, phScreen);
  phoneGrp.position.set(0, -0.82, 0.16); phoneGrp.rotation.x = -0.5;
  armR.add(phoneGrp);

  cashGrp = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const bill = box(new THREE.MeshStandardMaterial({ color: 0x4bbf6b, roughness: 0.6 }), 0.26, 0.14, 0.02);
    bill.position.set(0, 0, i * 0.03); bill.rotation.z = (i - 1) * 0.12; cashGrp.add(bill);
  }
  cashGrp.position.set(0, -0.86, 0.05); cashGrp.visible = false;
  armR.add(cashGrp);

  // шея
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.22, 12), skin);
  neck.position.set(0, 2.28, 0); neck.castShadow = true; group.add(neck);

  // голова
  head = new THREE.Group(); head.position.set(0, 2.6, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 24), skin);
  skull.scale.set(0.95, 1.1, 1); skull.castShadow = true; head.add(skull);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), skin);
  jaw.scale.set(0.9, 0.7, 0.85); jaw.position.set(0, -0.16, 0.02); jaw.castShadow = true; head.add(jaw);
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), skin); earL.position.set(-0.32, 0, 0);
  const earR = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), skin); earR.position.set(0.32, 0, 0);
  head.add(earL, earR);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), skin);
  nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.02, 0.34); head.add(nose);
  const browL = box(hair, 0.13, 0.03, 0.04); browL.position.set(-0.12, 0.1, 0.31);
  const browR = box(hair, 0.13, 0.03, 0.04); browR.position.set(0.12, 0.1, 0.31); head.add(browL, browR);
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xf6f6f6, roughness: 0.3 });
  const pupil = new THREE.MeshStandardMaterial({ color: 0x20140c, roughness: 0.2 });
  for (const sx of [-0.12, 0.12]) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), eyeWhite);
    ew.scale.set(1, 0.7, 0.6); ew.position.set(sx, 0.02, 0.31); head.add(ew);
    const pp = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), pupil);
    pp.position.set(sx, 0.02, 0.35); head.add(pp);
  }
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.355, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
  hairCap.scale.set(0.97, 1.08, 1.02); hairCap.position.set(0, 0.06, -0.02); head.add(hairCap);

  // кепка
  capGrp = new THREE.Group();
  const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.37, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), matCap);
  capDome.scale.set(1, 0.85, 1); capDome.position.y = 0.14; capDome.castShadow = true;
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20, 1, false, 0, Math.PI), matCap);
  visor.rotation.x = -0.25; visor.position.set(0, 0.12, 0.28);
  capGrp.add(capDome, visor); capGrp.position.y = 0.16; head.add(capGrp);

  group.add(head);
  scene.add(group);

  // стартовая поза рук
  armL.rotation.x = 0.05;
  armR.rotation.x = -0.7;   // правая держит телефон
}

// ---------- цикл анимации ----------
function animate() {
  raf = requestAnimationFrame(animate);
  if (!renderer.domElement.isConnected) return;
  const t = clock.getElapsedTime();

  // авто-возврат из временных реакций
  if (mode === 'celebrate' && t - modeStart > 1.6) mode = 'idle';
  if (mode === 'fail' && t - modeStart > 1.3) mode = 'idle';

  if (group && mode !== 'sleep') {
    if (mode === 'idle') poseIdle(t);
    else if (mode === 'celebrate') poseCelebrate(t);
    else if (mode === 'fail') poseFail(t);
  }
  renderer.render(scene, camera);
}

function poseIdle(t) {
  group.position.set(-0.55, Math.sin(t * 1.5) * 0.025, 0);
  group.rotation.set(0, 0.12 + Math.sin(t * 0.5) * 0.42, 0);
  torso.scale.y = 1.02 + Math.sin(t * 1.5) * 0.03;
  // смотрит в телефон, иногда отвлекается
  head.rotation.x = -0.18 + Math.sin(t * 0.4) * 0.08;
  head.rotation.y = Math.sin(t * 0.5) * 0.18;
  head.rotation.z = Math.sin(t * 0.9) * 0.04;
  armR.rotation.x = -0.7 + Math.sin(t * 1.5) * 0.04;  // листает телефон
  armR.rotation.z = 0;
  armL.rotation.x = 0.05 + Math.sin(t * 1.5) * 0.06;
  armL.rotation.z = 0;
  phoneGrp.visible = true; cashGrp.visible = false;
}

function poseCelebrate(t) {
  const p = t - modeStart;
  const bounce = Math.abs(Math.sin(p * 9)) * 0.12;
  group.position.set(-0.55, bounce, 0);
  group.rotation.set(0, Math.sin(p * 6) * 0.12, 0);
  torso.scale.y = 1.04;
  head.rotation.set(-0.05, 0, Math.sin(p * 9) * 0.08);
  // обе руки вверх, в правой — пачка денег
  armR.rotation.x = -2.5 + Math.sin(p * 9) * 0.12; armR.rotation.z = -0.3;
  armL.rotation.x = -2.5 + Math.cos(p * 9) * 0.12; armL.rotation.z = 0.3;
  phoneGrp.visible = false; cashGrp.visible = true;
}

function poseFail(t) {
  const p = t - modeStart;
  const slump = Math.min(p * 2, 1);
  group.position.set(-0.55, -0.05 * slump, 0);
  group.rotation.set(0.12 * slump, 0, 0);   // сутулится вперёд
  torso.scale.y = 1.0;
  head.rotation.set(0.5 * slump, 0, 0);      // голова вниз
  armR.rotation.x = -0.2 * slump; armR.rotation.z = 0;
  armL.rotation.x = -0.2 * slump; armL.rotation.z = 0;
  phoneGrp.visible = true; cashGrp.visible = false;
}
