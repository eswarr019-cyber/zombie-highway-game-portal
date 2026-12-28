import * as THREE from 'three';

// === Content matching the built Ashlane game ===
const VEHICLES = [
  { id: 'suv', name: 'Ridge SUV', speed: 1, armor: 1, handle: 1.05, color: 0xc2410c, length: 3.7, width: 1.85 },
  { id: 'jeep', name: 'Trail Jeep', speed: 1.06, armor: 0.86, handle: 1.28, color: 0x3f6212, length: 3.3, width: 1.7 },
  { id: 'apc', name: 'Ironclad', speed: 0.9, armor: 1.5, handle: 0.82, color: 0x334155, length: 4.3, width: 2.05 },
  { id: 'monster', name: 'Titan Hauler', speed: 0.97, armor: 1.28, handle: 0.92, color: 0xb45309, length: 4.1, width: 2.15 },
];
const WEAPONS = [
  { id: 'sidearm', name: 'Sidearm', damage: 1, rate: 3.6, mag: 12, pellets: 1, spread: 0.05 },
  { id: 'scatter', name: 'Scattergun', damage: 1, rate: 1.25, mag: 6, pellets: 5, spread: 0.28 },
  { id: 'carbine', name: 'Carbine', damage: 1, rate: 8.5, mag: 30, pellets: 1, spread: 0.08 },
  { id: 'ripper', name: 'Ripper', damage: 1.4, rate: 12, mag: 40, pellets: 1, spread: 0.12 },
];

const SAVE_KEY = 'ashlane-save-v1';
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { vehicle: 'suv', weapon: 'sidearm', coins: 0, best: 0 };
    return JSON.parse(raw);
  } catch { return { vehicle: 'suv', weapon: 'sidearm', coins: 0, best: 0 }; }
}
function writeSave(s) { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); }

let save = loadSave();
let currentVehicle = VEHICLES.find(v => v.id === save.vehicle) || VEHICLES[0];
let currentWeapon = WEAPONS.find(w => w.id === save.weapon) || WEAPONS[0];

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let engineOsc, engineGain;
function startEngine() {
  if (engineOsc) return;
  engineOsc = audioCtx.createOscillator();
  engineGain = audioCtx.createGain();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 75;
  engineGain.gain.value = 0.045;
  engineOsc.connect(engineGain);
  engineGain.connect(audioCtx.destination);
  engineOsc.start();
}
function updateEngine(factor) {
  if (engineOsc) engineOsc.frequency.value = 70 + factor * 45;
}
function playTone(freq, dur, type = 'square', vol = 0.07) {
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.value = vol;
  o.connect(g); g.connect(audioCtx.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  o.stop(audioCtx.currentTime + dur);
}
const sfx = {
  shoot: () => playTone(1050, 0.045, 'square', 0.055),
  hit: () => playTone(150, 0.09, 'sawtooth', 0.08),
  scrape: () => playTone(70, 0.22, 'triangle', 0.09),
  latch: () => playTone(110, 0.16, 'sine', 0.075),
  fuel: () => playTone(380, 0.14, 'sine', 0.08),
  over: () => playTone(85, 0.55, 'sine', 0.065)
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0a12);
scene.fog = new THREE.Fog(0x0a0a12, 22, 90);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 6.2, 12.5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0x3a3a4a, 0.65));
const dir = new THREE.DirectionalLight(0xfff2d8, 1.15);
dir.position.set(5, 14, 6);
scene.add(dir);

// Road + environment
const roadMat = new THREE.MeshStandardMaterial({ color: 0x2d2d35, roughness: 0.92 });
const roads = [];
for (let i = 0; i < 8; i++) {
  const r = new THREE.Mesh(new THREE.PlaneGeometry(18, 36), roadMat);
  r.rotation.x = -Math.PI / 2;
  r.position.z = -i * 36;
  scene.add(r); roads.push(r);
}
const dashMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
const dashes = [];
for (let i = 0; i < 40; i++) {
  const d = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 3.2), dashMat);
  d.rotation.x = -Math.PI / 2;
  d.position.set(0, 0.015, -i * 7);
  scene.add(d); dashes.push(d);
}
const barrierMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46 });
const barriers = [];
for (let i = 0; i < 24; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.15, 2.8), barrierMat);
  b.position.set(side * 8.2, 0.55, -i * 10);
  scene.add(b); barriers.push(b);
}

