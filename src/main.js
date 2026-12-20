import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createMattress, createPillows } from './scene/createMattress.js';
import { createPerson } from './scene/createPerson.js';
import { RotationController } from './scene/rotationController.js';
import {
  exportStateAsJson,
  formatRelativeDays,
  formatShortDate,
  getRecommendedMove,
  getRotationCycle,
  getScheduleStatus,
  loadState,
  parseImportedState,
  saveState,
} from './state/storage.js';
import './style.css';

// --- Escena 3D ---
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 3.8, 4.9);
camera.position.copy(DEFAULT_CAMERA_POS);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

function syncRendererSize() {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const aspect = width / height;

  camera.fov = aspect < 1.15 ? 48 : 42;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
}

syncRendererSize();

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

const shadowFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 16),
  new THREE.ShadowMaterial({ opacity: 0.14 })
);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.position.y = -1.75;
shadowFloor.receiveShadow = true;
scene.add(shadowFloor);

// Grupo giratorio: solo el colchón rota
const mattressPivot = new THREE.Group();
mattressPivot.name = 'MattressPivot';

const mattress = createMattress();
mattressPivot.add(mattress);
scene.add(mattressPivot);

// Capa de referencia fija (personas + almohadas), visible/oculta con botón
const peopleGroup = new THREE.Group();
peopleGroup.name = 'PeopleReference';

const pillows = createPillows();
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

peopleGroup.add(pillows, leftPerson, rightPerson);
scene.add(peopleGroup);

const rotationController = new RotationController(mattressPivot, {
  duration: 0.42,
});

// --- Estado persistente (localStorage) ---
let appState = loadState();
let selectedAngle = 180;
let showPeople = true;
let pendingActionLabel = null;
let pendingWasRecommended = false;
let beforeSnapshot = null; // { dataUrl, topFace, headDirection }

// Restaurar última posición guardada al iniciar
rotationController.setQuaternionArray(appState.currentQuaternion, {
  animate: false,
});

// --- Referencias del DOM ---
const topFaceEl = document.getElementById('status-top-face');
const headDirEl = document.getElementById('status-head-dir');
const scheduleBadgeEl = document.getElementById('schedule-badge');
const lastRotationSummaryEl = document.getElementById('last-rotation-summary');
const recommendedLabelEl = document.getElementById('recommended-label');
const recommendedInstructionEl = document.getElementById(
  'recommended-instruction'
);
const cycleStepCounterEl = document.getElementById('cycle-step-counter');
const cycleStepperEl = document.getElementById('cycle-stepper');
const applyRecommendedBtn = document.getElementById('btn-apply-recommended');

const saveBannerEl = document.getElementById('save-banner');
const pendingActionDescEl = document.getElementById('pending-action-desc');
const beforePreviewEl = document.getElementById('before-preview');
const beforeSnapshotImgEl = document.getElementById('before-snapshot-img');
const beforeOrientationTextEl = document.getElementById(
  'before-orientation-text'
);
const noteInputEl = document.getElementById('rotation-note-input');
const saveRotationBtn = document.getElementById('btn-save-rotation');
const discardRotationBtn = document.getElementById('btn-discard-rotation');

const togglePeopleBtn = document.getElementById('btn-toggle-people');
const togglePeopleTextEl = document.getElementById('toggle-people-text');

const angleButtons = document.querySelectorAll('.angle-btn');
const dirButtons = document.querySelectorAll('.dir-btn');
const resetButton = document.getElementById('btn-reset');

const openDrawerBtn = document.getElementById('btn-open-drawer');
const closeDrawerBtn = document.getElementById('btn-close-drawer');
const drawerBackdropEl = document.getElementById('drawer-backdrop');
const drawerEl = document.getElementById('history-drawer');
const historyCountEl = document.getElementById('history-count');
const historyListEl = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('btn-clear-history');

const intervalSelectEl = document.getElementById('interval-select');
const exportJsonBtn = document.getElementById('btn-export-json');
const importJsonBtn = document.getElementById('btn-import-json');
const importFileInputEl = document.getElementById('import-file-input');
const backupFeedbackEl = document.getElementById('backup-feedback');

