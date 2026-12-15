// 用法：node scripts/build-content-review.cjs docs/content-review.md src/content/areas.json src/content/muscles.json src/content/problems.json
// 修改部位、常見問題或肌肉的研究實證後重跑，會取代審核清單中標記以下的段落（標記以上手寫的肌肉段落不受影響）。
// 產生「按摩部位」「常見問題」（如果有 problems.json）與「肌肉的研究實證」三段；肌肉只列實證，其餘內容仍在手寫段落
const fs = require('fs');
const [reviewFile, areasFile, musclesFile, problemsFile] = process.argv.slice(2);
const areas = JSON.parse(fs.readFileSync(areasFile, 'utf8')).areas;
const m = JSON.parse(fs.readFileSync(musclesFile, 'utf8'));
const muscleName = new Map([...m.muscles, ...m.nameOnly].map((x) => [x.id, x.nameZh]));
const areaName = new Map(areas.map((a) => [a.id, a.nameZh]));

/** 研究實證：等級、說明、來源（審核時請一併確認說明與來源是否相符） */
function evidenceLines(evidence) {
  if (!evidence) return [];
  const sources = evidence.sources.map((s) => `[${s.label}](${s.url})`).join('；');
  return [`  - 研究實證（${evidence.level}）：${evidence.summary}${sources ? `　來源：${sources}` : ''}`];
}

const out = [];
out.push('# 按摩部位', '');
out.push(`共 ${areas.length} 個部位，全部是草稿。部位的「簡介」只寫位置與常見不適；肌肉、淺深層關係、骨性標記寫在「基礎解剖」。全部確認後，該部位在 \`src/content/areas.json\` 的 \`reviewed\` 才會改成 \`true\`。`, '');
for (const a of areas) {
  out.push(`## ${a.nameZh}`, '');
  out.push(`- [ ] 已審核（分類：${a.category}；俗名：${a.aliases.join('、')}）`, '');
  out.push(`- **簡介**：${a.summary}`, '');
  out.push('**按摩手法**', '');
  for (const t of a.techniques) {
    out.push(`- **${t.type}${t.variant ? `（${t.variant}）` : ''}**（${t.clientPosition}；${t.pressureAndDuration}）`);
    out.push(`  - 步驟：${t.steps.join(' → ')}`);
    out.push(`  - 禁忌與注意：${t.contraindications.join('；')}`);
    out.push(...evidenceLines(t.evidence));
  }
  out.push('', '**拉伸教學**', '');
  for (const s of a.stretches) {
    out.push(`- **${s.name}**（維持 ${s.holdSeconds} 秒，${s.reps} 次 × ${s.sets} 組）`);
    out.push(`  - 步驟：${s.steps.join(' → ')}`);
    out.push(`  - 注意：${s.cautions.join('；')}`);
    out.push(...evidenceLines(s.evidence));
  }
  out.push('', '**基礎解剖**', '');
  for (const p of a.anatomy) out.push(`- ${p}`);
  out.push(`- 相關肌肉：${a.relatedMuscleIds.map((id) => muscleName.get(id) ?? id).join('、')}`);
  out.push('', '審核意見：', '', '');
}

if (problemsFile && fs.existsSync(problemsFile)) {
  const problems = JSON.parse(fs.readFileSync(problemsFile, 'utf8')).problems;
  out.push('# 常見問題', '');
  out.push(`共 ${problems.length} 個常見問題，全部是草稿。全部確認後，該問題在 \`src/content/problems.json\` 的 \`reviewed\` 才會改成 \`true\`。`, '');
  for (const p of problems) {
    out.push(`## ${p.title}`, '');
    out.push('- [ ] 已審核', '');
    out.push(`- **常見症狀**：${p.symptoms.join('；')}`, '');
    out.push('**按摩順序**', '');
    p.steps.forEach((s, i) => out.push(`${i + 1}. **${areaName.get(s.areaId) ?? s.areaId}**：${s.instruction}（${s.duration}）`));
    out.push('', '**回家拉伸**', '');
    for (const s of p.homeStretches) out.push(`- ${areaName.get(s.areaId) ?? s.areaId}：${s.stretchName}`);
    out.push('', '**注意事項**', '');
    for (const c of p.cautions) out.push(`- ${c}`);
    if (p.evidence) out.push('', '**研究怎麼說**', '', ...evidenceLines(p.evidence).map((line) => line.replace(/^  /, '')));
    out.push('', '審核意見：', '', '');
  }
}

out.push('# 肌肉的研究實證', '');
out.push('手寫的肌肉段落沒有列出研究實證，這裡依肌肉列出每個手法與拉伸的實證，審核時請一併確認說明與來源是否相符。', '');
for (const muscle of m.muscles) {
  out.push(`## ${muscle.nameZh} ${muscle.nameEn}`, '');
  for (const t of muscle.techniques) out.push(`- **手法：${t.type}**`, ...evidenceLines(t.evidence));
  for (const st of muscle.stretches) out.push(`- **拉伸：${st.name}**`, ...evidenceLines(st.evidence));
  out.push('');
}

const MARK = '<!-- 以下由 areas.json／problems.json 產生 -->';
const original = fs.readFileSync(reviewFile, 'utf8');
const head = original.includes(MARK) ? original.slice(0, original.indexOf(MARK)) : original.trimEnd() + '\n\n';
fs.writeFileSync(reviewFile, head + MARK + '\n\n' + out.join('\n').trimEnd() + '\n');
console.log('written');