function createCar(def) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: def.color, metalness: 0.45, roughness: 0.28 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x171717 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.45 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(def.width, 0.52, def.length), bodyMat);
  body.position.y = 0.48; g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.82, 0.48, def.length * 0.38), dark);
  cabin.position.set(0, 1.02, -0.15); g.add(cabin);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.72, 0.38, 0.04), glass);
  wind.position.set(0, 1.08, 0.55); wind.rotation.x = -0.28; g.add(wind);
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 10);
  const wMat = new THREE.MeshStandardMaterial({ color: 0x0f0f0f });
  [[-def.width/2-0.05, 0.36, def.length*0.32], [def.width/2+0.05, 0.36, def.length*0.32],
   [-def.width/2-0.05, 0.36, -def.length*0.32], [def.width/2+0.05, 0.36, -def.length*0.32]].forEach(([x,y,z]) => {
    const w = new THREE.Mesh(wheelGeo, wMat); w.rotation.z = Math.PI/2; w.position.set(x,y,z); g.add(w);
  });
  return g;
}
let car = createCar(currentVehicle);
scene.add(car);

function createZombie(kind) {
  const g = new THREE.Group();
  const colors = [0x22c55e, 0x4ade80, 0x166534, 0x65a30d, 0x15803d];
  const mat = new THREE.MeshStandardMaterial({ color: colors[kind % colors.length] });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14532d });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.32), mat); torso.position.y = 0.88; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), mat); head.position.y = 1.38; g.add(head);
  const arm = new THREE.BoxGeometry(0.14, 0.5, 0.14);
  [-0.38, 0.38].forEach(x => { const a = new THREE.Mesh(arm, dark); a.position.set(x, 0.82, 0); g.add(a); });
  const leg = new THREE.BoxGeometry(0.16, 0.55, 0.16);
  [-0.14, 0.14].forEach(x => { const l = new THREE.Mesh(leg, dark); l.position.set(x, 0.28, 0); g.add(l); });
  g.userData = { hp: 1 + (kind > 2 ? 2 : 0), speed: 0.09 + kind * 0.015, kind, bob: Math.random() * 6 };
  return g;
}

let playerX = 0, tilt = 0, distance = 0, score = 0, kills = 0, scrapes = 0;
let health = 100, fuel = 100, ammo = currentWeapon.mag, reloading = false;
let gameOver = false, playing = false;
const latched = [], zombies = [], obstacles = [], fuels = [], bullets = [], particles = [];

const oMat = new THREE.MeshStandardMaterial({ color: 0x52525b });
const fuelMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.5 });

function spawnParticle(pos, color) {
  for (let i = 0; i < 7; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.07), new THREE.MeshBasicMaterial({ color }));
    p.position.copy(pos);
    p.userData = { vx: (Math.random()-0.5)*0.45, vy: Math.random()*0.35+0.08, vz: (Math.random()-0.5)*0.45, life: 1 };
    scene.add(p); particles.push(p);
  }
}
function spawnZombie() {
  const kind = Math.floor(Math.random() * 5);
  const side = Math.random() < 0.5 ? -1 : 1;
  const z = createZombie(kind);
  z.position.set(side * (6.5 + Math.random()*2.5), 0, -55 - Math.random()*35);
  scene.add(z); zombies.push(z);
}
function spawnObstacle() {
  const o = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.4), oMat);
  o.position.set((Math.random()-0.5)*9, 0.45, -75 - Math.random()*45);
  scene.add(o); obstacles.push(o);
}
function spawnFuel() {
  const f = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.55, 8), fuelMat);
  f.position.set((Math.random()-0.5)*7.5, 0.35, -65 - Math.random()*40);
  scene.add(f); fuels.push(f);
}

let steerL = false, steerR = false, shootL = false, shootR = false, lastShot = 0;
function fire(side) {
  if (reloading || ammo <= 0 || Date.now() - lastShot < 1000 / currentWeapon.rate) return;
  lastShot = Date.now();
  ammo--;
  sfx.shoot();
  for (let p = 0; p < currentWeapon.pellets; p++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    const spread = (Math.random()-0.5) * currentWeapon.spread;
    b.position.set(playerX + side * 0.75, 1.15, 2.2);
    b.userData = { vx: side * 0.28 + spread, vz: -0.75 };
    scene.add(b); bullets.push(b);
  }
  if (ammo <= 0) startReload();
}
function startReload() {
  if (reloading) return;
  reloading = true;
  setTimeout(() => { ammo = currentWeapon.mag; reloading = false; }, 900);
}

const startEl = document.getElementById('start');
const overEl = document.getElementById('gameover');
const ui = document.getElementById('ui');
const controls = document.getElementById('controls');
const shootLBtn = document.getElementById('shootLeft');
const shootRBtn = document.getElementById('shootRight');

