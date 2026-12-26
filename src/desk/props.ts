import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type PropKind = 'lapis' | 'pena' | 'fita' | 'tinta';

function part(group: THREE.Group, geometry: THREE.BufferGeometry, color: string, roughness: number, at: [number, number, number], along = false) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness }));
  mesh.position.set(...at);
  if (!along) mesh.rotation.x = Math.PI / 2;
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
}

function pencil(group: THREE.Group) {
  part(group, new THREE.CylinderGeometry(7, 7, 196, 6), '#4fa9df', 0.42, [0, 14, 7], true);
  part(group, new THREE.CylinderGeometry(7, 2.2, 26, 24), '#e6c08d', 0.8, [0, -97, 7], true);
  part(group, new THREE.CylinderGeometry(2.3, 0.4, 9, 16), '#2f7fb4', 0.5, [0, -114, 7], true);
  part(group, new THREE.CylinderGeometry(7.3, 7.3, 7, 24), '#f5efe0', 0.5, [0, 98, 7], true);
  part(group, new THREE.CylinderGeometry(7, 6.4, 8, 24), '#24618c', 0.42, [0, 116, 7], true);
}

function pen(group: THREE.Group) {
  const handle = [[0, 126], [3.2, 124], [4.6, 90], [6.8, 20], [8.4, -38], [7.4, -60], [0, -60]].map(([radius, y]) => new THREE.Vector2(radius, y));
  part(group, new THREE.LatheGeometry(handle.reverse(), 28), '#a3271c', 0.25, [0, 0, 9], true);
  part(group, new THREE.CylinderGeometry(6.6, 5.4, 20, 28), '#d8b45c', 0.32, [0, -69, 9], true);
  const nib = new THREE.Shape([[-5, 0], [-5.6, -16], [-0.5, -42], [0.5, -42], [5.6, -16], [5, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  nib.holes.push(new THREE.Path().absarc(0, -17, 1.5, 0, Math.PI * 2));
  part(group, new THREE.ExtrudeGeometry(nib, { depth: 1.2, bevelEnabled: false }), '#cfd3d4', 0.28, [0, -76, 8], true);
}

function ring(outer: number, inner: number, depth: number) {
  const shape = new THREE.Shape().absarc(0, 0, outer, 0, Math.PI * 2);
  shape.holes.push(new THREE.Path().absarc(0, 0, inner, 0, Math.PI * 2));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 1.2, bevelThickness: 1.2, bevelSegments: 2, curveSegments: 72 });
}

function tape(group: THREE.Group) {
  part(group, ring(54, 41, 30), '#e8d49c', 0.72, [0, 0, 1], true);
  for (const radius of [44, 47, 50]) part(group, ring(radius + 0.35, radius, 30.6), '#c9b071', 0.8, [0, 0, 1.2], true);
  part(group, ring(40, 36, 28), '#9a7448', 0.9, [0, 0, 1], true);
}

function ink(group: THREE.Group) {
  part(group, new RoundedBoxGeometry(82, 82, 52, 5, 12), '#13202b', 0.12, [0, 0, 26], true);
  part(group, new THREE.CylinderGeometry(27, 28, 26, 48), '#0c0d0f', 0.35, [0, 0, 66]);
  part(group, ring(27.5, 22, 2), '#26282c', 0.3, [0, 0, 79], true);
  part(group, new THREE.CircleGeometry(16, 48), '#d9331f', 0.5, [0, 0, 80], true);
}

const makers: Record<PropKind, (group: THREE.Group) => void> = { lapis: pencil, pena: pen, fita: tape, tinta: ink };

export function buildProp(kind: PropKind) {
  const group = new THREE.Group();
  makers[kind](group);
  return group;
}
