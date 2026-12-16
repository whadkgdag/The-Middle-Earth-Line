// 中土战线 · 3D 棋子原型
// GLB 低模 + Three.js + 基础贴图 + 简单动画
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const COLS = 6, ROWS = 3, TILE = 1.28;
const PLAYER_ROWS = [1, 2];   // 靠近相机两行是己方

// ---------------- 单位配置 ----------------
const UNIT_TYPES = {
  archer: {
    name: '林语弓手', faction: '林语精灵', color: '#7fbf7a', cost: 2,
    hp: 78, atk: 14, aspd: 0.9, armor: 1,
    skill: '穿林箭：每第 3 次攻击附带 30% 额外伤害，优先打最远的敌人。'
  },
  guard: {
    name: '铁炉守备', faction: '铁炉矮人', color: '#c8a97a', cost: 3,
    hp: 165, atk: 9, aspd: 0.65, armor: 6,
    skill: '立盾：开战前 2 回合护甲 +4，被远程攻击时只受一半伤害。'
  },
  ranger: {
    name: '灰袍游侠', faction: '灰袍游侠', color: '#8fa3bf', cost: 3,
    hp: 105, atk: 17, aspd: 1.0, armor: 2,
    skill: '疾行斩：击杀单位后立刻再行动一次，暴击率 +10%。'
  },
  orc: {
    name: '荒原兽人', faction: '荒原兽人', color: '#b98a5e', cost: 0,
    hp: 120, atk: 12, aspd: 0.75, armor: 3,
    skill: '嗜血：每损失 20% 生命，攻击力 +10%。'
  }
};

// ---------------- 场景 ----------------
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1017);
scene.fog = new THREE.Fog(0x0a1017, 14, 30);

const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 8.6, 9.6);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.35, 0.3);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 5;
controls.maxDistance = 18;
controls.maxPolarAngle = Math.PI * 0.46;
controls.update();

// ---------------- 灯光 ----------------
scene.add(new THREE.HemisphereLight(0x9fc4e8, 0x2a2f38, 1.25));
const key = new THREE.DirectionalLight(0xffe6c0, 3.1);
key.position.set(5.5, 9, 5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -9; key.shadow.camera.right = 9;
key.shadow.camera.top = 9; key.shadow.camera.bottom = -9;
key.shadow.bias = -0.0008;
scene.add(key);
const rim = new THREE.DirectionalLight(0x6f8fbf, 0.7);
rim.position.set(-6, 4, -6);
scene.add(rim);

// ---------------- 程序化贴图 ----------------
function stoneTexture(hex, rough) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = hex; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const a = Math.random() * 0.1;
    g.fillStyle = `rgba(${Math.random() > .5 ? 255 : 0},${Math.random() > .5 ? 255 : 0},255,${a * rough})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, Math.random() * 3 + 1, Math.random() * 3 + 1);
  }
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(0,0,0,${Math.random() * 0.08})`;
    g.lineWidth = 1;
    g.beginPath();
    let x = Math.random() * 256, y = Math.random() * 256;
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += Math.random() * 40 - 20; y += Math.random() * 40 - 20; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// ---------------- 棋盘 ----------------
const boardGroup = new THREE.Group();
scene.add(boardGroup);

const W = COLS * TILE, D = ROWS * TILE;
const slabTex = stoneTexture('#20293a', 1.2);
slabTex.repeat.set(3, 2);
const slab = new THREE.Mesh(
  new THREE.BoxGeometry(W + 0.9, 0.5, D + 0.9),
  new THREE.MeshStandardMaterial({ color: 0x2a3345, map: slabTex, roughness: 0.95, metalness: 0.05 })
);
slab.position.y = -0.31;
slab.receiveShadow = true;
boardGroup.add(slab);

const rimMesh = new THREE.Mesh(
  new THREE.BoxGeometry(W + 1.1, 0.16, D + 1.1),
  new THREE.MeshStandardMaterial({ color: 0x4a3f30, roughness: 0.8, metalness: 0.25 })
);
rimMesh.position.y = -0.58;
rimMesh.receiveShadow = true;
boardGroup.add(rimMesh);

const pedTex = stoneTexture('#4a5568', 1.1);
const tileGeo = new THREE.BoxGeometry(TILE * 0.94, 0.1, TILE * 0.94);
const tileTex = stoneTexture('#38465c', 0.9);
tileTex.repeat.set(1, 1);
const tiles = [];
function tilePos(r, c) {
  return new THREE.Vector3((c - (COLS - 1) / 2) * TILE, 0, (r - (ROWS - 1) / 2) * TILE);
}
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const isPlayer = PLAYER_ROWS.includes(r);
    const mat = new THREE.MeshStandardMaterial({
      color: isPlayer ? 0x5d7a68 : 0x7a5a4e,
      map: tileTex,
      roughness: 0.9,
      metalness: 0.1,
      emissive: 0x000000
    });
    const m = new THREE.Mesh(tileGeo, mat);
    m.position.copy(tilePos(r, c));
    m.position.y = -0.05;
    m.receiveShadow = true;
    m.userData = { r, c, kind: 'tile' };
    boardGroup.add(m);
    tiles.push(m);
  }
}