function startGame() {
  playing = true; gameOver = false;
  startEl.style.display = 'none';
  ui.style.display = 'block';
  controls.style.display = 'flex';
  shootLBtn.style.display = 'block';
  shootRBtn.style.display = 'block';
  if (audioCtx.state === 'suspended') audioCtx.resume();
  startEngine();
  health = 100; fuel = 100; ammo = currentWeapon.mag; distance = 0; score = 0; kills = 0; scrapes = 0;
}

document.getElementById('playBtn').onclick = startGame;
document.getElementById('retryBtn').onclick = () => location.reload();

['leftBtn','rightBtn','shootLeft','shootRight'].forEach(id => {
  const el = document.getElementById(id);
  const down = id.includes('left') || id === 'leftBtn' ? (id.includes('shoot') ? () => shootL = true : () => steerL = true) : (id.includes('shoot') ? () => shootR = true : () => steerR = true);
  const up = id.includes('left') || id === 'leftBtn' ? (id.includes('shoot') ? () => shootL = false : () => steerL = false) : (id.includes('shoot') ? () => shootR = false : () => steerR = false);
  el.addEventListener('touchstart', e => { e.preventDefault(); down(); }, { passive: false });
  el.addEventListener('touchend', up);
  el.addEventListener('mousedown', down);
  el.addEventListener('mouseup', up);
});

window.addEventListener('keydown', e => {
  if (!playing && (e.key === 'Enter' || e.key === ' ')) startGame();
  if (e.key === 'ArrowLeft' || e.key === 'a') steerL = true;
  if (e.key === 'ArrowRight' || e.key === 'd') steerR = true;
  if (e.key === 'q') shootL = true;
  if (e.key === 'e' || e.key === ' ') { e.preventDefault(); shootR = true; }
  if (e.key === 'r') startReload();
});
window.addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a') steerL = false;
  if (e.key === 'ArrowRight' || e.key === 'd') steerR = false;
  if (e.key === 'q') shootL = false;
  if (e.key === 'e' || e.key === ' ') shootR = false;
});

function endGame() {
  if (gameOver) return;
  gameOver = true;
  sfx.over();
  if (engineGain) engineGain.gain.value = 0;
  const coins = Math.floor(distance / 10) + kills * 2;
  save.coins = (save.coins || 0) + coins;
  save.best = Math.max(save.best || 0, distance);
  writeSave(save);
  document.getElementById('finalscore').textContent =
    `Distance: ${Math.floor(distance)}m  |  Kills: ${kills}  |  Scrapes: ${scrapes}  |  +${coins} coins`;
  overEl.style.display = 'flex';
}

function updateUI() {
  document.getElementById('miles').textContent = Math.floor(distance);
  document.getElementById('score').textContent = Math.floor(score);
  document.getElementById('kills').textContent = kills;
  document.getElementById('health').textContent = Math.floor(health);
  document.getElementById('fuel').textContent = Math.floor(fuel);
  document.getElementById('ammo').textContent = reloading ? 'R' : ammo;
  document.getElementById('latched').textContent = latched.length;
  document.getElementById('healthBar').style.width = Math.max(0, health) + '%';
  document.getElementById('fuelBar').style.width = Math.max(0, fuel) + '%';
}

