import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createCatalog, hasAreaContent, sanitizeMeshName } from './catalog';
import type { ContentData } from './types';
import { validateContent } from './validate';
import content from './muscles.json';
import areaContent from './areas.json';
import problemContent from './problems.json';

const publicDir = join(import.meta.dirname, '../../public');

function modelMeshNames(): string[] {
  const glb = readFileSync(join(publicDir, 'models/body.glb'));
  const jsonLength = glb.readUInt32LE(12);
  const gltf = JSON.parse(glb.subarray(20, 20 + jsonLength).toString('utf8')) as { nodes: { name: string }[] };
  return gltf.nodes.map((node) => node.name);
}

describe('實際內容檔', () => {
  it('通過格式驗證，且引用的影片都存在', () => {
    expect(
      validateContent({ ...content, ...areaContent, ...problemContent }, (path) => existsSync(join(publicDir, path))),
    ).toEqual([]);
  });

  it('每個部位列出的皮膚分區、以及不可點選清單中的皮膚分區，都存在於 3D 模型中', () => {
    const modelRegions = new Set(modelMeshNames().map((name) => name.replace(/^A__(.+)__[LRC]$/, '$1')));
    const listed = [
      ...areaContent.areas.flatMap((area) => area.skinRegions.map((region) => ({ owner: area.id, region }))),
      ...areaContent.excludedSkinRegions.map((region) => ({ owner: '不可點選清單', region })),
    ];

    const missing = listed
      .filter(({ region }) => !modelRegions.has(sanitizeMeshName(region)))
      .map(({ owner, region }) => `${owner}: ${region}`);

    expect(missing).toEqual([]);
  });

  it('3D 模型中的每個身體皮膚網格，除了不可點選清單中的，都能解析到部位', () => {
    const catalog = createCatalog({ ...content, ...areaContent } as ContentData);
    const excluded = new Set(areaContent.excludedSkinRegions.map((region) => `A__${sanitizeMeshName(region)}`));

    const unresolved = modelMeshNames()
      .filter((name) => name.startsWith('A__') && !catalog.resolveAreaMesh(name))
      .map((name) => name.replace(/__[LRC]$/, ''))
      .filter((name) => !excluded.has(name));

    expect([...new Set(unresolved)]).toEqual([]);
  });

  it('每個部位、肌肉的手法與拉伸，以及每個常見問題，都附上研究實證（沒有依據也要標「缺乏依據」）', () => {
    const items = [
      ...areaContent.areas.flatMap((a) => [
        ...a.techniques.map((t, i) => ({ owner: `${a.id} 手法 #${i + 1}`, evidence: t.evidence })),
        ...a.stretches.map((s) => ({ owner: `${a.id} 拉伸 ${s.name}`, evidence: s.evidence })),
      ]),
      ...content.muscles.flatMap((m) => [
        ...m.techniques.map((t, i) => ({ owner: `${m.id} 手法 #${i + 1}`, evidence: t.evidence })),
        ...m.stretches.map((s) => ({ owner: `${m.id} 拉伸 ${s.name}`, evidence: s.evidence })),
      ]),
      ...problemContent.problems.map((p) => ({ owner: `常見問題 ${p.id}`, evidence: p.evidence })),
    ];

    expect(items.filter((item) => !item.evidence).map((item) => item.owner)).toEqual([]);
  });

  it('5 個常見問題都已收錄', () => {
    expect(problemContent.problems.map((p) => p.title)).toEqual([
      '長時間握滑鼠／打字',
      '長時間搬重物',
      '長時間久坐',
      '低頭滑手機',
      '長時間久站',
    ]);
  });

  it('27 個按摩部位都已收錄，而且都有教學內容（沒有「內容建置中」的部位）', () => {
    const catalog = createCatalog({ ...content, ...areaContent } as ContentData);

    expect(areaContent.areas).toHaveLength(27);
    expect(areaContent.areas.filter((area) => !hasAreaContent(catalog.getArea(area.id)!)).map((a) => a.id)).toEqual([]);
  });

  it('每塊肌肉列出的網格、以及排除清單中的網格，都存在於 3D 模型中', () => {
    const modelMeshes = new Set(modelMeshNames().map((name) => name.replace(/^M__(.+)__[LRC]$/, '$1')));
    const listed = [
      ...[...content.muscles, ...content.nameOnly].flatMap((m) => m.meshes.map((mesh) => ({ owner: m.id, mesh }))),
      ...content.excludedMeshes.map((mesh) => ({ owner: '排除清單', mesh })),
    ];

    const missing = listed
      .filter(({ mesh }) => !modelMeshes.has(sanitizeMeshName(mesh)))
      .map(({ owner, mesh }) => `${owner}: ${mesh}`);

    expect(missing).toEqual([]);
  });

  it('3D 模型中的每個肌肉網格，除了排除清單中的，都能解析到目錄中的肌肉', () => {
    const catalog = createCatalog(content as ContentData);
    const excluded = new Set(content.excludedMeshes.map((mesh) => `M__${sanitizeMeshName(mesh)}`));

    const unresolved = modelMeshNames()
      .filter((name) => name.startsWith('M__') && !catalog.resolveMesh(name))
      .map((name) => name.replace(/__[LRC]$/, ''))
      .filter((name) => !excluded.has(name));

    expect([...new Set(unresolved)]).toEqual([]);
  });
});
