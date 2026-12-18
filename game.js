import * as THREE from 'three';

const canvas = document.querySelector('#game-canvas');
const startScreen = document.querySelector('#start-screen');
const hud = document.querySelector('#hud');
const pauseScreen = document.querySelector('#pause-screen');
const resultScreen = document.querySelector('#result-screen');
const playerScoreEl = document.querySelector('#player-score');
const aiScoreEl = document.querySelector('#ai-score');
const rallyEl = document.querySelector('#rally-count');
const messageEl = document.querySelector('#game-message');
const statusLabel = document.querySelector('#status-label');
const statusDot = document.querySelector('#status-dot');
const difficultyLabel = document.querySelector('#difficulty-label');

const TABLE_W = 2.74;
const TABLE_L = 1.525;
const TABLE_TOP = .76;
const NET_Z = 0;
const NET_TOP = 1.12;
const PADDLE_Z = 1.15;
const BALL_RADIUS = .055;
const WIN_SCORE = 7;
const difficulties = {
  rookie: { label: 'ROOKIE', speed: 2.4, reaction: .22, error: .17 },
  pro: { label: 'PRO', speed: 3.5, reaction: .13, error: .09 },
  elite: { label: 'ELITE', speed: 4.25, reaction: .075, error: .035 }
};

let difficulty = 'rookie';
let gameState = 'menu';
let playerScore = 0;
let aiScore = 0;
let rally = 0;
let server = 'player';
let playerX = 0;
let playerY = 1.08;
let aiX = 0;
let aiY = 1.08;
let pointerActive = false;
let soundOn = true;
let audioContext;
let lastTime = performance.now();
let aiThink = 0;
let shake = 0;

const ball = { position: new THREE.Vector3(), velocity: new THREE.Vector3(), previousZ: 0, previousY: 0 };

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07111f);
scene.fog = new THREE.Fog(0x07111f, 7, 18);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .1, 100);
camera.position.set(0, 3.35, 5.25);
camera.lookAt(0, .55, 0);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const colors = { cyan: 0x67e7ff, pink: 0xff5e98, table: 0x102d49, dark: 0x061323, white: 0xe8f4ff, floor: 0x081827 };
const ambient = new THREE.HemisphereLight(0x9bdcff, 0x07101c, 1.8);
scene.add(ambient);
const keyLight = new THREE.DirectionalLight(0xd5f3ff, 3.1);
keyLight.position.set(-3, 7, 4);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1536, 1536);
keyLight.shadow.camera.left = -5; keyLight.shadow.camera.right = 5; keyLight.shadow.camera.top = 5; keyLight.shadow.camera.bottom = -5;
scene.add(keyLight);
const pinkLight = new THREE.PointLight(colors.pink, 12, 7, 2);
pinkLight.position.set(3, 2.7, -2.5);
scene.add(pinkLight);
const cyanLight = new THREE.PointLight(colors.cyan, 10, 7, 2);
cyanLight.position.set(-3, 2.3, 2.5);
scene.add(cyanLight);

const arena = new THREE.Group();
scene.add(arena);
const meshes = {};

