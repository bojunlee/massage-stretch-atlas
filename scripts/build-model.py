"""把 Z-Anatomy 的肌肉、骨骼與皮膚分區轉成網頁用的 glb（Draco 壓縮）。

頭部用皮膚包住，看起來像人體模型而不是解剖標本：被皮膚蓋住的頭頸部肌肉與頭部內的骨骼不匯出。

用法（在專案根目錄）：
  blender -b --disable-autoexec model-source/Z-Anatomy/Startup.blend \
    --python scripts/build-model.py -- public/models/body.glb

網格命名規則：<種類>__<名稱>__<側>
  種類：M（肌肉）、B（骨骼）、S（頭部皮膚，不可點選）、A（身體皮膚分區，按摩部位模式用）
  名稱：Z-Anatomy 英文名稱，非英數字元換成底線，連續底線合併、去掉頭尾底線
  側：L、R，或 C（原名沒有 .l / .r 後綴）
前端解析網格名稱時必須使用相同的整理規則。
"""

import re
import sys
from collections import Counter

import bmesh
import bpy
from mathutils import Vector

MUSCLE_COLLECTION = '4: Muscular system'
BONE_COLLECTION = '1: Skeletal system'
SKIN_COLLECTION = '9: Regions of human body'

NOT_SKIN = re.compile(r'hair|eyelash|nail plate|perionyx', re.IGNORECASE)
# 使用者要求不顯示生殖器；這塊皮膚分區就是陰莖與陰囊的外形。
# 不直接移除（會留下空洞），而是固定外緣、把內部抹平成順著邊界的曲面再匯出
GENITAL_SKIN = {'Urogenital region'}
GENITAL_SMOOTH_ITERATIONS = 3000
PATCH_COLUMNS = 48
PATCH_ROWS = 12

MUSCLE_EXCLUDE = re.compile(r'bursa|fascia|sheath|retinacul|septum|synovial|ligament', re.IGNORECASE)

HEAD_SKIN = {
    'Frontal region', 'Parietal region', 'Occipital region', 'Temporal region', 'Orbital region',
    'Infra-orbital region', 'Nasal region', 'Oral region', 'Mental region', 'Buccal region',
    'Zygomatic region', 'Parotideomasseteric region', 'Auricular region', 'Mastoid region',
    'Angle of mouth', 'Labial commissure', 'Philtrum', 'Tubercle of upper lip', 'Mentolabial sulcus',
    'Nasolabial sulcus', 'Eyebrow', 'Anterior notch of auricle', 'Antihelix', 'Antitragus', 'Apex of auricle',
    'Auricular tubercle', 'Cavity of concha', 'Concha of auricle', 'Crura of antihelix', 'Cymba conchae',
    'Eminentia conchae', 'Eminentia fossae triangularis', 'Eminentia scaphae', 'Fossa antihelica', 'Helix',
    'Intertragic incisure', 'Lobule of auricle', 'Posterior auricular groove', 'Scapha', 'Tragus',
    'Triangular fossa', 'Submandibular triangle', 'Submental triangle',
}

# 臉部、咀嚼、眼、舌、舌骨、喉、咽的肌肉與頸闊肌：在頭部皮膚底下或會擋住頸部肌肉
HEAD_MUSCLES = {
    'Frontalis muscle',
    'Occipitalis muscle',
    'Temporoparietalis muscle',
    'Epicranial aponeurosis',
    'Procerus muscle',
    'Corrugator supercilii',
    'Nasalis muscle',
    'Depressor septi nasi',
    'Orbital part of orbicularis oculi',
    'Palpebral part of orbicularis oculi',
    'Levator labii superioris',
    'Levator nasolabialis',
    'Levator anguli oris',
    'Zygomaticus major muscle',
    'Zygomaticus minor muscle',
    'Risorius muscle',
    'Bucinator',
    'Orbicularis oris muscle',
    'Depressor anguli oris',
    'Depressor labii inferioris',
    'Mentalis muscle',
    'Platysma',
    'Temporalis muscle',
    'Superficial part of masseter',
    'Deep part of masseter',
    'Medial pterygoid muscle',
    'Superior head of lateral pterygoid muscle',
    'Inferior head of lateral pterygoid muscle',
    'Superior rectus muscle',
    'Inferior rectus muscle',
    'Medial rectus muscle',
    'Lateral rectus muscle',
    'Superior oblique muscle',
    'Inferior oblique muscle',
    'Trochlea of superior oblique muscle',
    'Common tendinous ring',
    'Levator palpebrae superioris',
    'Superior tarsus',
    'Inferior tarsus',
    'Genioglossus muscle',
    'Hyoglossus muscle',
    'Geniohyoid muscle',
    'Mylohyoid muscle',
    'Anterior belly of digastric muscle',
    'Posterior belly of digastric muscle',
    'Intermediate tendon of digastric muscle',
    'Stylohyoid muscle',
    'Omohyoid muscle',
    'Sternohyoid muscle',
    'Sternothyroid muscle',
    'Thyrohyoid muscle',
    'Stylopharyngeus muscle',
    'Palatopharyngeus muscle',
    'Superior pharyngeal constrictor',
    'Middle pharyngeal constrictor',
    'Inferior pharyngeal constrictor',
    'Posterior crico-arytenoid muscle',
    'Lateral crico-arytenoid muscle',
    'Transverse arytenoid muscle',
    'Ary-epiglottic part of oblique arytenoid muscle',
    'Straight part of cricothyroid muscle',
    'Oblique part of cricothyroid muscle',
    'External part of thyro-arytenoid muscle',
    'Thyro-epiglottic part of thyro-arytenoid muscle',
}