let spawnTimer = 0;
function animate() {
  requestAnimationFrame(animate);
  if (!playing || gameOver) { renderer.render(scene, camera); return; }

  spawnTimer++;
  if (spawnTimer % 38 === 0) spawnZombie();
  if (spawnTimer % 105 === 0) spawnObstacle();
  if (spawnTimer % 170 === 0) spawnFuel();

  const speedMul = currentVehicle.speed;
  roads.forEach(r => { r.position.z += 0.42 * speedMul; if (r.position.z > 18) r.position.z -= 288; });
  dashes.forEach(d => { d.position.z += 0.42 * speedMul; if (d.position.z > 8) d.position.z -= 280; });
  barriers.forEach(b => { b.position.z += 0.42 * speedMul; if (b.position.z > 12) b.position.z -= 240; });

  distance += 0.18 * speedMul;
  score += 0.06;
  health -= 0.0055;
  fuel -= 0.016;
  if (health <= 0 || fuel <= 0) endGame();

  updateEngine(speedMul);

  const handle = currentVehicle.handle;
  if (steerL) playerX -= 0.078 * handle;
  if (steerR) playerX += 0.078 * handle;
  playerX = THREE.MathUtils.clamp(playerX, -4.6, 4.6);

  const leftW = latched.filter(l => l.side < 0).length;
  const rightW = latched.filter(l => l.side > 0).length;
  tilt = THREE.MathUtils.lerp(tilt, (rightW - leftW) * 0.14, 0.11);
  car.position.x = playerX;
  car.rotation.z = tilt;

  camera.position.x = THREE.MathUtils.lerp(camera.position.x, playerX * 0.35, 0.07);
  camera.position.y = 6.2 + Math.abs(tilt) * 1.4;

  if (shootL) fire(-1);
  if (shootR) fire(1);

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.position.x += p.userData.vx; p.position.y += p.userData.vy; p.position.z += p.userData.vz;
    p.userData.life -= 0.028; p.scale.setScalar(Math.max(0, p.userData.life));
    if (p.userData.life <= 0) { scene.remove(p); particles.splice(i, 1); }
  }

  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.position.x += b.userData.vx; b.position.z += b.userData.vz;
    if (b.position.z < -90 || Math.abs(b.position.x) > 14) { scene.remove(b); bullets.splice(i, 1); }
  }

  for (let i = zombies.length - 1; i >= 0; i--) {
    const z = zombies[i];
    z.position.z += z.userData.speed * 4.8;
    z.position.y = Math.sin(Date.now() * 0.007 + z.userData.bob) * 0.16;

    if (Math.abs(z.position.z) < 2.1 && Math.abs(z.position.x - playerX) < 2.6 && latched.length < 6) {
      const side = z.position.x < playerX ? -1 : 1;
      const mesh = z.clone();
      mesh.position.set(playerX + side * 1.85, 0.25, 0);
      scene.add(mesh);
      latched.push({ mesh, side, hp: z.userData.hp });
      scene.remove(z); zombies.splice(i, 1);
      sfx.latch(); continue;
    }

    for (let bi = bullets.length - 1; bi >= 0; bi--) {
      if (bullets[bi].position.distanceTo(z.position) < 1.25) {
        z.userData.hp -= currentWeapon.damage;
        scene.remove(bullets[bi]); bullets.splice(bi, 1);
        if (z.userData.hp <= 0) {
          spawnParticle(z.position, 0x22c55e);
          scene.remove(z); zombies.splice(i, 1);
          kills++; score += 22; sfx.hit();
        }
        break;
      }
    }
    if (z.position.z > 16) { scene.remove(z); zombies.splice(i, 1); }
  }

  for (let li = latched.length - 1; li >= 0; li--) {
    const l = latched[li];
    l.mesh.position.x = playerX + l.side * 1.85;
    l.mesh.position.z = 0;

    for (let oi = obstacles.length - 1; oi >= 0; oi--) {
      const o = obstacles[oi];
      if (Math.abs(o.position.z) < 2.4 && Math.abs(o.position.x - (playerX + l.side * 1.85)) < 1.35) {
        l.hp--; sfx.scrape();
        if (l.hp <= 0) {
          spawnParticle(l.mesh.position, 0xef4444);
          scene.remove(l.mesh); latched.splice(li, 1);
          kills++; scrapes++; score += 48;
        }
        scene.remove(o); obstacles.splice(oi, 1); break;
      }
    }

    for (let bi = bullets.length - 1; bi >= 0; bi--) {
      if (bullets[bi].position.distanceTo(l.mesh.position) < 1.35) {
        l.hp -= currentWeapon.damage;
        scene.remove(bullets[bi]); bullets.splice(bi, 1);
        if (l.hp <= 0) {
          spawnParticle(l.mesh.position, 0xef4444);
          scene.remove(l.mesh); latched.splice(li, 1);
          kills++; score += 28; sfx.hit();
        }
        break;
      }
    }
  }

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.position.z += 0.42 * speedMul;
    if (Math.abs(o.position.z) < 1.7 && Math.abs(o.position.x - playerX) < 1.55 && latched.length === 0) {
      health -= 22 / currentVehicle.armor;
      scene.remove(o); obstacles.splice(i, 1);
      if (health <= 0) endGame();
    }
    if (o.position.z > 14) { scene.remove(o); obstacles.splice(i, 1); }
  }

  for (let i = fuels.length - 1; i >= 0; i--) {
    const f = fuels[i];
    f.position.z += 0.42 * speedMul;
    f.rotation.y += 0.04;
    if (Math.abs(f.position.z) < 1.7 && Math.abs(f.position.x - playerX) < 1.7) {
      fuel = Math.min(100, fuel + 28); sfx.fuel();
      scene.remove(f); fuels.splice(i, 1);
    }
    if (f.position.z > 14) { scene.remove(f); fuels.splice(i, 1); }
  }

  if (latched.length >= 6 || Math.abs(tilt) > 0.68) endGame();

  updateUI();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

animate();