const DIR_LABELS = {
  up: 'Volcar arriba',
  down: 'Volcar abajo',
  left: 'Volcar izquierda',
  right: 'Volcar derecha',
  'spin-left': 'Girar en redondo izq.',
  'spin-right': 'Girar en redondo der.',
};

function updateOrientationIndicator() {
  const { topFace, headDirection } = rotationController.getOrientationInfo();
  topFaceEl.textContent = topFace;
  headDirEl.textContent = headDirection;
}

function captureBeforeSnapshotIfNeeded() {
  if (beforeSnapshot) return;

  const { topFace, headDirection } = rotationController.getOrientationInfo();
  renderer.render(scene, camera);

  // Recorte centrado para que el colchón se vea grande y claro en la miniatura
  const srcCanvas = renderer.domElement;
  const thumbW = 240;
  const thumbH = 160;
  const offscreen = document.createElement('canvas');
  offscreen.width = thumbW;
  offscreen.height = thumbH;
  const ctx = offscreen.getContext('2d');

  // Fondo suave similar al de la escena
  ctx.fillStyle = '#e5ebf3';
  ctx.fillRect(0, 0, thumbW, thumbH);

  const srcAspect = srcCanvas.width / srcCanvas.height;
  const targetAspect = thumbW / thumbH;
  let cropW = srcCanvas.width * 0.62;
  let cropH = cropW / targetAspect;
  if (cropH > srcCanvas.height * 0.78) {
    cropH = srcCanvas.height * 0.78;
    cropW = cropH * targetAspect;
  }
  const cropX = (srcCanvas.width - cropW) / 2;
  const cropY = (srcCanvas.height - cropH) / 2;

  ctx.drawImage(srcCanvas, cropX, cropY, cropW, cropH, 0, 0, thumbW, thumbH);

  beforeSnapshot = {
    dataUrl: offscreen.toDataURL('image/png'),
    topFace,
    headDirection,
  };
}

function updateSaveBanner() {
  const isModified = !rotationController.matchesQuaternionArray(
    appState.currentQuaternion
  );

  if (!isModified) {
    saveBannerEl.classList.add('hidden');
    beforePreviewEl.classList.add('hidden');
    pendingActionLabel = null;
    pendingWasRecommended = false;
    beforeSnapshot = null;
    return;
  }

  const { topFace, headDirection } = rotationController.getOrientationInfo();
  pendingActionDescEl.textContent = `Ahora: ${topFace} · Cabecera: ${headDirection}`;

  if (beforeSnapshot) {
    beforeSnapshotImgEl.src = beforeSnapshot.dataUrl;
    beforeOrientationTextEl.textContent = `${beforeSnapshot.topFace} · Cabecera: ${beforeSnapshot.headDirection}`;
    beforePreviewEl.classList.remove('hidden');
  } else {
    beforePreviewEl.classList.add('hidden');
  }

  saveBannerEl.classList.remove('hidden');
}

function renderHistoryList() {
  historyCountEl.textContent = String(appState.history.length);
  clearHistoryBtn.classList.toggle('hidden', appState.history.length === 0);

  if (appState.history.length === 0) {
    historyListEl.innerHTML =
      '<div class="history-empty">Aún no hay rotaciones guardadas.</div>';
    return;
  }

  historyListEl.innerHTML = '';
  appState.history.forEach((entry) => {
    const item = document.createElement('div');
    item.className = 'history-item';

    const topRow = document.createElement('div');
    topRow.className = 'history-item-top';

    const dateEl = document.createElement('span');
    dateEl.className = 'history-date';
    dateEl.textContent = `${formatShortDate(entry.dateISO)} (${formatRelativeDays(entry.dateISO)})`;

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'history-delete-btn';
    delBtn.title = 'Eliminar registro';
    delBtn.setAttribute('aria-label', 'Eliminar registro');
    delBtn.textContent = '✕';
    delBtn.addEventListener('click', () => {
      appState.history = appState.history.filter((h) => h.id !== entry.id);
      saveState(appState);
      renderUI();
    });

    topRow.append(dateEl, delBtn);

    const actionEl = document.createElement('div');
    actionEl.className = 'history-action';
    actionEl.textContent = entry.actionLabel || 'Rotación registrada';

    const metaEl = document.createElement('div');
    metaEl.className = 'history-meta';
    metaEl.textContent = `Arriba: ${entry.topFace} · Cabecera: ${entry.headDirection}`;

    item.append(topRow, actionEl, metaEl);

    if (entry.note) {
      const noteEl = document.createElement('div');
      noteEl.className = 'history-note';
      noteEl.textContent = `“${entry.note}”`;
      item.appendChild(noteEl);
    }

    historyListEl.appendChild(item);
  });
}