function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: options.roughness ?? .45, metalness: options.metalness ?? .08, emissive: options.emissive ?? 0x000000, emissiveIntensity: options.emissiveIntensity ?? 0 });
}
function box(name, size, position, mat, parent = arena) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildArena() {
  const floorMat = material(colors.floor, { roughness: .78 });
  box('floor', [13, .08, 11], [0, -.04, 0], floorMat);
  const floorLines = material(0x16304a, { emissive: 0x0d263d, emissiveIntensity: .4 });
  for (const z of [-4, -2, 2, 4]) box('floor-line', [12, .012, .008], [0, .005, z], floorLines);
  for (const x of [-5, -3, 3, 5]) box('floor-line', [.008, .012, 10], [x, .006, 0], floorLines);

  const tableMat = material(colors.table, { roughness: .26, metalness: .22, emissive: 0x061629, emissiveIntensity: .5 });
  const edgeMat = material(0x236181, { roughness: .32, metalness: .45, emissive: 0x0a526f, emissiveIntensity: .3 });
  box('table-top', [TABLE_W, .09, TABLE_L], [0, TABLE_TOP, 0], tableMat);
  box('table-edge-front', [TABLE_W + .025, .035, .025], [0, TABLE_TOP + .04, TABLE_L / 2], edgeMat);
  box('table-edge-back', [TABLE_W + .025, .035, .025], [0, TABLE_TOP + .04, -TABLE_L / 2], edgeMat);
  box('table-edge-left', [.025, .035, TABLE_L], [-TABLE_W / 2, TABLE_TOP + .04, 0], edgeMat);
  box('table-edge-right', [.025, .035, TABLE_L], [TABLE_W / 2, TABLE_TOP + .04, 0], edgeMat);
  const lineMat = material(0xe2f7ff, { roughness: .35, emissive: 0x23516a, emissiveIntensity: .4 });
  box('center-line', [.012, .012, TABLE_L], [0, TABLE_TOP + .053, 0], lineMat);
  box('end-line-front', [TABLE_W - .04, .012, .012], [0, TABLE_TOP + .053, TABLE_L / 2 - .04], lineMat);
  box('end-line-back', [TABLE_W - .04, .012, .012], [0, TABLE_TOP + .053, -TABLE_L / 2 + .04], lineMat);
  const legMat = material(0x0a1c2c, { metalness: .65, roughness: .3 });
  for (const x of [-.92, .92]) for (const z of [-.48, .48]) {
    box('table-leg', [.09, .72, .09], [x, .38, z], legMat);
    box('table-foot', [.35, .035, .12], [x, .035, z], edgeMat);
  }
  const netMat = new THREE.MeshStandardMaterial({ color: 0x9bdff1, transparent: true, opacity: .22, side: THREE.DoubleSide, emissive: 0x16485c, emissiveIntensity: .6 });
  box('net', [TABLE_W + .06, .37, .018], [0, TABLE_TOP + .185, NET_Z], netMat);
  const postMat = material(colors.cyan, { metalness: .65, emissive: colors.cyan, emissiveIntensity: 1.2 });
  for (const x of [-TABLE_W / 2 - .035, TABLE_W / 2 + .035]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .45, 12), postMat);
    post.position.set(x, TABLE_TOP + .21, 0); post.castShadow = true; arena.add(post);
  }
  const netTop = box('net-top', [TABLE_W + .1, .022, .025], [0, TABLE_TOP + .39, 0], postMat);
  netTop.material.emissiveIntensity = 1.3;

  const wallMat = new THREE.MeshBasicMaterial({ color: 0x0a2439, transparent: true, opacity: .45 });
  box('backdrop', [10, 5.5, .06], [0, 2.2, -4.4], wallMat);
  const ringMat = new THREE.MeshBasicMaterial({ color: colors.pink, transparent: true, opacity: .32 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.25, .014, 8, 64), ringMat);
  ring.position.set(0, 2.55, -4.32); ring.rotation.x = Math.PI / 2; arena.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.75, .008, 8, 64), new THREE.MeshBasicMaterial({ color: colors.cyan, transparent: true, opacity: .28 }));
  ring2.position.set(0, 2.55, -4.3); ring2.rotation.x = Math.PI / 2; arena.add(ring2);
}

function createPaddle(color, z, name) {
  const group = new THREE.Group();
  group.name = name;
  const faceMat = material(color, { roughness: .34, metalness: .12, emissive: color, emissiveIntensity: .38 });
  const darkMat = material(0x091728, { roughness: .38, metalness: .35 });
  const face = new THREE.Mesh(new THREE.CylinderGeometry(.235, .235, .055, 32), faceMat);
  face.rotation.x = Math.PI / 2;
  face.castShadow = true;
  group.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.235, .014, 8, 32), faceMat);
  rim.rotation.x = Math.PI / 2; group.add(rim);
  const handle = box('paddle-handle', [.075, .26, .07], [0, -.27, 0], darkMat, group);
  handle.rotation.z = -.1;
  group.position.set(0, 1.08, z);
  arena.add(group);
  return group;
}

