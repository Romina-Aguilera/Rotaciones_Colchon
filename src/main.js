import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createEmptyMattress,
  createFloorTag,
  createMattress,
  createPillows,
} from './scene/createMattress.js';
import { createPerson } from './scene/createPerson.js';
import { RotationController } from './scene/rotationController.js';
import {
  computeNextDateISO,
  formatRelativeDays,
  formatShortDate,
  getNextMoveForOrientation,
  getScheduleStatus,
  loadState,
  saveState,
} from './state/storage.js';
import './style.css';

// --- Escena 3D ---
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 5.1, 6.7);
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

  camera.fov = aspect < 0.85 ? 58 : aspect < 1.15 ? 50 : 42;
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
controls.minDistance = 3.2;
controls.maxDistance = 15;
controls.target.set(0, 0, 0);
controls.update();

// Iluminación suave con sombras sutiles
const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.95);
hemiLight.position.set(0, 8, 0);
scene.add(hemiLight);

const mainLight = new THREE.DirectionalLight(0xfffcf5, 1.35);
mainLight.position.set(4.5, 8.5, 5.5);
mainLight.castShadow = true;
mainLight.shadow.mapSize.width = 2048;
mainLight.shadow.mapSize.height = 2048;
mainLight.shadow.camera.near = 1;
mainLight.shadow.camera.far = 22;
mainLight.shadow.camera.left = -6;
mainLight.shadow.camera.right = 6;
mainLight.shadow.camera.top = 6;
mainLight.shadow.camera.bottom = -6;
mainLight.shadow.bias = -0.0005;
scene.add(mainLight);

const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.45);
fillLight.position.set(-4.5, 3.0, -3.5);
scene.add(fillLight);

const shadowFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 18),
  new THREE.ShadowMaterial({ opacity: 0.14 })
);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.position.y = -1.75;
shadowFloor.receiveShadow = true;
scene.add(shadowFloor);

function createPeopleReference(name, offsetX) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(offsetX, 0, 0);

  const pillows = createPillows();
  const leftPerson = createPerson({
    name: `${name}_LeftPerson`,
    shirtColor: 0xe06d53,
    pantsColor: 0x3b4d6b,
    skinColor: 0xf2c6a0,
    offsetX: -0.48,
  });

  const rightPerson = createPerson({
    name: `${name}_RightPerson`,
    shirtColor: 0x2a9d8f,
    pantsColor: 0x455a64,
    skinColor: 0xe8b48c,
    offsetX: 0.48,
  });

  group.add(pillows, leftPerson, rightPerson);
  return group;
}

// --- Lado IZQUIERDO: Cambio anterior guardado (o placeholder si no hay) ---
const LEFT_X = -1.75;
const RIGHT_X = 1.75;

const previousSlot = new THREE.Group();
previousSlot.name = 'PreviousMattressSlot';
previousSlot.position.set(LEFT_X, 0, 0);

const previousMattressPivot = new THREE.Group();
previousMattressPivot.name = 'PreviousMattressPivot';
const previousMattress = createMattress();
previousMattressPivot.add(previousMattress);

const emptyMattress = createEmptyMattress();

previousSlot.add(previousMattressPivot, emptyMattress);
scene.add(previousSlot);

const previousPeopleGroup = createPeopleReference('PreviousPeopleReference', LEFT_X);
scene.add(previousPeopleGroup);

const leftTag = createFloorTag('ANTERIOR GUARDADO', '#64748b');
leftTag.position.set(LEFT_X, -0.2, 1.78);
scene.add(leftTag);

// --- Lado DERECHO: Colchón editable (nuevo cambio) + personas fijas ---
const mattressPivot = new THREE.Group();
mattressPivot.name = 'MattressPivot';
mattressPivot.position.set(RIGHT_X, 0, 0);

const mattress = createMattress();
mattressPivot.add(mattress);
scene.add(mattressPivot);

// Capa de referencia fija (personas + almohadas) sobre el colchón editable derecho
const peopleGroup = createPeopleReference('PeopleReference', RIGHT_X);
scene.add(peopleGroup);

const rightTag = createFloorTag('NUEVO CAMBIO', '#4f46e5');
rightTag.position.set(RIGHT_X, -0.2, 1.78);
scene.add(rightTag);

const rotationController = new RotationController(mattressPivot, {
  duration: 0.42,
});

// --- Estado persistente (localStorage) ---
const appState = loadState();
let lastActionLabel = appState.history[0]?.actionLabel || 'Posición inicial';

rotationController.setQuaternionArray(appState.currentQuaternion, {
  animate: false,
});