function renderUI() {
  updateOrientationIndicator();

  // Estado del calendario
  const schedule = getScheduleStatus(appState);
  scheduleBadgeEl.textContent = schedule.badgeText;
  scheduleBadgeEl.className = `schedule-badge level-${schedule.level}`;

  if (schedule.lastEntry) {
    lastRotationSummaryEl.textContent = `Última: ${formatShortDate(schedule.lastEntry.dateISO)} (${formatRelativeDays(schedule.lastEntry.dateISO)}) · ${schedule.lastEntry.actionLabel}`;
  } else {
    lastRotationSummaryEl.textContent = schedule.detailText;
  }

  // Paso a paso del ciclo de rotación
  const cycle = getRotationCycle(appState);
  cycleStepCounterEl.textContent = `Paso ${cycle.currentIndex + 1} de ${cycle.totalSteps}`;
  recommendedLabelEl.textContent = cycle.currentStep.label;
  recommendedInstructionEl.textContent = cycle.currentStep.instruction;

  cycleStepperEl.innerHTML = '';
  cycle.steps.forEach((step, idx) => {
    const li = document.createElement('li');
    li.className = 'cycle-step';
    if (idx < cycle.currentIndex) li.classList.add('done');
    if (idx === cycle.currentIndex) li.classList.add('current');

    const num = document.createElement('span');
    num.className = 'cycle-step-num';
    num.textContent = idx < cycle.currentIndex ? '✓' : String(step.stepNumber);

    const tag = document.createElement('span');
    tag.className = 'cycle-step-tag';
    tag.textContent = step.direction === 'spin-right' ? '↺ Girar' : '⇄ Voltear';

    li.append(num, tag);
    cycleStepperEl.appendChild(li);
  });

  // Sincronizar controles de configuración
  intervalSelectEl.value = String(appState.config.intervalMonths);

  renderHistoryList();
  updateSaveBanner();
}

function triggerManualRotation(dir) {
  captureBeforeSnapshotIfNeeded();
  rotationController.rotate(dir, selectedAngle);
  pendingActionLabel = `${DIR_LABELS[dir] || 'Rotación manual'} (${selectedAngle}°)`;
  pendingWasRecommended = false;
  updateOrientationIndicator();
  updateSaveBanner();
}

// --- Eventos de interacción ---

// Mostrar / ocultar personas de referencia
togglePeopleBtn.addEventListener('click', () => {
  showPeople = !showPeople;
  peopleGroup.visible = showPeople;
  togglePeopleBtn.classList.toggle('active', showPeople);
  togglePeopleBtn.setAttribute('aria-pressed', String(showPeople));
  togglePeopleTextEl.textContent = showPeople ? 'Personas: Sí' : 'Personas: No';
});

// Aplicar / previsualizar siguiente rotación recomendada desde el último estado guardado
applyRecommendedBtn.addEventListener('click', () => {
  captureBeforeSnapshotIfNeeded();
  const recommended = getRecommendedMove(appState);

  // Partimos desde el último estado guardado para que siempre muestre la rotación recomendada exacta
  const startQuat = mattressPivot.quaternion.clone();
  rotationController.setQuaternionArray(appState.currentQuaternion, {
    animate: false,
  });
  rotationController.rotate(recommended.direction, recommended.angle);
  rotationController.startQuaternion.copy(startQuat);

  pendingActionLabel = recommended.shortLabel;
  pendingWasRecommended = true;
  updateOrientationIndicator();
  updateSaveBanner();
});