buildArena();
const playerPaddle = createPaddle(colors.cyan, PADDLE_Z, 'player-paddle');
const aiPaddle = createPaddle(colors.pink, -PADDLE_Z, 'ai-paddle');
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_RADIUS, 20, 20), material(0xf7fbff, { roughness: .15, emissive: 0x8edfff, emissiveIntensity: 1.25 }));
ballMesh.castShadow = true;
arena.add(ballMesh);
const ballGlow = new THREE.PointLight(colors.cyan, 1.8, 1.2, 2);
ballMesh.add(ballGlow);
const trail = [];
for (let i = 0; i < 8; i++) {
  const dot = new THREE.Mesh(new THREE.SphereGeometry(BALL_RADIUS * (.58 - i * .045), 8, 8), new THREE.MeshBasicMaterial({ color: colors.cyan, transparent: true, opacity: .2 - i * .021 }));
  arena.add(dot); trail.push(dot);
}

function setBall(x, y, z) {
  ball.position.set(x, y, z);
  ball.previousZ = z;
  ball.previousY = y;
  ballMesh.position.copy(ball.position);
  trail.forEach(dot => dot.position.copy(ball.position));
}
function updatePaddles() {
  playerPaddle.position.x = playerX;
  playerPaddle.position.y = playerY;
  aiPaddle.position.x = aiX;
  aiPaddle.position.y = aiY;
}
function setMessage(text) { messageEl.textContent = text; }
function setStatus(text, color = colors.cyan) {
  statusLabel.textContent = text;
  statusDot.style.background = `#${color.toString(16).padStart(6, '0')}`;
  statusDot.style.boxShadow = `0 0 10px #${color.toString(16).padStart(6, '0')}`;
}
function syncScore() {
  playerScoreEl.textContent = playerScore;
  aiScoreEl.textContent = aiScore;
  rallyEl.textContent = `RALLY ${String(rally).padStart(2, '0')}`;
}
function setServe() {
  gameState = 'serve';
  server = 'player';
  playerX = THREE.MathUtils.clamp(playerX, -1.08, 1.08);
  playerY = THREE.MathUtils.clamp(playerY, .95, 1.42);
  setBall(playerX * .32, playerY + .1, .91);
  setMessage('Servis için dokun veya SPACE\'e bas');
  setStatus('SERVİS', colors.cyan);
  updatePaddles();
}
function serve() {
  if (gameState !== 'serve') return;
  initAudio();
  gameState = 'rally';
  rally++;
  const aim = THREE.MathUtils.clamp(playerX * .55 + (Math.random() - .5) * .25, -1.08, 1.08);
  ball.velocity.set((aim - ball.position.x) * .9, 3.5, -4.4);
  setMessage('Ritmi yakala');
  setStatus('RALLY', colors.cyan);
  playTone('serve');
}
function startMatch() {
  startScreen.classList.remove('visible');
  resultScreen.classList.remove('visible');
  pauseScreen.classList.remove('visible');
  hud.classList.add('visible');
  playerScore = 0; aiScore = 0; rally = 0; playerX = 0; playerY = 1.08; aiX = 0; aiY = 1.08;
  syncScore();
  setServe();
}
function endMatch(winner) {
  gameState = 'result';
  document.querySelector('#result-kicker').textContent = winner === 'player' ? 'MATCH COMPLETE / VICTORY' : 'MATCH COMPLETE / DEFEAT';
  document.querySelector('#result-title').textContent = winner === 'player' ? 'Kazandın!' : 'Rövanş zamanı.';
  document.querySelector('#result-subtitle').textContent = winner === 'player' ? 'Masanın ritmi sende.' : 'Bir sonraki rally senin olabilir.';
  document.querySelector('#final-player-score').textContent = playerScore;
  document.querySelector('#final-ai-score').textContent = aiScore;
  resultScreen.classList.add('visible');
  setStatus('BİTTİ', winner === 'player' ? colors.cyan : colors.pink);
  setMessage(winner === 'player' ? 'Mükemmel maç.' : 'Rakip bu kez hızlıydı.');
  playTone(winner === 'player' ? 'win' : 'lose');
}
function point(winner) {
  if (gameState !== 'rally') return;
  gameState = 'point';
  if (winner === 'player') playerScore++; else aiScore++;
  syncScore();
  shake = .15;
  playTone(winner === 'player' ? 'point' : 'error');
  if (playerScore >= WIN_SCORE || aiScore >= WIN_SCORE) {
    endMatch(playerScore >= WIN_SCORE ? 'player' : 'ai');
    return;
  }
  setMessage(winner === 'player' ? 'Sayı senin! Servis sende.' : 'Sayı rakibin. Servis sende.');
  setTimeout(() => { if (gameState === 'point') setServe(); }, 850);
}
function hitPaddle(side) {
  const isPlayer = side === 'player';
  const paddleX = isPlayer ? playerX : aiX;
  const paddleY = isPlayer ? playerY : aiY;
  const distanceX = Math.abs(ball.position.x - paddleX);
  const distanceY = Math.abs(ball.position.y - paddleY);
  if (distanceX > .28 || distanceY > .29) return false;
  ball.position.z = isPlayer ? PADDLE_Z - .035 : -PADDLE_Z + .035;
  const direction = isPlayer ? -1 : 1;
  const outgoingSpeed = Math.min(5.7, Math.max(4.15, Math.abs(ball.velocity.z) + .14));
  const offsetX = ball.position.x - paddleX;
  const offsetY = ball.position.y - paddleY;
  ball.velocity.z = direction * outgoingSpeed;
  ball.velocity.x = THREE.MathUtils.clamp(offsetX * 3.8 + (isPlayer ? playerX * .15 : 0), -3.25, 3.25);
  ball.velocity.y = THREE.MathUtils.clamp(2.75 + offsetY * 3.5, 1.7, 4.25);
  rally++;
  syncScore();
  playTone('hit');
  return true;
}
function updateAI(dt) {
  const config = difficulties[difficulty];
  aiThink -= dt;
  if (aiThink <= 0) {
    aiThink = config.reaction;
    let targetX = 0;
    let targetY = 1.08;
    if (ball.velocity.z < 0 || ball.position.z < -.15) {
      targetX = ball.position.x + ball.velocity.x * .16;
      targetY = ball.position.y + ball.velocity.y * .07;
    }
    const error = (Math.random() - .5) * config.error;
    aiX = THREE.MathUtils.clamp(targetX + error, -1.08, 1.08);
    aiY = THREE.MathUtils.clamp(targetY, .94, 1.42);
  }
  const follow = 1 - Math.exp(-config.speed * dt);
  aiPaddle.position.x = THREE.MathUtils.lerp(aiPaddle.position.x, aiX, follow);
  aiPaddle.position.y = THREE.MathUtils.lerp(aiPaddle.position.y, aiY, follow);
}
function updateBall(dt) {
  ball.previousZ = ball.position.z;
  ball.previousY = ball.position.y;
  ball.velocity.y -= 7.4 * dt;
  ball.position.addScaledVector(ball.velocity, dt);

  if (ball.previousZ > 0 && ball.position.z <= 0 || ball.previousZ < 0 && ball.position.z >= 0) {
    if (ball.position.y < NET_TOP - BALL_RADIUS * .2) {
      point(ball.velocity.z < 0 ? 'ai' : 'player');
      return;
    }
  }
  const tableTop = TABLE_TOP + BALL_RADIUS;
  if (ball.previousY > tableTop && ball.position.y <= tableTop && Math.abs(ball.position.x) <= TABLE_W / 2 && Math.abs(ball.position.z) <= TABLE_L / 2) {
    ball.position.y = tableTop;
    ball.velocity.y = Math.abs(ball.velocity.y) * .84;
    ball.velocity.x *= .98;
    playTone('bounce');
  }
  if (ball.velocity.z > 0 && ball.previousZ < PADDLE_Z && ball.position.z >= PADDLE_Z) {
    if (!hitPaddle('player')) point('ai');
  } else if (ball.velocity.z < 0 && ball.previousZ > -PADDLE_Z && ball.position.z <= -PADDLE_Z) {
    if (!hitPaddle('ai')) point('player');
  }
  if (ball.position.z > 1.75) point('ai');
  if (ball.position.z < -1.75) point('player');
  if (ball.position.y < -.65) point(ball.velocity.z > 0 ? 'ai' : 'player');
}
function updateVisualBall() {
  ballMesh.position.copy(ball.position);
  ballMesh.rotation.x += .08;
  ballMesh.rotation.z += .05;
  trail.forEach((dot, index) => {
    const previous = trail[index - 1] || ballMesh;
    dot.position.lerp(previous.position, .45);
  });
}
function updateCamera(dt) {
  const idleX = Math.sin(performance.now() * .00025) * .035;
  const targetX = (gameState === 'rally' ? ball.position.x * .045 : idleX);
  camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 1 - Math.exp(-2.2 * dt));
  camera.lookAt(0, .55, 0);
  if (shake > 0) {
    shake -= dt;
    camera.position.y = 3.35 + Math.sin(shake * 80) * shake * .08;
  } else camera.position.y = THREE.MathUtils.lerp(camera.position.y, 3.35, .08);
}
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, .035);
  lastTime = now;
  if (gameState === 'rally') {
    updateAI(dt);
    updateBall(dt);
    updateVisualBall();
  } else if (gameState === 'serve') {
    setBall(playerX * .32, playerY + .1 + Math.sin(now * .004) * .015, .91);
    updateVisualBall();
  }
  updatePaddles();
  updateCamera(dt);
  renderer.render(scene, camera);
}