function syncPreviousMattressView() {
  const hasSaved = appState.history.length > 0;
  previousMattressPivot.visible = hasSaved;
  previousPeopleGroup.visible = hasSaved;
  emptyMattress.visible = !hasSaved;

  if (hasSaved) {
    const prevQuat =
      Array.isArray(appState.history[0]?.quaternion) &&
      appState.history[0].quaternion.length === 4
        ? appState.history[0].quaternion
        : appState.currentQuaternion;
    const [x, y, z, w] = prevQuat;
    previousMattressPivot.quaternion.set(x, y, z, w).normalize();
  }
}

syncPreviousMattressView();

// --- Referencias del Drawer de Historial ---
const openHistoryBtn = document.getElementById('btn-open-history');
const closeHistoryBtn = document.getElementById('btn-close-history');
const historyBackdropEl = document.getElementById('history-backdrop');
const historyDrawerEl = document.getElementById('history-drawer');
const historyCountEl = document.getElementById('history-count');
const historyCurrentOrientationEl = document.getElementById(
  'history-current-orientation'
);
const historyCurrentActionEl = document.getElementById('history-current-action');
const accordionSaveEl = document.getElementById('accordion-save');
const accordionSavedEl = document.getElementById('accordion-saved');
const accordionSaveSubtitleEl = document.getElementById('accordion-save-subtitle');
const accordionSavedSubtitleEl = document.getElementById('accordion-saved-subtitle');
const noteInputEl = document.getElementById('rotation-note-input');
const saveRotationBtn = document.getElementById('btn-save-rotation');
const saveConfirmationEl = document.getElementById('save-confirmation');
const intervalSelectEl = document.getElementById('interval-select');
const nextRotationCardEl = document.getElementById('next-rotation-card');
const nextRotationBadgeEl = document.getElementById('next-rotation-badge');
const nextRotationDateEl = document.getElementById('next-rotation-date');
const nextRotationMoveEl = document.getElementById('next-rotation-move');
const clearHistoryBtn = document.getElementById('btn-clear-history');
const historyListEl = document.getElementById('history-list');

intervalSelectEl.value = String(appState.config.intervalMonths);

function updateHistorySummary() {
  const { topFace, headDirection } = rotationController.getOrientationInfo();
  const orientationText = `${topFace} · Cabecera: ${headDirection}`;
  historyCurrentOrientationEl.textContent = orientationText;
  accordionSaveSubtitleEl.textContent = orientationText;
  historyCurrentActionEl.textContent = `Último movimiento: ${lastActionLabel}`;
}

function renderNextRotationCard() {
  if (appState.history.length === 0) {
    nextRotationCardEl.classList.add('hidden');
    accordionSavedSubtitleEl.textContent = 'Sin registros aún';
    return;
  }

  const latest = appState.history[0];
  const schedule = getScheduleStatus(appState);
  const nextMove = latest.nextMoveLabel
    ? { label: latest.nextMoveLabel }
    : getNextMoveForOrientation(latest.topFace, latest.headDirection);

  const nextDateISO =
    schedule.nextDateISO ||
    latest.nextDateISO ||
    computeNextDateISO(latest.dateISO, appState.config.intervalMonths);

  nextRotationBadgeEl.textContent = schedule.badgeText;
  nextRotationBadgeEl.className = `schedule-badge level-${schedule.level}`;
  nextRotationDateEl.textContent = nextDateISO
    ? formatShortDate(nextDateISO)
    : '';
  nextRotationMoveEl.textContent = nextMove.label;
  nextRotationCardEl.classList.remove('hidden');

  const count = appState.history.length;
  accordionSavedSubtitleEl.textContent = nextDateISO
    ? `Próx: ${formatShortDate(nextDateISO)} · ${count} guardado${count === 1 ? '' : 's'}`
    : `${count} guardado${count === 1 ? '' : 's'}`;
}

function renderHistoryList() {
  syncPreviousMattressView();
  historyCountEl.textContent = String(appState.history.length);
  clearHistoryBtn.classList.toggle('hidden', appState.history.length === 0);
  renderNextRotationCard();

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
      renderHistoryList();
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

    const nextDateISO =
      entry.nextDateISO ||
      computeNextDateISO(entry.dateISO, appState.config.intervalMonths);
    const nextMoveLabel =
      entry.nextMoveLabel ||
      getNextMoveForOrientation(entry.topFace, entry.headDirection).label;

    const nextBoxEl = document.createElement('div');
    nextBoxEl.className = 'history-next-box';
    nextBoxEl.innerHTML = `<strong>Próximo giro (${formatShortDate(nextDateISO)}):</strong> ${nextMoveLabel}`;
    item.appendChild(nextBoxEl);

    historyListEl.appendChild(item);
  });
}

// --- Controles de rotación ---
const dockButtons = document.querySelectorAll('.dock-btn[data-action]');

dockButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const action = btn.dataset.action;

    if (action === 'spin') {
      rotationController.rotate('spin-right', 180);
      lastActionLabel = 'Girar 180° (Cabecera ↔ Pies)';
    } else if (action === 'flip-side') {
      rotationController.rotate('right', 180);
      lastActionLabel = 'Voltear costado (Cara 1 ↔ Cara 2)';
    } else if (action === 'flip-end') {
      rotationController.rotate('up', 180);
      lastActionLabel = 'Voltear largo (Cara + Cabecera)';
    } else if (action === 'reset') {
      rotationController.reset();
      camera.position.copy(DEFAULT_CAMERA_POS);
      controls.target.set(0, 0, 0);
      controls.update();
      lastActionLabel = 'Posición inicial (reinicio)';
    }

    updateHistorySummary();
  });
});

// --- Modal de Recomendaciones de Rotación ---
const openGuideBtn = document.getElementById('btn-open-guide');
const closeGuideBtn = document.getElementById('btn-close-guide');
const guideBackdropEl = document.getElementById('guide-backdrop');
const guideModalEl = document.getElementById('guide-modal');

function openGuideModal() {
  closeHistoryDrawer();
  guideBackdropEl.classList.remove('hidden');
  guideModalEl.classList.remove('hidden');
}

function closeGuideModal() {
  guideBackdropEl.classList.add('hidden');
  guideModalEl.classList.add('hidden');
}

function openHistoryDrawer() {
  closeGuideModal();
  updateHistorySummary();
  renderHistoryList();
  historyBackdropEl.classList.remove('hidden');
  historyDrawerEl.classList.remove('hidden');
}

function closeHistoryDrawer() {
  historyBackdropEl.classList.add('hidden');
  historyDrawerEl.classList.add('hidden');
}

openGuideBtn.addEventListener('click', openGuideModal);
closeGuideBtn.addEventListener('click', closeGuideModal);
guideBackdropEl.addEventListener('click', closeGuideModal);

openHistoryBtn.addEventListener('click', openHistoryDrawer);
closeHistoryBtn.addEventListener('click', closeHistoryDrawer);
historyBackdropEl.addEventListener('click', closeHistoryDrawer);

intervalSelectEl.addEventListener('change', () => {
  appState.config.intervalMonths = Number(intervalSelectEl.value) || 3;
  saveState(appState);
  renderHistoryList();
});

saveRotationBtn.addEventListener('click', () => {
  const { topFace, headDirection } = rotationController.getOrientationInfo();
  const newQuat = rotationController.getTargetQuaternionArray();
  const note = noteInputEl.value.trim();
  const nowISO = new Date().toISOString();
  const nextDateISO = computeNextDateISO(nowISO, appState.config.intervalMonths);
  const nextMove = getNextMoveForOrientation(topFace, headDirection);

  const entry = {
    id:
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    dateISO: nowISO,
    actionLabel: lastActionLabel,
    topFace,
    headDirection,
    note,
    quaternion: newQuat,
    nextDateISO,
    nextMoveLabel: nextMove.label,
    nextMoveDetail: nextMove.detail,
  };

  appState.currentQuaternion = newQuat;
  appState.history = [entry, ...appState.history];
  saveState(appState);
  noteInputEl.value = '';
  saveConfirmationEl.textContent = `✓ Guardado (${formatShortDate(nowISO)}). Próximo: ${formatShortDate(nextDateISO)} · ${nextMove.label}.`;
  saveConfirmationEl.classList.remove('hidden');
  accordionSavedEl.open = true;
  renderHistoryList();
});

// Comportamiento tipo acordeón: abrir una sección cierra la otra para mantener la vista limpia
accordionSaveEl.addEventListener('toggle', () => {
  if (accordionSaveEl.open) accordionSavedEl.open = false;
});
accordionSavedEl.addEventListener('toggle', () => {
  if (accordionSavedEl.open) accordionSaveEl.open = false;
});

clearHistoryBtn.addEventListener('click', () => {
  if (!window.confirm('¿Seguro que quieres borrar todo el historial y volver a la posición inicial?')) {
    return;
  }
  appState.history = [];
  appState.currentQuaternion = [0, 0, 0, 1];
  lastActionLabel = 'Posición inicial';
  saveState(appState);
  saveConfirmationEl.classList.add('hidden');
  rotationController.setQuaternionArray(appState.currentQuaternion, {
    animate: true,
  });
  updateHistorySummary();
  renderHistoryList();
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!guideModalEl.classList.contains('hidden')) {
      closeGuideModal();
      return;
    }
    if (!historyDrawerEl.classList.contains('hidden')) {
      closeHistoryDrawer();
    }
  }
});

// Inicializar contador y vista de historial
updateHistorySummary();
renderHistoryList();

// Ajuste responsivo
window.addEventListener('resize', syncRendererSize);
if (typeof ResizeObserver !== 'undefined') {
  const resizeObserver = new ResizeObserver(syncRendererSize);
  resizeObserver.observe(container);
}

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