// ---------------- 棋子 ----------------
const loader = new GLTFLoader();
const protos = {};
const pieces = [];
let selected = null;

function loadModels() {
  const list = Object.keys(UNIT_TYPES);
  return Promise.all(list.map(k => new Promise((res) => {
    loader.load(`./assets/${k}.glb`, (gltf) => {
      const root = gltf.scene;
      root.traverse(o => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.material) { o.material.flatShading = true; o.material.needsUpdate = true; if (o.material.map) o.material.map.anisotropy = 4; }
        }
      });
      protos[k] = root;
      res();
    }, undefined, (e) => { console.error('加载失败', k, e); res(); });
  })));
}

function nameSprite(text, hex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(8,14,20,.72)';
  g.roundRect ? g.roundRect(6, 12, 244, 40, 10) : g.rect(6, 12, 244, 40);
  g.fill();
  g.strokeStyle = hex; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#e8f1fa';
  g.font = 'bold 26px "Microsoft YaHei", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 33);
  const t = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(0.74, 0.185, 1);
  s.position.y = 1.66;
  return s;
}

function addPiece(type, r, c) {
  const cfg = UNIT_TYPES[type];
  const group = new THREE.Group();
  group.position.copy(tilePos(r, c));

  // 通用底座（按阵营着色），棋子模型本身不再带底座
  const pedMat = new THREE.MeshStandardMaterial({
    color: 0x6a7789,
    roughness: 0.8, metalness: 0.15
  });
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.325, 0.16, 30, 1), pedMat);
  ped.position.y = 0.02;
  ped.castShadow = true;
  ped.receiveShadow = true;
  group.add(ped);

  const body = new THREE.Group();
  body.position.y = 0.10;
  group.add(body);

  const proto = protos[type];
  if (proto) {
    const mesh = proto.clone(true);
    mesh.traverse(o => { if (o.isMesh) o.material = o.material.clone(); });
    body.add(mesh);
  } else {
    const fallback = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.9, 0.4),
      new THREE.MeshStandardMaterial({ color: cfg.color })
    );
    fallback.position.y = 0.45;
    fallback.castShadow = true;
    body.add(fallback);
  }

  // 阵营光环
  const ringMat = new THREE.MeshBasicMaterial({
    color: PLAYER_ROWS.includes(r) ? 0x7fd08a : 0xd07060,
    transparent: true, opacity: 0.55, side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.315, 0.365, 44), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.012;
  group.add(ring);

  // 选中框
  const sel = new THREE.Mesh(
    new THREE.RingGeometry(0.40, 0.47, 48),
    new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
  );
  sel.rotation.x = -Math.PI / 2;
  sel.position.y = 0.02;
  sel.visible = false;
  group.add(sel);

  // 血条（挂在组上，每帧朝向相机）
  const bar = new THREE.Group();
  bar.position.set(0, 1.42, 0);
  const barBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.078),
    new THREE.MeshBasicMaterial({ color: 0x14202c, transparent: true, opacity: 0.92 })
  );
  bar.add(barBg);
  const barFg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.045),
    new THREE.MeshBasicMaterial({ color: 0x6cc07a })
  );
  barFg.position.z = 0.002;
  bar.add(barFg);
  group.add(bar);

  const label = nameSprite(cfg.name, cfg.color);
  group.add(label);

  scene.add(group);

  const piece = {
    type, group, body, ring, sel, bar, barFg, label,
    hp: cfg.hp, maxHp: cfg.hp, team: PLAYER_ROWS.includes(r) ? 'player' : 'enemy',
    cell: { r, c }, anim: null, phase: Math.random() * 6.28, baseY: 0
  };
  group.traverse(o => { o.userData.piece = piece; });
  pieces.push(piece);
  return piece;
}