function handlePointer(clientX, clientY) {
  const x = (clientX / innerWidth) * 2 - 1;
  const y = 1 - (clientY / innerHeight) * 2;
  playerX = THREE.MathUtils.clamp(x * 1.42, -1.08, 1.08);
  playerY = THREE.MathUtils.clamp(.98 + (y + .3) * .32, .91, 1.43);
  pointerActive = true;
}
function initAudio() {
  if (!soundOn) return;
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === 'suspended') audioContext.resume();
}
function playTone(kind) {
  if (!soundOn) return;
  initAudio();
  if (!audioContext) return;
  const settings = { hit: [180, .045, 'triangle'], bounce: [310, .035, 'sine'], serve: [420, .1, 'sine'], point: [540, .13, 'triangle'], error: [110, .14, 'sawtooth'], win: [740, .22, 'sine'], lose: [95, .22, 'sawtooth'] }[kind];
  if (!settings) return;
  const [frequency, duration, wave] = settings;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = wave; oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(frequency * (kind === 'error' || kind === 'lose' ? .65 : 1.35), audioContext.currentTime + duration);
  gain.gain.setValueAtTime(.0001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(.09, audioContext.currentTime + .008);
  gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + duration);
  oscillator.connect(gain).connect(audioContext.destination); oscillator.start(); oscillator.stop(audioContext.currentTime + duration + .02);
}

