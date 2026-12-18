import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const MATTRESS_DIMENSIONS = {
  width: 2.0,
  height: 0.42,
  length: 2.7,
};

function createQuiltedTopTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Fondo crema suave
  ctx.fillStyle = '#faf7f2';
  ctx.fillRect(0, 0, 512, 512);

  // Patrón acolchado en rombos
  ctx.strokeStyle = 'rgba(180, 168, 152, 0.32)';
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
  ctx.fillStyle = 'rgba(160, 148, 134, 0.42)';
  for (let y = 0; y <= 512; y += step / 2) {
    for (let x = 0; x <= 512; x += step / 2) {
      if ((x / (step / 2) + y / (step / 2)) % 2 === 0) {
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2.5);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createBottomBaseTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Base oscura antideslizante claramente diferenciable
  ctx.fillStyle = '#2d3a4b';
  ctx.fillRect(0, 0, 512, 512);

  // Franjas sutiles de tejido
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 4;
  for (let y = 0; y < 512; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Marco interior
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 28, 456, 456);

  // Etiqueta central para identificar la cara inferior al voltearlo
  ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BASE / CARA INFERIOR', 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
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

  // Cara superior acolchada
  const topPanelGeometry = new RoundedBoxGeometry(
    width - 0.08,
    0.04,
    length - 0.08,
    3,
    0.018
  );
  const topPanelMaterial = new THREE.MeshStandardMaterial({
    map: createQuiltedTopTexture(),
    roughness: 0.82,
    metalness: 0.0,
  });
  const topPanel = new THREE.Mesh(topPanelGeometry, topPanelMaterial);
  topPanel.position.y = height / 2 - 0.008;
  topPanel.castShadow = true;
  topPanel.receiveShadow = true;
  mattressGroup.add(topPanel);

  // Cara inferior oscura diferenciada
  const bottomPanelGeometry = new RoundedBoxGeometry(
    width - 0.08,
    0.04,
    length - 0.08,
    3,
    0.018
  );
  const bottomPanelMaterial = new THREE.MeshStandardMaterial({
    map: createBottomBaseTexture(),
    roughness: 0.9,
    metalness: 0.05,
  });
  const bottomPanel = new THREE.Mesh(bottomPanelGeometry, bottomPanelMaterial);
  bottomPanel.position.y = -(height / 2 - 0.008);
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

  // Banda superior sutil de cabecera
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
  const headStrip = new THREE.Mesh(headStripGeometry, headStripMaterial);
  headStrip.position.set(0, height / 2 + 0.012, -(length / 2) + 0.11);
  headStrip.receiveShadow = true;
  mattressGroup.add(headStrip);

  // Dos almohadas suaves en la cabecera (izquierda y derecha)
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

    // Detalle de color en la funda de cada almohada acorde a cada persona
    const trimGeometry = new RoundedBoxGeometry(0.77, 0.035, 0.05, 2, 0.012);
    const trimMaterial = new THREE.MeshStandardMaterial({
      color: trimColor,
      roughness: 0.75,
    });
    const trim = new THREE.Mesh(trimGeometry, trimMaterial);
    trim.position.set(0, 0.02, 0.19);
    pillowGroup.add(trim);

    pillowGroup.position.set(x, height / 2 + 0.085, -(length / 2) + 0.42);
    mattressGroup.add(pillowGroup);
  });

  return mattressGroup;
}