function refreshBar(p) {
  const k = Math.max(0, p.hp / p.maxHp);
  p.barFg.scale.x = k;
  p.barFg.position.x = -0.38 * (1 - k);
  p.barFg.material.color.setHex(k > 0.5 ? 0x6cc07a : k > 0.25 ? 0xd8b46a : 0xd07060);
}

// ---------------- 打击特效 ----------------
const fxList = [];
function slashFX(p) {
  const g = new THREE.RingGeometry(0.26, 0.46, 26, 1, Math.PI * 0.15, Math.PI * 0.9);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    color: 0xffd88a, transparent: true, opacity: 0.95,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  const dir = p.team === 'player' ? -1 : 1;
  m.position.copy(p.group.position).add(new THREE.Vector3(0, 0.62, dir * 0.55));
  m.rotation.y = dir > 0 ? Math.PI : 0;
  m.scale.setScalar(0.7);
  scene.add(m);
  fxList.push({ mesh: m, t: 0, dur: 0.32 });
}

function stepFX(dt) {
  for (let i = fxList.length - 1; i >= 0; i--) {
    const f = fxList[i];
    f.t += dt;
    const k = f.t / f.dur;
    f.mesh.scale.setScalar(0.7 + k * 0.9);
    f.mesh.material.opacity = 0.95 * (1 - k);
    f.mesh.rotation.z = -0.6 + k * 1.2;
    if (k >= 1) { scene.remove(f.mesh); fxList.splice(i, 1); }
  }
}

// ---------------- 动画 ----------------
function play(p, type) {
  if (type === 'attack') slashFX(p);
  p.anim = { type, t: 0, dur: type === 'attack' ? 0.62 : type === 'hurt' ? 0.4 : 1.0 };
  if (type === 'attack') {
    const dir = p.team === 'player' ? -1 : 1;
    p.body.position.z = 0;
  }
}

function stepAnim(p, dt) {
  const a = p.anim;
  if (!a) return;
  a.t += dt;
  const k = Math.min(1, a.t / a.dur);
  const dir = p.team === 'player' ? -1 : 1;

  if (a.type === 'attack') {
    const punch = Math.sin(k * Math.PI);
    p.body.position.z = dir * punch * 0.42;
    p.body.rotation.y = THREE.MathUtils.lerp(0, dir * -0.45, punch);
    p.body.rotation.z = Math.sin(k * Math.PI * 2) * 0.08;
  } else if (a.type === 'hurt') {
    p.body.position.x = Math.sin(k * Math.PI * 8) * 0.06 * (1 - k);
    p.body.rotation.z = Math.sin(k * Math.PI * 6) * 0.09 * (1 - k);
    p.body.position.y = 0;
  } else if (a.type === 'die') {
    p.body.rotation.z = THREE.MathUtils.lerp(0, 1.45, k);
    p.body.position.y = -k * 0.34;
    p.barFg.visible = false;
    p.label.material.opacity = 1 - k;
  }
  if (k >= 1) {
    if (a.type === 'hurt') { p.body.position.x = 0; p.body.rotation.z = 0; }
    if (a.type === 'attack') { p.body.position.z = 0; p.body.rotation.y = 0; p.body.rotation.z = 0; }
    p.anim = null;
  }
}

