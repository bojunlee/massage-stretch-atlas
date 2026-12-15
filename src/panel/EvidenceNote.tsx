import type { Evidence } from '../content/types';

/** 研究實證：預設收起，只露出標題與依據標籤；展開後是一兩句說明，來源用小字列在下方 */
export function EvidenceNote({ evidence, title = '研究實證' }: { evidence: Evidence; title?: string }) {
  return (
    <aside className="evidence" aria-label={title}>
      <details>
        <summary className="evidence-heading">
          <strong>{title}</strong>
          <span className={`evidence-level evidence-level-${levelClass(evidence.level)}`}>{levelText(evidence.level)}</span>
        </summary>
        <p className="evidence-note">
          <small>標籤表示研究有多少、結論有多可靠，不代表效果大小。</small>
        </p>
        <p className="evidence-summary">{evidence.summary}</p>
        {evidence.sources.length > 0 && (
          <p className="evidence-sources">
            <small>
              來源：
              {evidence.sources.map((source, i) => (
                <span key={source.url}>
                  {i > 0 && '；'}
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.label}
                  </a>
                </span>
              ))}
            </small>
          </p>
        )}
      </details>
    </aside>
  );
}

// 資料沿用 GRADE 等級與依據名稱；畫面改用白話，避免「低」被讀成「效果低」
function levelText(level: Evidence['level']): string {
  return {
    中等: '研究：結論較可靠',
    低: '研究：初步',
    很低: '研究：很初步',
    間接證據: '推論自相關研究',
    臨床共識: '臨床常用',
    缺乏依據: '尚無研究',
  }[level];
}

function levelClass(level: Evidence['level']): string {
  return { 中等: 'moderate', 低: 'low', 很低: 'very-low', 間接證據: 'indirect', 臨床共識: 'consensus', 缺乏依據: 'none' }[level];
}
