import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { Box3, Color, DoubleSide, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Layer } from '../content/types';
import { DISPLAY_MODES, type DisplayMode } from '../selection/selection';
import { facingDirection } from './facingDirection';

const MODEL_URL = `${import.meta.env.BASE_URL}models/body.glb`;
const DRACO_URL = `${import.meta.env.BASE_URL}draco/`;

const CAMERA_FOV = 35;
const CLICK_DRAG_TOLERANCE_PX = 4;

type View = 'front' | 'back' | 'left' | 'right';

const VIEWS: { id: View; label: string; direction: [number, number, number] }[] = [
  { id: 'front', label: '正面', direction: [0, 0, 1] },
  { id: 'back', label: '背面', direction: [0, 0, -1] },
  { id: 'left', label: '左側', direction: [1, 0, 0] },
  { id: 'right', label: '右側', direction: [-1, 0, 0] },
];

const MUSCLE_GREY = '#b8bdc3';

const muscleMaterial = new MeshStandardMaterial({ color: new Color(MUSCLE_GREY), roughness: 0.6 });
const boneMaterial = new MeshStandardMaterial({ color: new Color('#d6d8da'), roughness: 0.8 });
// 皮膚分區有部分網格的法線朝內：雙面算繪避免變黑，也讓點擊與 hover 打得到朝內的面（Raycaster 依材質的 side 判斷）
const skinMaterial = new MeshStandardMaterial({ color: new Color('#c9cdd1'), roughness: 0.7, side: DoubleSide });
const highlightMaterial = new MeshStandardMaterial({
  color: new Color('#f5b041'),
  emissive: new Color('#7a4a00'),
  roughness: 0.5,
  side: DoubleSide,
});
const hoverMaterial = new MeshStandardMaterial({
  color: new Color('#9ccaf2'),
  emissive: new Color('#1f4f7f'),
  roughness: 0.5,
  side: DoubleSide,
});
const translucentMuscleMaterial = new MeshStandardMaterial({
  color: new Color(MUSCLE_GREY),
  roughness: 0.6,
  transparent: true,
  opacity: 0.12,
  depthWrite: false,
});


export interface MeshInfo {
  id: string;
  label: string;
  /** 肌肉的分層；按摩部位沒有分層 */
  layer?: Layer;
}

export interface FocusRequest {
  id: string;
  version: number;
}

interface Props {
  /** 把網格名稱對應到可點選的肌肉或按摩部位；回傳 undefined 表示不可點選 */
  describeMesh: (meshName: string) => MeshInfo | undefined;
  selectedId: string | null;
  /** 和選取的部位一樣亮起來的其他部位，例如打開常見問題時的所有步驟部位；第一個是第一步 */
  highlightedIds: string[];
  onSelect: (id: string) => void;
  focus: FocusRequest | null;
  mode: DisplayMode;
  hiddenMuscleIds: string[];
  onSetMode: (mode: DisplayMode) => void;
  onHideSelected: () => void;
  onShowAll: () => void;
}

function loadModel(onProgress: (ratio: number) => void): Promise<Group> {
  const draco = new DRACOLoader().setDecoderPath(DRACO_URL);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  return new Promise((resolve, reject) => {
    loader.load(
      MODEL_URL,
      (gltf) => {
        draco.dispose();
        resolve(gltf.scene);
      },
      (e) => e.total > 0 && onProgress(e.loaded / e.total),
      reject,
    );
  });
}

function baseMaterial(mesh: Mesh) {
  if (mesh.name.startsWith('M__')) return muscleMaterial;
  return mesh.name.startsWith('S__') || mesh.name.startsWith('A__') ? skinMaterial : boneMaterial;
}

// 按摩部位模式只畫皮膚（頭部 S、身體分區 A）；肌肉模式不畫身體分區
function isShownIn(mode: DisplayMode, meshName: string): boolean {
  const isSkin = meshName.startsWith('S__') || meshName.startsWith('A__');
  return mode === '按摩部位' ? isSkin : !meshName.startsWith('A__');
}

function meshesOf(model: Group): Mesh[] {
  const meshes: Mesh[] = [];
  model.traverse((obj) => {
    if (obj instanceof Mesh) meshes.push(obj);
  });
  return meshes;
}

interface Framing {
  center: Vector3;
  distance: number;
}

interface CameraRigProps {
  framing: Framing;
  view: View;
  viewVersion: number;
  focus: FocusRequest | null;
  boundsOf: (muscleId: string) => Box3 | undefined;
  /** 部位該從哪個方向看；回傳 undefined 時改用網格中心相對身體中軸的方向 */
  facingOf: (id: string, center: Vector3, distance: number) => Vector3 | undefined;
  /** 沒有選取也沒有亮起任何部位 */
  idle: boolean;
  /** 從有選取變成沒有選取時呼叫，帶著目前最接近的那一面 */
  onIdle: (nearest: View) => void;
}

