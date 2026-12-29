import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const MATTRESS_DIMENSIONS = {
  width: 2.0,
  height: 0.42,
  length: 2.7,
};

function createQuiltedFaceTexture({ bgColor, lineColor, dotColor, label, labelColor }) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 512);

  // Patrón acolchado en rombos
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 2;
  const step = 64;
  for (let i = -512; i < 1024; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - 512, 512);
    ctx.stroke();
  }

  // Puntos sutiles en intersecciones
  ctx.fillStyle = dotColor;
  for (let y = 0; y <= 512; y += step / 2) {
    for (let x = 0; x <= 512; x += step / 2) {
      if ((x / (step / 2) + y / (step / 2)) % 2 === 0) {
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Marco y etiqueta de cara (Cara 1 / Cara 2)
  ctx.strokeStyle = labelColor;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 464, 464);

  ctx.globalAlpha = 0.72;
  ctx.fillStyle = labelColor;
  ctx.font = 'bold 52px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 420);
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createCara1Texture() {
  return createQuiltedFaceTexture({
    bgColor: '#faf7f2',
    lineColor: 'rgba(180, 168, 152, 0.34)',
    dotColor: 'rgba(160, 148, 134, 0.44)',
    label: 'CARA 1',
    labelColor: '#64748b',
  });
}

function createCara2Texture() {
  return createQuiltedFaceTexture({
    bgColor: '#2d3a4b',
    lineColor: 'rgba(226, 232, 240, 0.14)',
    dotColor: 'rgba(226, 232, 240, 0.24)',
    label: 'CARA 2',
    labelColor: '#e2e8f0',
  });
}

function createLabelTexture(text, bgColor, textColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = textColor;
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createEmptyFaceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e8eef5';
  ctx.fillRect(0, 0, 512, 512);

  // Borde punteado suave
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 6;
  ctx.setLineDash([14, 12]);
  ctx.strokeRect(28, 28, 456, 456);
  ctx.setLineDash([]);

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 40px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NO HAY CAMBIO', 256, 232);
  ctx.fillText('DISPONIBLE', 256, 284);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createEmptyMattress() {
  const { width, height, length } = MATTRESS_DIMENSIONS;
  const group = new THREE.Group();
  group.name = 'EmptyMattressPlaceholder';

  const bodyGeometry = new RoundedBoxGeometry(width, height, length, 5, 0.085);
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xdbe3ec,
    roughness: 0.9,
    metalness: 0.0,
    transparent: true,
    opacity: 0.78,
  });
  const bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  const topPanelGeometry = new RoundedBoxGeometry(
    width - 0.08,
    0.04,
    length - 0.08,
    3,
    0.018
  );
  const topPanelMaterial = new THREE.MeshStandardMaterial({
    map: createEmptyFaceTexture(),
    roughness: 0.88,
    metalness: 0.0,
  });
  const topPanel = new THREE.Mesh(topPanelGeometry, topPanelMaterial);
  topPanel.position.y = height / 2 - 0.008;
  topPanel.receiveShadow = true;
  group.add(topPanel);

  return group;
}

export function createFloorTag(text, accentColor = '#4f46e5') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 512, 96);

  // Pastilla redondeada
  const x = 16;
  const y = 12;
  const w = 480;
  const h = 72;
  const r = 36;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 49);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.36),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function createMattress() {
  const { width, height, length } = MATTRESS_DIMENSIONS;
  const mattressGroup = new THREE.Group();
  mattressGroup.name = 'Mattress';

  // Cuerpo principal con bordes redondeados
  const bodyGeometry = new RoundedBoxGeometry(width, height, length, 5, 0.085);
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xe6e2da,
    roughness: 0.85,
    metalness: 0.02,
  });
  const bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  mattressGroup.add(bodyMesh);

  // Cara 1 acolchada clara
  const topPanelGeometry = new RoundedBoxGeometry(
    width - 0.08,
    0.04,
    length - 0.08,
    3,
    0.018
  );
  const topPanelMaterial = new THREE.MeshStandardMaterial({
    map: createCara1Texture(),
    roughness: 0.82,
    metalness: 0.0,
  });
  const topPanel = new THREE.Mesh(topPanelGeometry, topPanelMaterial);
  topPanel.position.y = height / 2 - 0.008;
  topPanel.castShadow = true;
  topPanel.receiveShadow = true;
  mattressGroup.add(topPanel);

  // Cara 2 acolchada oscura diferenciada
  const bottomPanelGeometry = new RoundedBoxGeometry(
    width - 0.08,
    0.04,
    length - 0.08,
    3,
    0.018
  );
  const bottomPanelMaterial = new THREE.MeshStandardMaterial({
    map: createCara2Texture(),
    roughness: 0.86,
    metalness: 0.02,
  });
  const bottomPanel = new THREE.Mesh(bottomPanelGeometry, bottomPanelMaterial);
  bottomPanel.position.y = -(height / 2 - 0.008);
  // Rotamos 180° en Z para que la cara +Y de este panel mire hacia abajo (-Y)
  // y al voltear el colchón quede "CARA 2" siempre al derecho y legible.
  bottomPanel.rotation.z = Math.PI;
  bottomPanel.castShadow = true;
  bottomPanel.receiveShadow = true;
  mattressGroup.add(bottomPanel);

  // Ribete / franja de cabecera en el extremo -Z para no perder la orientación
  const headAccentGeometry = new RoundedBoxGeometry(
    width - 0.12,
    0.11,
    0.04,
    2,
    0.015
  );
  const headAccentMaterial = new THREE.MeshStandardMaterial({
    map: createLabelTexture('CABECERA', '#4f46e5', '#ffffff'),
    roughness: 0.65,
  });
  const headAccent = new THREE.Mesh(headAccentGeometry, headAccentMaterial);
  headAccent.position.set(0, 0, -(length / 2) - 0.005);
  headAccent.rotation.y = Math.PI; // Mirando hacia -Z
  headAccent.castShadow = true;
  mattressGroup.add(headAccent);

  // Bandas sutiles de cabecera en Cara 1 y Cara 2 para no perder la orientación al voltearlo
  const headStripGeometry = new RoundedBoxGeometry(
    width - 0.12,
    0.018,
    0.1,
    2,
    0.008
  );
  const headStripMaterial = new THREE.MeshStandardMaterial({
    color: 0x4f46e5,
    roughness: 0.7,
  });

  const headStripTop = new THREE.Mesh(headStripGeometry, headStripMaterial);
  headStripTop.position.set(0, height / 2 + 0.012, -(length / 2) + 0.11);
  headStripTop.receiveShadow = true;
  mattressGroup.add(headStripTop);

  const headStripBottom = new THREE.Mesh(headStripGeometry, headStripMaterial);
  headStripBottom.position.set(0, -(height / 2 + 0.012), -(length / 2) + 0.11);
  headStripBottom.receiveShadow = true;
  mattressGroup.add(headStripBottom);

  return mattressGroup;
}

