import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0a12);
scene.fog = new THREE.Fog(0x0a0a12, 20, 80);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 4.2, 8);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

// Lights
scene.add(new THREE.AmbientLight(0x404060, 0.6));
const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
dirLight.position.set(5, 10, 5);
scene.add(dirLight);
const headLight = new THREE.PointLight(0xfff0aa, 2, 30);
headLight.position.set(0, 1.5, 4);
scene.add(headLight);

// Road
const roadGeo = new THREE.PlaneGeometry(12, 200);
const roadMat = new THREE.MeshStandardMaterial({ color: 0x2a2a32, roughness: 0.9 });
const road = new THREE.Mesh(roadGeo, roadMat);
road.rotation.x = -Math.PI / 2;
road.position.z = -50;
scene.add(road);

// Lane lines
const lineMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
for (let i = 0; i < 40; i++) {
  const line = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 3), lineMat);
  line.rotation.x = -Math.PI / 2;
  line.position.set(0, 0.02, -i * 5);
  scene.add(line);
}

// Car
const carGroup = new THREE.Group();
const body = new THREE.Mesh(
  new THREE.BoxGeometry(1.8, 0.6, 3.2),
  new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.3 })
);
body.position.y = 0.5;
carGroup.add(body);

const cabin = new THREE.Mesh(
  new THREE.BoxGeometry(1.5, 0.5, 1.4),
  new THREE.MeshStandardMaterial({ color: 0x111827 })
);
cabin.position.set(0, 1.0, -0.2);
carGroup.add(cabin);

// Wheels
const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 12);
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111 });
[[-0.9, 0.35, 1.1], [0.9, 0.35, 1.1], [-0.9, 0.35, -1.1], [0.9, 0.35, -1.1]].forEach(([x, y, z]) => {
  const w = new THREE.Mesh(wheelGeo, wheelMat);
  w.rotation.z = Math.PI / 2;
  w.position.set(x, y, z);
  carGroup.add(w);
});

scene.add(carGroup);

// Game state
let playerX = 0;
let speed = 0.18;
let distance = 0;
let score = 0;
let fuel = 100;
let gameOver = false;
let latched = [];
let zombies = [];
let obstacles = [];
let bullets = [];

const zombieMat = new THREE.MeshStandardMaterial({ color: 0x22c55e });
const obstacleMat = new THREE.MeshStandardMaterial({ color: 0x64748b });

function spawnZombie() {
  const side = Math.random() < 0.5 ? -1 : 1;
  const z = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 0.5), zombieMat);
  z.position.set(side * (4 + Math.random() * 2), 0.8, -40 - Math.random() * 20);
  z.userData = { speed: 0.08 + Math.random() * 0.06, hp: 1 };
  scene.add(z);
  zombies.push(z);
}

function spawnObstacle() {
  const o = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 1.2), obstacleMat);
  o.position.set((Math.random() - 0.5) * 6, 0.4, -50 - Math.random() * 30);
  scene.add(o);
  obstacles.push(o);
}

setInterval(() => { if (!gameOver) spawnZombie(); }, 800);
setInterval(() => { if (!gameOver) spawnObstacle(); }, 2200);

let touchLeft = false, touchRight = false, touchShoot = false;
let lastShot = 0;

function shoot() {
  const now = Date.now();
  if (now - lastShot < 150) return;
  lastShot = now;
  const b = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  b.position.set(playerX, 1.2, 2);
  b.userData = { speed: 0.6 };
  scene.add(b);
  bullets.push(b);
}

// Controls
window.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a') touchLeft = true;
  if (e.key === 'ArrowRight' || e.key === 'd') touchRight = true;
  if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); touchShoot = true; }
});
window.addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a') touchLeft = false;
  if (e.key === 'ArrowRight' || e.key === 'd') touchRight = false;
  if (e.key === ' ' || e.key === 'ArrowUp') touchShoot = false;
});

renderer.domElement.addEventListener('touchstart', e => {
  e.preventDefault();
  if (gameOver) { restart(); return; }
  const t = e.touches[0];
  if (t.clientY > window.innerHeight * 0.6) touchShoot = true;
  else if (t.clientX < window.innerWidth / 2) touchLeft = true;
  else touchRight = true;
}, { passive: false });

renderer.domElement.addEventListener('touchend', () => {
  touchLeft = false;
  touchRight = false;
  touchShoot = false;
});

function restart() {
  gameOver = false;
  fuel = 100; score = 0; distance = 0; playerX = 0;
  latched = [];
  zombies.forEach(z => scene.remove(z));
  obstacles.forEach(o => scene.remove(o));
  bullets.forEach(b => scene.remove(b));
  zombies = []; obstacles = []; bullets = [];
  document.getElementById('gameover').style.display = 'none';
}

function updateUI() {
  document.getElementById('fuel').textContent = Math.floor(fuel);
  document.getElementById('score').textContent = Math.floor(score);
  document.getElementById('miles').textContent = Math.floor(distance);
  document.getElementById('latched').textContent = latched.length;
}

function animate() {
  requestAnimationFrame(animate);
  if (gameOver) {
    renderer.render(scene, camera);
    return;
  }

  // Move world toward camera (endless road feel)
  road.position.z += speed * 2;
  if (road.position.z > 0) road.position.z = -100;

  distance += speed * 0.5;
  score += 0.05;
  fuel -= 0.012;
  if (fuel <= 0) endGame();

  // Steering
  if (touchLeft) playerX -= 0.08;
  if (touchRight) playerX += 0.08;
  playerX = Math.max(-3.5, Math.min(3.5, playerX));
  carGroup.position.x = playerX;

  if (touchShoot) shoot();

  // Bullets
  bullets.forEach((b, i) => {
    b.position.z -= b.userData.speed;
    if (b.position.z < -60) {
      scene.remove(b);
      bullets.splice(i, 1);
    }
  });

  // Zombies
  zombies.forEach((z, i) => {
    z.position.z += z.userData.speed * 3;
    // Latch
    if (Math.abs(z.position.x - playerX) < 1.2 && z.position.z > -2 && z.position.z < 3 && latched.length < 3) {
      latched.push({ side: z.position.x < playerX ? -1 : 1 });
      scene.remove(z);
      zombies.splice(i, 1);
      return;
    }
    // Bullet hit
    bullets.forEach((b, bi) => {
      if (b.position.distanceTo(z.position) < 1) {
        scene.remove(z);
        scene.remove(b);
        zombies.splice(i, 1);
        bullets.splice(bi, 1);
        score += 15;
      }
    });
    if (z.position.z > 10) {
      scene.remove(z);
      zombies.splice(i, 1);
    }
  });

  // Obstacles
  obstacles.forEach((o, i) => {
    o.position.z += speed * 2;
    if (Math.abs(o.position.x - playerX) < 1.4 && o.position.z > -1 && o.position.z < 2) {
      if (latched.length > 0) {
        latched.shift();
        score += 30;
        scene.remove(o);
        obstacles.splice(i, 1);
      } else {
        endGame();
      }
    }
    if (o.position.z > 8) {
      scene.remove(o);
      obstacles.splice(i, 1);
    }
  });

  if (latched.length >= 3) endGame();

  updateUI();
  renderer.render(scene, camera);
}

function endGame() {
  gameOver = true;
  document.getElementById('finalscore').textContent = `Score: ${Math.floor(score)}  |  ${Math.floor(distance)} miles`;
  document.getElementById('gameover').style.display = 'flex';
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