function CameraRig({ framing, view, viewVersion, focus, boundsOf, facingOf, idle, onIdle }: CameraRigProps) {
  const { camera, gl } = useThree();
  const controls = useRef<OrbitControls | null>(null);

  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement);
    c.enableDamping = true;
    // 模型固定在原位，只能左鍵旋轉、滾輪縮放；選取部位或肌肉時程式仍會移動旋轉中心去對焦
    c.enablePan = false;
    c.minDistance = framing.distance * 0.15;
    c.maxDistance = framing.distance * 3;
    controls.current = c;
    let frame = requestAnimationFrame(function tick() {
      c.update();
      frame = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(frame);
      c.dispose();
    };
  }, [camera, gl, framing]);

  useEffect(() => {
    const direction = VIEWS.find((v) => v.id === view)!.direction;
    camera.position.copy(framing.center).addScaledVector(new Vector3(...direction), framing.distance);
    controls.current?.target.copy(framing.center);
    controls.current?.update();
  }, [camera, framing, view, viewVersion]);

  useEffect(() => {
    const bounds = focus && boundsOf(focus.id);
    if (!bounds) return;
    const center = bounds.getCenter(new Vector3());
    const size = bounds.getSize(new Vector3()).length();
    const distance = Math.max(size * 2.5, framing.distance * 0.35);
    // 從身體中軸往肌肉所在方向看過去，背部肌肉就會從背面看、胸部肌肉從正面看
    const outward = new Vector3(center.x - framing.center.x, 0, center.z - framing.center.z);
    const direction =
      facingOf(focus.id, center, distance) ??
      (outward.length() > 1e-3 ? outward.normalize() : camera.position.clone().sub(controls.current!.target).normalize());
    camera.position.copy(center).addScaledVector(direction, distance);
    controls.current?.target.copy(center);
    controls.current?.update();
  }, [camera, framing, focus, boundsOf, facingOf]);

  // 取消選取時拉回全身，保持目前看的那一面；模型不能平移，不拉回的話會停在剛才對焦的位置
  const wasIdle = useRef(idle);
  useEffect(() => {
    if (idle && !wasIdle.current && controls.current) {
      const looking = camera.position.clone().sub(controls.current.target).setY(0);
      const nearest = VIEWS.reduce((a, b) =>
        new Vector3(...b.direction).dot(looking) > new Vector3(...a.direction).dot(looking) ? b : a,
      );
      onIdle(nearest.id);
    }
    wasIdle.current = idle;
  }, [camera, idle, onIdle]);

  return null;
}