/**
 * Crea las dos almohadas de referencia para acompañar a las 2 personas
 * (se mantienen fijas sobre la cama mientras rota solo el colchón).
 */
export function createPillows() {
  const { height, length } = MATTRESS_DIMENSIONS;
  const pillowsGroup = new THREE.Group();
  pillowsGroup.name = 'Pillows';

  const pillowConfigs = [
    { x: -0.48, trimColor: 0xe06d53 },
    { x: 0.48, trimColor: 0x2a9d8f },
  ];

  const pillowGeometry = new RoundedBoxGeometry(0.76, 0.16, 0.44, 4, 0.072);
  const pillowMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
  });

  pillowConfigs.forEach(({ x, trimColor }) => {
    const pillowGroup = new THREE.Group();
    const pillow = new THREE.Mesh(pillowGeometry, pillowMaterial);
    pillow.castShadow = true;
    pillow.receiveShadow = true;
    pillowGroup.add(pillow);

    const trimGeometry = new RoundedBoxGeometry(0.77, 0.035, 0.05, 2, 0.012);
    const trimMaterial = new THREE.MeshStandardMaterial({
      color: trimColor,
      roughness: 0.75,
    });
    const trim = new THREE.Mesh(trimGeometry, trimMaterial);
    trim.position.set(0, 0.02, 0.19);
    pillowGroup.add(trim);

    pillowGroup.position.set(x, height / 2 + 0.085, -(length / 2) + 0.42);
    pillowsGroup.add(pillowGroup);
  });

  return pillowsGroup;
}