DECIMATE_RATIO = {'M': 0.1, 'B': 0.1, 'S': 1.0, 'A': 1.0}

SIDE_SUFFIX = {'.l': 'L', '.r': 'R'}
LABEL_SUFFIX = re.compile(r'\.[a-z]$')


def sanitize(name: str) -> str:
    return re.sub(r'_+', '_', re.sub(r'[^A-Za-z0-9]', '_', name)).strip('_')


def split_side(name: str):
    for suffix, side in SIDE_SUFFIX.items():
        if name.endswith(suffix):
            return name[: -len(suffix)], side
    if LABEL_SUFFIX.search(name):
        return None, None
    return name, 'C'


HEAD_MUSCLE_NAMES = {sanitize(name) for name in HEAD_MUSCLES}


def candidates(objects, kind: str):
    for obj in objects:
        # Z-Anatomy 範本把多數肌肉的 hide_render 關掉（只在視窗瀏覽），所以用視窗可見性判斷
        if obj.type != 'MESH' or obj.hide_get() or len(obj.data.polygons) == 0:
            continue
        base, side = split_side(obj.name)
        if base is None:
            continue
        if kind == 'M' and (MUSCLE_EXCLUDE.search(base) or sanitize(base) in HEAD_MUSCLE_NAMES):
            continue
        if kind == 'S' and base not in HEAD_SKIN:
            continue
        if kind == 'A' and (base in HEAD_SKIN or base in GENITAL_SKIN or NOT_SKIN.search(base)):
            continue
        yield obj, f'{kind}__{sanitize(base)}__{side}'


def world_bounds(objects):
    corners = [obj.matrix_world @ Vector(corner) for obj in objects for corner in obj.bound_box]
    low = Vector((min(c.x for c in corners), min(c.y for c in corners), min(c.z for c in corners)))
    high = Vector((max(c.x for c in corners), max(c.y for c in corners), max(c.z for c in corners)))
    return low, high


def center_of(obj):
    low, high = world_bounds([obj])
    return (low + high) / 2


def inside(point, bounds):
    low, high = bounds
    return all(low[i] <= point[i] <= high[i] for i in range(3))