export function Viewer({
  describeMesh,
  selectedId,
  highlightedIds,
  onSelect,
  focus,
  mode,
  hiddenMuscleIds,
  onSetMode,
  onHideSelected,
  onShowAll,
}: Props) {
  const [model, setModel] = useState<Group | null>(null);
  const [framing, setFraming] = useState<Framing | null>(null);
  const [progress, setProgress] = useState(0);
  const [view, setView] = useState<View>('front');
  const [viewVersion, setViewVersion] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const tooltip = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    let cancelled = false;
    loadModel(setProgress).then((scene) => {
      if (cancelled) return;
      const box = new Box3().setFromObject(scene);
      const size = box.getSize(new Vector3());
      const fitHeight = (Math.max(size.x, size.y, size.z) / 2 / Math.tan((CAMERA_FOV / 2) * (Math.PI / 180))) * 1.1;
      setFraming({ center: box.getCenter(new Vector3()), distance: fitHeight });
      setModel(scene);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const index = useMemo(() => {
    const infoByMesh = new Map<Mesh, MeshInfo>();
    const meshesById = new Map<string, Mesh[]>();
    for (const mesh of model ? meshesOf(model) : []) {
      const info = describeMesh(mesh.name);
      if (!info) continue;
      infoByMesh.set(mesh, info);
      meshesById.set(info.id, [...(meshesById.get(info.id) ?? []), mesh]);
    }
    return { infoByMesh, meshesById };
  }, [model, describeMesh]);

  const boundsOf = useMemo(
    () => (muscleId: string) => {
      const meshes = index.meshesById.get(muscleId);
      if (!meshes) return undefined;
      const box = new Box3();
      meshes.forEach((mesh) => box.expandByObject(mesh));
      return box;
    },
    [index],
  );

  // 按摩部位是薄薄的皮膚分區，從網格中心判斷不出朝向，改成實際看哪個方向最看得到；肌肉沿用中軸往外的方向
  const facingOf = useMemo(
    () => (id: string, center: Vector3, distance: number) => {
      const meshes = index.meshesById.get(id);
      if (!model || !meshes?.every((mesh) => mesh.name.startsWith('A__'))) return undefined;
      const skin = meshesOf(model).filter((mesh) => isShownIn('按摩部位', mesh.name));
      return facingDirection(meshes, skin, center, distance);
    },
    [model, index],
  );

  // 深層模式下，頭部皮膚與不是深層的肌肉（含未收錄的肌肉）變半透明，點擊與 hover 會穿過它們
  const passThrough = useRef(new Set<Mesh>());

  useEffect(() => {
    if (!model) return;
    passThrough.current.clear();
    for (const mesh of meshesOf(model)) {
      const info = index.infoByMesh.get(mesh);
      mesh.visible = isShownIn(mode, mesh.name) && !(mesh.name.startsWith('M__') && info && hiddenMuscleIds.includes(info.id));
      const coversDeep = mesh.name.startsWith('S__') || (mesh.name.startsWith('M__') && info?.layer !== '深層');
      if (mode === '肌肉・深層' && coversDeep) {
        passThrough.current.add(mesh);
        mesh.material = translucentMuscleMaterial;
      } else {
        mesh.material =
          info && (info.id === selectedId || highlightedIds.includes(info.id))
            ? highlightMaterial
            : info?.id === hoveredId
              ? hoverMaterial
              : baseMaterial(mesh);
      }
    }
  }, [model, index, selectedId, highlightedIds, hoveredId, mode, hiddenMuscleIds]);

  // 亮起一組部位時看全身，並轉到第一步所在的那一面：從第一步開始按
  const firstHighlighted = highlightedIds[0];
  useEffect(() => {
    if (!firstHighlighted) return;
    const bounds = boundsOf(firstHighlighted);
    if (!bounds) return;
    const center = bounds.getCenter(new Vector3());
    const facing = facingOf(firstHighlighted, center, bounds.getSize(new Vector3()).length() * 2.5);
    const best = facing
      ? VIEWS.reduce((a, b) => (new Vector3(...b.direction).dot(facing) > new Vector3(...a.direction).dot(facing) ? b : a))
      : VIEWS[0];
    setView(best.id);
    setViewVersion((v) => v + 1);
  }, [firstHighlighted, boundsOf, facingOf]);

  // three 的 Raycaster 不看 visible，所以被隱藏的網格也要手動略過
  const isPassThrough = (mesh: Mesh) => !mesh.visible || passThrough.current.has(mesh);

  const hideTooltip = () => {
    if (tooltip.current) tooltip.current.hidden = true;
    if (section.current) section.current.style.cursor = '';
    setHoveredId(null);
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (isPassThrough(e.object as Mesh)) return hideTooltip();
    e.stopPropagation();
    const info = index.infoByMesh.get(e.object as Mesh);
    if (!info || !tooltip.current || !section.current) return hideTooltip();
    const rect = section.current.getBoundingClientRect();
    tooltip.current.textContent = info.label;
    tooltip.current.style.transform = `translate(${e.clientX - rect.left + 12}px, ${e.clientY - rect.top + 12}px)`;
    tooltip.current.hidden = false;
    section.current.style.cursor = 'pointer';
    setHoveredId(info.id);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (isPassThrough(e.object as Mesh)) return;
    e.stopPropagation();
    if (e.delta > CLICK_DRAG_TOLERANCE_PX) return;
    const info = index.infoByMesh.get(e.object as Mesh);
    if (info) onSelect(info.id);
  };

  const changeView = (next: View) => {
    setView(next);
    setViewVersion((v) => v + 1);
  };

  const loaded = model !== null && framing !== null;

  return (
    <section ref={section} className="viewer" aria-label="3D 模型" aria-busy={!loaded}>
      <Canvas camera={{ fov: CAMERA_FOV, near: 0.01, far: 100 }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[2, 3, 4]} intensity={1.6} />
        <directionalLight position={[-2, 1, -4]} intensity={0.8} />
        {loaded && (
          <>
            <primitive
              object={model}
              onPointerMove={handlePointerMove}
              onPointerOut={hideTooltip}
              onClick={handleClick}
            />
            <CameraRig
              framing={framing}
              view={view}
              viewVersion={viewVersion}
              focus={focus}
              boundsOf={boundsOf}
              facingOf={facingOf}
              idle={!selectedId && highlightedIds.length === 0}
              onIdle={changeView}
            />
          </>
        )}
      </Canvas>

      <div ref={tooltip} className="mesh-tooltip" role="tooltip" hidden />

      {!loaded && (
        <div className="viewer-loading">
          <div
            role="progressbar"
            aria-label="模型載入中"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="progress"
          >
            <div className="progress-bar" style={{ width: `${progress * 100}%` }} />
          </div>
          <p>模型載入中 {Math.round(progress * 100)}%</p>
        </div>
      )}

      <div className="view-buttons">
        {VIEWS.map((v) => (
          <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => changeView(v.id)}>
            {v.label}
          </button>
        ))}
        <button type="button" onClick={() => changeView('front')}>
          重置視角
        </button>
      </div>

      <div className="layer-controls">
        <select
          aria-label="顯示模式"
          className="mode-select"
          value={mode}
          onChange={(e) => onSetMode(e.target.value as DisplayMode)}
        >
          {DISPLAY_MODES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        {mode !== '按摩部位' && (
          <>
            <button
              type="button"
              disabled={!selectedId || hiddenMuscleIds.includes(selectedId)}
              onClick={onHideSelected}
            >
              隱藏這塊肌肉
            </button>
            <button type="button" disabled={hiddenMuscleIds.length === 0} onClick={onShowAll}>
              全部顯示
            </button>
          </>
        )}
      </div>
    </section>
  );
}
