// 模型一览页：并排展示 4 个 GLB 棋子，逐个缓慢自转（待机动画）
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0c1420, 9, 22);

const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 1.55, 5.4);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.72, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.48;
controls.update();

scene.add(new THREE.HemisphereLight(0xb4d0ea, 0x2a323d, 1.6));
const key = new THREE.DirectionalLight(0xffe8c8, 3.0);
key.position.set(3.5, 6, 4.5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -7; key.shadow.camera.right = 7;
key.shadow.camera.top = 6; key.shadow.camera.bottom = -4;
scene.add(key);
const fill = new THREE.DirectionalLight(0x7f9fc8, 0.9);
fill.position.set(-5, 3, -3.5);
scene.add(fill);

// 地面
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(9, 48),
  new THREE.MeshStandardMaterial({ color: 0x1b2532, roughness: 0.95 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// 展台
const plinthGeo = new THREE.CylinderGeometry(0.42, 0.46, 0.22, 32);
const plinthMat = new THREE.MeshStandardMaterial({ color: 0x55637a, roughness: 0.7, metalness: 0.25 });

const order = [
  { key: 'archer', name: '林语弓手', color: '#8fc27a' },
  { key: 'guard', name: '铁炉守备', color: '#d9b784' },
  { key: 'ranger', name: '灰袍游侠', color: '#9db3d4' },
  { key: 'orc', name: '荒原兽人', color: '#c9905f' }
];

const loader = new GLTFLoader();
const holders = [];

function label(text, color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(10,16,22,.72)'; g.fillRect(0, 14, 256, 36);
  g.strokeStyle = color; g.lineWidth = 2; g.strokeRect(1, 15, 254, 34);
  g.fillStyle = '#eef5fc'; g.font = 'bold 26px "Microsoft YaHei"';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 33);
  const t = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(1.0, 0.25, 1);
  s.position.y = 1.62;
  return s;
}

order.forEach((it, i) => {
  const x = (i - 1.5) * 1.42;
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.set(x, 0.11, 0);
  plinth.castShadow = true; plinth.receiveShadow = true;
  scene.add(plinth);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.30, 0.35, 48),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(it.color), transparent: true, opacity: 0.75, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, 0.235, 0);
  scene.add(ring);

  const holder = new THREE.Group();
  holder.position.set(x, 0.22, 0);
  scene.add(holder);
  holder.add(label(it.name, it.color));

  loader.load(`./assets/${it.key}.glb`, (gltf) => {
    const m = gltf.scene;
    m.traverse(o => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = true;
        o.material.flatShading = true;
        o.material.needsUpdate = true;
        if (o.material.map) o.material.map.anisotropy = 4;
      }
    });
    holder.add(m);
    holders.push({ group: m, phase: i * 0.9 });
  });
});

const clock = new THREE.Clock();
function tick() {
  const t = clock.getElapsedTime();
  holders.forEach((h, i) => {
    h.group.rotation.y = Math.sin(t * 0.55 + h.phase) * 0.55;
    h.group.position.y = Math.sin(t * 1.5 + h.phase) * 0.02;
  });
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
tick();
