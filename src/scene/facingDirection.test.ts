import { describe, expect, it } from 'vitest';
import { BoxGeometry, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import { facingDirection } from './facingDirection';

const material = new MeshBasicMaterial({ side: DoubleSide });

function box(width: number, height: number, depth: number, x: number, z: number) {
  const mesh = new Mesh(new BoxGeometry(width, height, depth), material);
  mesh.position.set(x, 0, z);
  mesh.updateMatrixWorld();
  return mesh;
}

/** 貼在手臂表面的薄皮膚片；rotationY 決定朝向（0 朝前 +z） */
function patch(x: number, z: number, rotationY: number) {
  const mesh = new Mesh(new PlaneGeometry(0.08, 0.3, 4, 4), material);
  mesh.position.set(x, 0, z);
  mesh.rotation.y = rotationY;
  mesh.updateMatrixWorld();
  return mesh;
}

// 軀幹前後較厚、雙臂垂在兩側且稍微偏後，跟模型一樣：左右成對的部位合起來的中心 x 為 0、z 只比身體中心偏一點點
const torso = box(0.34, 0.6, 0.24, 0, 0.04);
const leftArm = box(0.08, 0.6, 0.08, 0.24, -0.02);
const rightArm = box(0.08, 0.6, 0.08, -0.24, -0.02);
const body = [torso, leftArm, rightArm];

function facing(patches: Mesh[]) {
  const center = new Vector3();
  patches.forEach((p) => center.add(p.position));
  center.divideScalar(patches.length);
  return facingDirection(patches, [...body, ...patches], center, 1.5);
}

describe('對焦時鏡頭朝向', () => {
  // 2026-12-15 bug：點選「上臂前側」時鏡頭轉到人體背面
  it('左右成對、位在前面的部位，即使中心比身體中心偏後，也從正面看', () => {
    const front = [patch(0.24, 0.021, 0), patch(-0.24, 0.021, 0)];

    expect(facing(front).z).toBeGreaterThan(0.9);
  });

  it('左右成對、位在後面的部位從背面看', () => {
    const back = [patch(0.24, -0.061, Math.PI), patch(-0.24, -0.061, Math.PI)];

    expect(facing(back).z).toBeLessThan(-0.9);
  });

  it('左右成對、位在外側的部位從側面看', () => {
    const outer = [patch(0.281, -0.02, Math.PI / 2), patch(-0.281, -0.02, -Math.PI / 2)];

    expect(Math.abs(facing(outer).x)).toBeGreaterThan(0.9);
  });

  it('回傳水平的單位向量', () => {
    const direction = facing([patch(0.24, 0.021, 0), patch(-0.24, 0.021, 0)]);

    expect(direction.y).toBe(0);
    expect(direction.length()).toBeCloseTo(1);
  });
});
