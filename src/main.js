import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createMattress } from './scene/createMattress.js';
import { createPerson } from './scene/createPerson.js';
import { RotationController } from './scene/rotationController.js';
import './style.css';

// Contenedor principal
const container = document.getElementById('canvas-container');

// Escena
const scene = new THREE.Scene();

// Cámara con perspectiva cómoda para ver el colchón y los 2 muñecos
const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 3.8, 4.9);
camera.position.copy(DEFAULT_CAMERA_POS);

// Renderer con antialiasing y sombras suaves
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

// Controles de órbita (mouse y táctil)
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 2.6;
controls.maxDistance = 11;
controls.target.set(0, 0, 0);
controls.update();

// Iluminación suave con sombras sutiles
const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.95);
hemiLight.position.set(0, 8, 0);
scene.add(hemiLight);

const mainLight = new THREE.DirectionalLight(0xfffcf5, 1.35);
mainLight.position.set(4.5, 7.5, 4.5);
mainLight.castShadow = true;
mainLight.shadow.mapSize.width = 2048;
mainLight.shadow.mapSize.height = 2048;
mainLight.shadow.camera.near = 1;
mainLight.shadow.camera.far = 20;
mainLight.shadow.camera.left = -4;
mainLight.shadow.camera.right = 4;
mainLight.shadow.camera.top = 4;
mainLight.shadow.camera.bottom = -4;
mainLight.shadow.bias = -0.0005;
scene.add(mainLight);

const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.45);
fillLight.position.set(-4.5, 3.0, -3.5);
scene.add(fillLight);

// Plano receptor de sombra sutil debajo del bloque giratorio
const shadowFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 16),
  new THREE.ShadowMaterial({ opacity: 0.14 })
);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.position.y = -1.75;
shadowFloor.receiveShadow = true;
scene.add(shadowFloor);

// Jerarquía única (THREE.Group): colchón + almohadas/cabecera + 2 personas
const bedAssembly = new THREE.Group();
bedAssembly.name = 'BedAssembly';

const mattress = createMattress();
bedAssembly.add(mattress);

const leftPerson = createPerson({
  name: 'LeftPerson',
  shirtColor: 0xe06d53,
  pantsColor: 0x3b4d6b,
  skinColor: 0xf2c6a0,
  offsetX: -0.48,
});

const rightPerson = createPerson({
  name: 'RightPerson',
  shirtColor: 0x2a9d8f,
  pantsColor: 0x455a64,
  skinColor: 0xe8b48c,
  offsetX: 0.48,
});

bedAssembly.add(leftPerson, rightPerson);
scene.add(bedAssembly);

// Controlador de rotaciones por cuaterniones en ejes globales
const rotationController = new RotationController(bedAssembly, {
  duration: 0.42,
});

// Estado y referencias de la interfaz
let selectedAngle = 180;
const topFaceEl = document.getElementById('status-top-face');
const headDirEl = document.getElementById('status-head-dir');
const angleButtons = document.querySelectorAll('.angle-btn');
const dirButtons = document.querySelectorAll('.dir-btn');
const resetButton = document.getElementById('btn-reset');

function updateOrientationIndicator() {
  const { topFace, headDirection } = rotationController.getOrientationInfo();
  topFaceEl.textContent = topFace;
  headDirEl.textContent = headDirection;
}

// Selector de ángulo (90° o 180°, por defecto 180°)
angleButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedAngle = Number(btn.dataset.angle);
    angleButtons.forEach((other) => {
      const isActive = other === btn;
      other.classList.toggle('active', isActive);
      other.setAttribute('aria-pressed', String(isActive));
    });
  });
});

// 4 botones direccionales
dirButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const dir = btn.dataset.dir;
    rotationController.rotate(dir, selectedAngle);
    updateOrientationIndicator();
  });
});

// Botón de reinicio (posición del colchón y cámara)
resetButton.addEventListener('click', () => {
  rotationController.reset();
  camera.position.copy(DEFAULT_CAMERA_POS);
  controls.target.set(0, 0, 0);
  controls.update();
  updateOrientationIndicator();
});

// Atajos de teclado (flechas + Q/E para girar en redondo)
window.addEventListener('keydown', (event) => {
  const keyMap = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    q: 'spin-left',
    Q: 'spin-left',
    e: 'spin-right',
    E: 'spin-right',
  };
  const dir = keyMap[event.key];
  if (!dir) return;

  event.preventDefault();
  rotationController.rotate(dir, selectedAngle);
  updateOrientationIndicator();
});

// Ajuste responsivo al cambiar el tamaño de la ventana
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Inicializa indicador
updateOrientationIndicator();

// Bucle principal de renderizado
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.1);

  rotationController.update(delta);
  controls.update();
  renderer.render(scene, camera);
}

animate();
