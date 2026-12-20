import * as THREE from 'three';

const GLOBAL_X = new THREE.Vector3(1, 0, 0);
const GLOBAL_Y = new THREE.Vector3(0, 1, 0);
const GLOBAL_Z = new THREE.Vector3(0, 0, 1);

const LOCAL_FACES = [
  { normal: new THREE.Vector3(0, 1, 0), label: 'Cara 1' },
  { normal: new THREE.Vector3(0, -1, 0), label: 'Cara 2' },
  { normal: new THREE.Vector3(0, 0, -1), label: 'Cabecera' },
  { normal: new THREE.Vector3(0, 0, 1), label: 'Pies' },
  { normal: new THREE.Vector3(-1, 0, 0), label: 'Lateral izquierdo' },
  { normal: new THREE.Vector3(1, 0, 0), label: 'Lateral derecho' },
];

const WORLD_DIRECTIONS = [
  { vector: new THREE.Vector3(0, 0, -1), label: 'Atrás' },
  { vector: new THREE.Vector3(0, 0, 1), label: 'Frente' },
  { vector: new THREE.Vector3(-1, 0, 0), label: 'Izquierda' },
  { vector: new THREE.Vector3(1, 0, 0), label: 'Derecha' },
  { vector: new THREE.Vector3(0, 1, 0), label: 'Arriba' },
  { vector: new THREE.Vector3(0, -1, 0), label: 'Abajo' },
];

export class RotationController {
  constructor(targetGroup, { duration = 0.42 } = {}) {
    this.group = targetGroup;
    this.duration = duration;

    this.startQuaternion = new THREE.Quaternion();
    this.targetQuaternion = new THREE.Quaternion();
    this.isAnimating = false;
    this.elapsed = 0;

    this._deltaQuat = new THREE.Quaternion();
    this._tempVec = new THREE.Vector3();
  }

  /**
   * Aplica una rotación incremental alrededor de ejes globales usando cuaterniones
   * (premultiply) para evitar gimbal lock y mantener giros exactos.
   */
  rotate(direction, angleDegrees) {
    const radians = THREE.MathUtils.degToRad(angleDegrees);

    switch (direction) {
      case 'up':
        this._deltaQuat.setFromAxisAngle(GLOBAL_X, -radians);
        break;
      case 'down':
        this._deltaQuat.setFromAxisAngle(GLOBAL_X, radians);
        break;
      case 'left':
        this._deltaQuat.setFromAxisAngle(GLOBAL_Z, radians);
        break;
      case 'right':
        this._deltaQuat.setFromAxisAngle(GLOBAL_Z, -radians);
        break;
      case 'spin-left':
        this._deltaQuat.setFromAxisAngle(GLOBAL_Y, radians);
        break;
      case 'spin-right':
        this._deltaQuat.setFromAxisAngle(GLOBAL_Y, -radians);
        break;
      default:
        return;
    }

    // Componemos sobre targetQuaternion para que clics consecutivos acumulen giros exactos
    this.targetQuaternion.premultiply(this._deltaQuat).normalize();
    this.startQuaternion.copy(this.group.quaternion);
    this.elapsed = 0;
    this.isAnimating = true;
  }

  reset() {
    this.startQuaternion.copy(this.group.quaternion);
    this.targetQuaternion.identity();
    this.elapsed = 0;
    this.isAnimating = true;
  }

  setQuaternionArray(arr, { animate = false } = {}) {
    const [x, y, z, w] = arr;
    const nextQuat = new THREE.Quaternion(x, y, z, w).normalize();

    if (animate) {
      this.startQuaternion.copy(this.group.quaternion);
      this.targetQuaternion.copy(nextQuat);
      this.elapsed = 0;
      this.isAnimating = true;
    } else {
      this.targetQuaternion.copy(nextQuat);
      this.startQuaternion.copy(nextQuat);
      this.group.quaternion.copy(nextQuat);
      this.isAnimating = false;
    }
  }

  getTargetQuaternionArray() {
    const q = this.targetQuaternion;
    return [
      Number(q.x.toFixed(6)),
      Number(q.y.toFixed(6)),
      Number(q.z.toFixed(6)),
      Number(q.w.toFixed(6)),
    ];
  }

  matchesQuaternionArray(arr) {
    const [x, y, z, w] = arr;
    const saved = new THREE.Quaternion(x, y, z, w).normalize();
    return Math.abs(this.targetQuaternion.dot(saved)) > 0.999;
  }

  update(deltaSeconds) {
    if (!this.isAnimating) return;

    this.elapsed += deltaSeconds;
    const rawT = Math.min(1, this.elapsed / this.duration);
    // Ease-out cúbico suave
    const easedT = 1 - Math.pow(1 - rawT, 3);

    this.group.quaternion.slerpQuaternions(
      this.startQuaternion,
      this.targetQuaternion,
      easedT
    );

    if (rawT >= 1) {
      this.group.quaternion.copy(this.targetQuaternion);
      this.isAnimating = false;
    }
  }

  /**
   * Devuelve qué cara local apunta hacia arriba (+Y global)
   * y hacia dónde apunta la cabecera (-Z local).
   */
  getOrientationInfo() {
    const quat = this.targetQuaternion;

    let topFace = LOCAL_FACES[0].label;
    let bestTopDot = -Infinity;

    for (const face of LOCAL_FACES) {
      this._tempVec.copy(face.normal).applyQuaternion(quat);
      const dot = this._tempVec.dot(GLOBAL_Y);
      if (dot > bestTopDot) {
        bestTopDot = dot;
        topFace = face.label;
      }
    }

    // Dirección global actual de la cabecera (eje -Z local)
    const headWorld = this._tempVec.set(0, 0, -1).applyQuaternion(quat);
    let headDirection = WORLD_DIRECTIONS[0].label;
    let bestHeadDot = -Infinity;

    for (const dir of WORLD_DIRECTIONS) {
      const dot = headWorld.dot(dir.vector);
      if (dot > bestHeadDot) {
        bestHeadDot = dot;
        headDirection = dir.label;
      }
    }

    return { topFace, headDirection };
  }
}