# 這塊皮膚是一條環帶：前方一圈接恥骨區，後下方一圈接會陰。
# 只取這兩圈外緣，在中間重新鋪一條網格帶再抹平：原本的陰莖是管狀網格，直接壓平會摺疊出皺褶。
# 用沒套修改器的原始曲面，因為 Solidify 會把它變成沒有外緣的封閉厚殼
def smoothed_patch(base):
    bm = bmesh.new()
    for suffix in ('.l', '.r'):
        obj = bpy.data.objects[base + suffix]
        mesh = obj.data.copy()
        mesh.transform(obj.matrix_world)
        bm.from_mesh(mesh)
        bpy.data.meshes.remove(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    loops = boundary_loops(bm)
    bm.free()
    if len(loops) != 2:
        raise RuntimeError(f'{base} 的外緣有 {len(loops)} 圈，預期是 2 圈')
    front = resample(loops[0], PATCH_COLUMNS)
    back = align(front, resample(loops[1], PATCH_COLUMNS))

    bm = bmesh.new()
    rows = [
        [bm.verts.new(f.lerp(k, t / PATCH_ROWS)) for f, k in zip(front, back)]
        for t in range(PATCH_ROWS + 1)
    ]
    for upper, lower in zip(rows, rows[1:]):
        for i in range(PATCH_COLUMNS):
            j = (i + 1) % PATCH_COLUMNS
            bm.faces.new((upper[i], upper[j], lower[j], lower[i]))
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    free = [v for row in rows[1:-1] for v in row]
    for _ in range(GENITAL_SMOOTH_ITERATIONS):
        moved = [sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges) for v in free]
        for v, co in zip(free, moved):
            v.co = co
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    print(f'[build-model] 抹平 {base}：外緣 {[len(l) for l in loops]} 個頂點，重鋪 {len(bm.verts)} 個頂點')
    mesh = bpy.data.meshes.new(base)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def boundary_loops(bm):
    edges = [e for e in bm.edges if e.is_boundary]
    neighbors = {}
    for e in edges:
        a, b = e.verts
        neighbors.setdefault(a, []).append(b)
        neighbors.setdefault(b, []).append(a)
    if len(neighbors) != len(edges) or any(len(n) != 2 for n in neighbors.values()):
        raise RuntimeError('外緣不是由封閉的圈組成，無法抹平')
    loops, visited = [], set()
    for start in neighbors:
        if start in visited:
            continue
        loop, prev, cur = [start], None, start
        visited.add(start)
        while True:
            nxt = next(v for v in neighbors[cur] if v is not prev)
            if nxt is start:
                break
            loop.append(nxt)
            visited.add(nxt)
            prev, cur = cur, nxt
        loops.append([v.co.copy() for v in loop])
    return loops


def resample(loop, count):
    closed = loop + loop[:1]
    lengths = [(a - b).length for a, b in zip(closed, closed[1:])]
    total = sum(lengths)
    points, walked, i = [], 0.0, 0
    for n in range(count):
        target = total * n / count
        while walked + lengths[i] < target:
            walked += lengths[i]
            i += 1
        points.append(closed[i].lerp(closed[i + 1], (target - walked) / lengths[i]))
    return points


# 兩圈的起點與繞行方向要對齊，網格帶才不會扭轉
def align(reference, loop):
    candidates = [loop, loop[::-1]]
    shifts = [c[k:] + c[:k] for c in candidates for k in range(len(c))]
    return min(shifts, key=lambda c: sum((a - b).length_squared for a, b in zip(reference, c)))


def main():
    output = sys.argv[sys.argv.index('--') + 1]
    depsgraph = bpy.context.evaluated_depsgraph_get()

    skin = list(candidates(bpy.data.collections[SKIN_COLLECTION].all_objects, 'S'))
    head_bounds = world_bounds([obj for obj, _ in skin])
    bones = [
        (obj, name)
        for obj, name in candidates(bpy.data.collections[BONE_COLLECTION].objects, 'B')
        if not inside(center_of(obj), head_bounds)
    ]
    body = list(candidates(bpy.data.collections[SKIN_COLLECTION].all_objects, 'A'))
    targets = list(candidates(bpy.data.collections[MUSCLE_COLLECTION].objects, 'M')) + bones + skin + body

    duplicates = [name for name, count in Counter(name for _, name in targets).items() if count > 1]
    if duplicates:
        print(f'[build-model] 名稱重複，保留第一個：{duplicates}')

    export_collection = bpy.data.collections.new('Export')
    bpy.context.scene.collection.children.link(export_collection)

    seen = set()
    for obj, name in targets:
        if name in seen:
            continue
        seen.add(name)
        mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph))
        mesh.transform(obj.matrix_world)
        mesh.materials.clear()
        new_obj = bpy.data.objects.new(name, mesh)
        export_collection.objects.link(new_obj)
        if DECIMATE_RATIO[name[0]] < 1:
            decimate = new_obj.modifiers.new('Decimate', 'DECIMATE')
            decimate.ratio = DECIMATE_RATIO[name[0]]

    for base in GENITAL_SKIN:
        export_collection.objects.link(bpy.data.objects.new(f'A__{sanitize(base)}__C', smoothed_patch(base)))

    bpy.ops.object.select_all(action='DESELECT')
    for obj in export_collection.objects:
        obj.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=output,
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_materials='NONE',
        export_texcoords=False,
        export_normals=True,
        export_yup=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )

    counts = Counter(obj.name[0] for obj in export_collection.objects)
    print(f'[build-model] 匯出 {output}：肌肉 {counts["M"]} 個、骨骼 {counts["B"]} 個、頭部皮膚 {counts["S"]} 個、身體皮膚分區 {counts["A"]} 個網格')


main()
