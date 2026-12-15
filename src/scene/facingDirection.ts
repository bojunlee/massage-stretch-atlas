import { Matrix3, Raycaster, Vector3, type Mesh, type Object3D } from 'three';

// 依序是正面、背面、四個斜角、兩側；分數差不多時取排在前面的，讓部位盡量從正面或背面看
const CANDIDATE_DEGREES = [0, 180, 45, -45, 135, -135, 90, -90];
const SAMPLE_COUNT = 48;
const TIE_TOLERANCE = 0.05;

function samplesOf(targets: Mesh[]) {
  const perMesh = Math.ceil(SAMPLE_COUNT / targets.length);
  return targets.flatMap((mesh) => {
    const positions = mesh.geometry.attributes.position;
    const normals = mesh.geometry.attributes.normal;
    const normalMatrix = new Matrix3().getNormalMatrix(mesh.matrixWorld);
    const step = Math.max(1, Math.floor(positions.count / perMesh));
    const samples: { point: Vector3; normal: Vector3 }[] = [];
    for (let i = 0; i < positions.count; i += step) {
      samples.push({
        point: new Vector3().fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld),
        normal: new Vector3().fromBufferAttribute(normals, i).applyMatrix3(normalMatrix).normalize(),
      });
    }
    return samples;
  });
}

/**
 * 從哪個水平方向看過去，最能正面看到 targets。
 * 皮膚分區是薄薄一片，又多半左右成對，無法從網格中心相對身體中心的位置判斷它朝哪邊，
 * 所以從幾個候選方向實際投射光線：沒被 occluders 擋住的取樣點，越正對鏡頭得分越高。
 * 法線取絕對值，因為部分皮膚網格的法線朝內。
 */
export function facingDirection(targets: Mesh[], occluders: Object3D[], center: Vector3, distance: number): Vector3 {
  const samples = samplesOf(targets);
  const targetSet = new Set<Object3D>(targets);
  const raycaster = new Raycaster();
  const scored = CANDIDATE_DEGREES.map((degrees) => {
    const angle = (degrees * Math.PI) / 180;
    const direction = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    const camera = center.clone().addScaledVector(direction, distance);
    let score = 0;
    for (const { point, normal } of samples) {
      const ray = point.clone().sub(camera);
      raycaster.far = ray.length() + 1e-3;
      raycaster.set(camera, ray.normalize());
      const hit = raycaster.intersectObjects(occluders, false)[0];
      if (!hit || targetSet.has(hit.object)) score += Math.abs(normal.dot(ray));
    }
    return { direction, score };
  });
  const best = Math.max(...scored.map((s) => s.score));
  return scored.find((s) => s.score >= best * (1 - TIE_TOLERANCE))!.direction;
}