canvas.addEventListener('pointermove', event => handlePointer(event.clientX, event.clientY));
canvas.addEventListener('pointerdown', event => { handlePointer(event.clientX, event.clientY); if (gameState === 'serve') serve(); });
document.querySelector('#play-button').addEventListener('click', startMatch);
document.querySelectorAll('.difficulty-button').forEach(button => button.addEventListener('click', () => {
  difficulty = button.dataset.difficulty;
  difficultyLabel.textContent = difficulties[difficulty].label;
  document.querySelectorAll('.difficulty-button').forEach(item => item.classList.toggle('active', item === button));
}));
document.querySelector('#mobile-serve').addEventListener('click', serve);
document.querySelector('#pause-button').addEventListener('click', () => {
  if (gameState === 'paused') { gameState = 'rally'; pauseScreen.classList.remove('visible'); setStatus('RALLY', colors.cyan); return; }
  if (gameState === 'rally' || gameState === 'serve') { gameState = 'paused'; pauseScreen.classList.add('visible'); setStatus('DURAKLADI', colors.pink); }
});
document.querySelector('#resume-button').addEventListener('click', () => { gameState = 'rally'; pauseScreen.classList.remove('visible'); setStatus('RALLY', colors.cyan); });
document.querySelector('#restart-button').addEventListener('click', startMatch);
document.querySelector('#again-button').addEventListener('click', startMatch);
document.querySelector('#menu-button').addEventListener('click', () => { resultScreen.classList.remove('visible'); hud.classList.remove('visible'); startScreen.classList.add('visible'); gameState = 'menu'; });
document.querySelector('#sound-button').addEventListener('click', event => { soundOn = !soundOn; event.currentTarget.textContent = soundOn ? '◖' : '⊘'; if (soundOn) initAudio(); });
window.addEventListener('keydown', event => {
  if (event.code === 'Space') { event.preventDefault(); if (gameState === 'serve') serve(); else if (gameState === 'paused') document.querySelector('#resume-button').click(); }
  if (event.code === 'Escape' && (gameState === 'rally' || gameState === 'serve' || gameState === 'paused')) document.querySelector('#pause-button').click();
});
window.addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8)); });

setBall(0, 1.18, .91);
updatePaddles();
syncScore();
requestAnimationFrame(animate);
