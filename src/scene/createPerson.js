import * as THREE from 'three';
import { MATTRESS_DIMENSIONS } from './createMattress.js';

/**
 * Crea un muñeco simple con geometrías básicas de Three.js acostado boca arriba
 * sobre la cara superior del colchón.
 */
export function createPerson({
  name = 'Person',
  shirtColor = 0xe06d53,
  pantsColor = 0x3b4d6b,
  skinColor = 0xf2c6a0,
  offsetX = 0,
}) {
  const person = new THREE.Group();
  person.name = name;

  const surfaceY = MATTRESS_DIMENSIONS.height / 2 + 0.012;

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.72,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirtColor,
    roughness: 0.78,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsColor,
    roughness: 0.84,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.4,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.8,
  });

  const enableShadows = (mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Cabeza apoyada sobre la almohada (en el extremo -Z)
  const headGroup = new THREE.Group();
  const head = enableShadows(
    new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), skinMat)
  );
  headGroup.add(head);

  // Ojos simples mirando hacia arriba (+Y) para reforzar la orientación boca arriba
  const eyeGeom = new THREE.SphereGeometry(0.018, 10, 10);
  const leftEye = new THREE.Mesh(eyeGeom, eyeMat);
  leftEye.position.set(-0.048, 0.132, 0.032);
  const rightEye = new THREE.Mesh(eyeGeom, eyeMat);
  rightEye.position.set(0.048, 0.132, 0.032);
  headGroup.add(leftEye, rightEye);

  // Posición de la cabeza sobre la almohada
  headGroup.position.set(0, surfaceY + 0.255, -0.92);
  person.add(headGroup);

  // Cuello
  const neck = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.1, 12), skinMat)
  );
  neck.rotation.x = Math.PI / 2;
  neck.position.set(0, surfaceY + 0.165, -0.74);
  person.add(neck);

  // Torso (cápsula ligeramente aplanada)
  const torso = enableShadows(
    new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.44, 8, 16), shirtMat)
  );
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(1.12, 1.0, 0.72);
  torso.position.set(0, surfaceY + 0.115, -0.37);
  person.add(torso);

  // Cadera / cintura
  const hips = enableShadows(
    new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.12, 8, 14), pantsMat)
  );
  hips.rotation.x = Math.PI / 2;
  hips.scale.set(1.12, 1.0, 0.72);
  hips.position.set(0, surfaceY + 0.105, -0.02);
  person.add(hips);

  // Brazos izquierdo y derecho
  const armGeom = new THREE.CapsuleGeometry(0.05, 0.44, 6, 12);
  const handGeom = new THREE.SphereGeometry(0.052, 12, 10);

  [-1, 1].forEach((side) => {
    const arm = enableShadows(new THREE.Mesh(armGeom, shirtMat));
    arm.rotation.x = Math.PI / 2;
    arm.rotation.z = side * 0.08;
    arm.position.set(side * 0.235, surfaceY + 0.085, -0.34);
    person.add(arm);

    const hand = enableShadows(new THREE.Mesh(handGeom, skinMat));
    hand.position.set(side * 0.255, surfaceY + 0.075, -0.06);
    person.add(hand);
  });

  // Piernas izquierda y derecha
  const legGeom = new THREE.CapsuleGeometry(0.068, 0.66, 8, 14);
  const footGeom = new THREE.CapsuleGeometry(0.052, 0.1, 6, 10);

  [-1, 1].forEach((side) => {
    const leg = enableShadows(new THREE.Mesh(legGeom, pantsMat));
    leg.rotation.x = Math.PI / 2;
    leg.position.set(side * 0.095, surfaceY + 0.075, 0.45);
    person.add(leg);

    // Pies apuntando hacia arriba (+Y)
    const foot = enableShadows(new THREE.Mesh(footGeom, shoeMat));
    foot.position.set(side * 0.095, surfaceY + 0.105, 0.87);
    foot.rotation.x = 0.2;
    person.add(foot);
  });

  person.position.x = offsetX;
  return person;
}