// ---------------- 选中与移动 ----------------
const markers = [];
function clearMarkers() {
  markers.forEach(m => scene.remove(m));
  markers.length = 0;
}
function showMarkers(p) {
  clearMarkers();
  PLAYER_ROWS.forEach(r => {
    for (let c = 0; c < COLS; c++) {
      if (occupied(r, c)) continue;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(TILE * 0.64, TILE * 0.64),
        new THREE.MeshBasicMaterial({ color: 0x7fd08a, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.copy(tilePos(r, c)).setY(0.06);
      m.userData = { kind: 'marker', r, c };
      scene.add(m);
      markers.push(m);
    }
  });
}
function occupied(r, c) {
  return pieces.some(p => p.cell.r === r && p.cell.c === c && p.hp > 0);
}

function selectPiece(p) {
  selected = p;
  pieces.forEach(q => q.sel.visible = false);
  if (p) { p.sel.visible = true; showMarkers(p); } else clearMarkers();
  renderDetail(p);
}

// ---------------- UI ----------------
const shopEl = document.getElementById('shop');
Object.entries(UNIT_TYPES).forEach(([key, cfg]) => {
  if (key === 'orc') return;
  const d = document.createElement('div');
  d.className = 'unit';
  d.innerHTML = `<span class="dot" style="background:${cfg.color}"></span>
    <span class="n">${cfg.name}</span><span class="c">${cfg.cost} 金</span>`;
  d.onclick = () => recruit(key);
  shopEl.appendChild(d);
});

const elf = (id) => document.getElementById(id);
function updateHud() {
  const mine = pieces.filter(p => p.team === 'player' && p.hp > 0).length;
  elf('s-count').textContent = `${mine}/12`;
  elf('s-gold').textContent = gold;
}

let gold = 8, turn = 1, wave = 1;

function recruit(type) {
  const cfg = UNIT_TYPES[type];
  if (gold < cfg.cost) { flashHint('金币不够，先打一仗'); return; }
  let spot = null;
  for (const r of [2, 1]) {
    for (let c = 0; c < COLS; c++) if (!occupied(r, c)) { spot = { r, c }; break; }
    if (spot) break;
  }
  if (!spot) { flashHint('己方半场满了'); return; }
  gold -= cfg.cost;
  const p = addPiece(type, spot.r, spot.c);
  p.body.position.y = 1.6;
  p.spawnT = 0;
  selectPiece(p);
  updateHud();
}

function renderDetail(p) {
  const box = elf('detail');
  if (!p) { box.className = 'empty'; box.textContent = '点一颗棋子查看属性、贴图与动画'; return; }
  const cfg = UNIT_TYPES[p.type];
  box.className = '';
  box.innerHTML = `
    <div class="name">${cfg.name}</div>
    <div class="fac">${cfg.faction} · ${p.team === 'player' ? '我方' : '敌方'}</div>
    <div class="grid">
      <div class="cell"><i>生命</i><b>${p.hp}/${p.maxHp}</b></div>
      <div class="cell"><i>攻击</i><b>${cfg.atk}</b></div>
      <div class="cell"><i>攻速</i><b>${cfg.aspd}</b></div>
      <div class="cell"><i>护甲</i><b>${cfg.armor}</b></div>
      <div class="cell"><i>价格</i><b>${cfg.cost || '-'}</b></div>
      <div class="cell"><i>位置</i><b>${p.cell.r + 1}-${p.cell.c + 1}</b></div>
    </div>
    <div class="skill"><b>技能</b>　${cfg.skill}</div>`;
}

let hintTimer = 0;
function flashHint(text) {
  elf('hint').textContent = text;
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => { elf('hint').textContent = '拖拽右键旋转视角 · 滚轮缩放'; }, 2600);
}

// ---------------- 交互 ----------------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pick(ev) {
  ndc.x = (ev.clientX / innerWidth) * 2 - 1;
  ndc.y = -(ev.clientY / innerHeight) * 2 + 1;
  ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(scene.children, true);
}

renderer.domElement.addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0) return;
  const hits = pick(ev);
  for (const h of hits) {
    const piece = h.object.userData.piece;
    if (piece && piece.hp > 0) { selectPiece(piece); return; }
    const ud = h.object.userData;
    if (ud.kind === 'marker' && selected) {
      const from = selected;
      from.cell = { r: ud.r, c: ud.c };
      from.target = tilePos(ud.r, ud.c);
      clearMarkers();
      showMarkers(from);
      return;
    }
  }
  selectPiece(null);
});