// Guardar rotación actual en localStorage
saveRotationBtn.addEventListener('click', () => {
  const { topFace, headDirection } = rotationController.getOrientationInfo();
  const newQuat = rotationController.getTargetQuaternionArray();
  const note = noteInputEl.value.trim();

  const entry = {
    id:
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    dateISO: new Date().toISOString(),
    actionLabel: pendingActionLabel || 'Rotación manual',
    topFace,
    headDirection,
    note,
    quaternion: newQuat,
    isRecommended: pendingWasRecommended,
  };

  appState.currentQuaternion = newQuat;
  appState.history = [entry, ...appState.history];
  if (pendingWasRecommended) {
    appState.nextStepIndex += 1;
  }

  saveState(appState);
  noteInputEl.value = '';
  pendingActionLabel = null;
  pendingWasRecommended = false;
  beforeSnapshot = null;
  renderUI();
});

// Deshacer cambios sin guardar y volver a la última posición guardada
discardRotationBtn.addEventListener('click', () => {
  rotationController.setQuaternionArray(appState.currentQuaternion, {
    animate: true,
  });
  noteInputEl.value = '';
  pendingActionLabel = null;
  pendingWasRecommended = false;
  beforeSnapshot = null;
  updateOrientationIndicator();
  updateSaveBanner();
});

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

// 6 botones direccionales
dirButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    triggerManualRotation(btn.dataset.dir);
  });
});

// Botón de reinicio (posición del colchón y cámara)
resetButton.addEventListener('click', () => {
  captureBeforeSnapshotIfNeeded();
  rotationController.reset();
  camera.position.copy(DEFAULT_CAMERA_POS);
  controls.target.set(0, 0, 0);
  controls.update();
  pendingActionLabel = 'Posición inicial (reinicio)';
  pendingWasRecommended = false;
  updateOrientationIndicator();
  updateSaveBanner();
});

// Atajos de teclado (flechas + Q/E para girar en redondo)
window.addEventListener('keydown', (event) => {
  const tag = event.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  if (event.key === 'Escape' && !drawerEl.classList.contains('hidden')) {
    closeDrawer();
    return;
  }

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
  triggerManualRotation(dir);
});

// --- Drawer de Historial y Ajustes ---
function openDrawer() {
  backupFeedbackEl.textContent = '';
  drawerBackdropEl.classList.remove('hidden');
  drawerEl.classList.remove('hidden');
}

function closeDrawer() {
  drawerBackdropEl.classList.add('hidden');
  drawerEl.classList.add('hidden');
}

openDrawerBtn.addEventListener('click', openDrawer);
closeDrawerBtn.addEventListener('click', closeDrawer);
drawerBackdropEl.addEventListener('click', closeDrawer);

intervalSelectEl.addEventListener('change', () => {
  appState.config.intervalMonths = Number(intervalSelectEl.value) || 3;
  saveState(appState);
  renderUI();
});

clearHistoryBtn.addEventListener('click', () => {
  if (!window.confirm('¿Seguro que quieres borrar todo el historial y volver a la posición inicial?')) {
    return;
  }
  appState.history = [];
  appState.nextStepIndex = 0;
  appState.currentQuaternion = [0, 0, 0, 1];
  saveState(appState);
  rotationController.setQuaternionArray(appState.currentQuaternion, {
    animate: true,
  });
  renderUI();
});

// Exportar / Importar respaldo JSON
exportJsonBtn.addEventListener('click', () => {
  const json = exportStateAsJson(appState);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `respaldo-colchon-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
  backupFeedbackEl.textContent = 'Respaldo descargado correctamente.';
});

importJsonBtn.addEventListener('click', () => {
  importFileInputEl.click();
});

importFileInputEl.addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    const imported = parseImportedState(text);
    appState = imported;
    saveState(appState);
    rotationController.setQuaternionArray(appState.currentQuaternion, {
      animate: true,
    });
    renderUI();
    backupFeedbackEl.textContent = 'Respaldo importado correctamente.';
  } catch {
    backupFeedbackEl.textContent = 'No se pudo importar: archivo JSON inválido.';
  } finally {
    importFileInputEl.value = '';
  }
});

// Ajuste responsivo (detecta cambios de ventana y del contenedor 3D en móvil)
window.addEventListener('resize', syncRendererSize);
if (typeof ResizeObserver !== 'undefined') {
  const resizeObserver = new ResizeObserver(syncRendererSize);
  resizeObserver.observe(container);
}

// Render inicial de la UI
renderUI();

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