// ---------------- 攻击 / 敌方回合 ----------------
function nearestEnemy(p) {
  const foes = pieces.filter(q => q.team !== p.team && q.hp > 0);
  if (!foes.length) return null;
  return foes.sort((a, b) => a.group.position.distanceTo(p.group.position) - b.group.position.distanceTo(p.group.position))[0];
}

function performAttack(p) {
  if (!p || p.hp <= 0) return;
  const target = nearestEnemy(p);
  play(p, 'attack');
  if (!target) return;
  setTimeout(() => {
    const cfg = UNIT_TYPES[p.type];
    const dmg = Math.max(1, Math.round(cfg.atk * (0.9 + Math.random() * 0.3) - UNIT_TYPES[target.type].armor * 0.5));
    target.hp = Math.max(0, target.hp - dmg);
    refreshBar(target);
    play(target, target.hp > 0 ? 'hurt' : 'die');
    if (selected === target) renderDetail(target);
  }, 220);
}

elf('btn-attack').onclick = () => performAttack(selected || pieces.find(p => p.team === 'player'));
elf('btn-hurt').onclick = () => selected && play(selected, 'hurt');
elf('btn-die').onclick = () => selected && play(selected, 'die');
elf('btn-turn').onclick = () => enemyTurn();
elf('btn-reset').onclick = () => location.reload();

function enemyTurn() {
  const enemies = pieces.filter(p => p.team === 'enemy' && p.hp > 0);
  const mine = pieces.filter(p => p.team === 'player' && p.hp > 0);
  if (!enemies.length || !mine.length) { flashHint('一方已全灭'); return; }
  enemies.forEach((e, i) => setTimeout(() => performAttack(e), i * 380));
  turn++;
  elf('s-turn').textContent = `${turn}/18`;
}

// ---------------- 初始阵容 ----------------
function setup() {
  addPiece('archer', 2, 1);
  addPiece('guard', 2, 2);
  addPiece('ranger', 1, 3);
  addPiece('archer', 2, 4);

  addPiece('orc', 0, 1);
  addPiece('orc', 0, 3);
  addPiece('orc', 0, 4);
  pieces.forEach(refreshBar);
  updateHud();
}

// ---------------- 主循环 ----------------
const clock = new THREE.Clock();
function tick() {
  const dt = Math.min(0.05, clock.getDelta());
  const et = clock.elapsedTime;

  pieces.forEach(p => {
    // 待机：轻微起伏 + 呼吸
    p.phase += dt;
    const idle = Math.sin(et * 1.7 + p.phase) * 0.022;
    p.group.rotation.y = Math.sin(et * 0.5 + p.phase) * 0.06;
    if (!p.anim) p.body.position.y = idle;
    p.label.material.rotation = 0;
    p.bar.lookAt(camera.position);

    // 招募落地
    if (p.spawnT !== undefined && p.spawnT < 1) {
      p.spawnT = Math.min(1, p.spawnT + dt * 2.2);
      const e = 1 - Math.pow(1 - p.spawnT, 3);
      p.body.position.y = (1 - e) * 1.6;
      p.body.scale.setScalar(0.6 + 0.4 * e);
    }

    // 走位插值
    if (p.target) {
      p.group.position.lerp(p.target, Math.min(1, dt * 7));
      if (p.group.position.distanceTo(p.target) < 0.02) p.target = null;
    }

    stepAnim(p, dt);
  });

  stepFX(dt);

  if (selected) {
    selected.sel.rotation.z += dt * 1.2;
    selected.sel.material.opacity = 0.6 + Math.sin(et * 4) * 0.3;
  }

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

window.__app = { scene, camera, controls, pieces, play, selectPiece, performAttack, recruit, UNIT_TYPES };

loadModels().then(() => {
  setup();
  const first = pieces.find(p => p.team === 'player');
  if (first) selectPiece(first);
  flashHint('模型加载完成：4 个 GLB 棋子已入库');
});
tick();







