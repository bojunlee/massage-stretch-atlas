# 15: 27 個部位全部上 3D，加上清單與搜尋

**What to build:** 按摩部位模式下，27 個部位都能在 3D 上 hover 與點選，左側清單依部位分類（頸肩／背／腰臀／手臂／腿／胸）收合並顯示數量，搜尋支援部位的俗名（例如「小手臂」找到前臂、「屁股」找到臀）。在部位模式搜到肌肉名稱時，提示「這是肌肉名稱，請切換到肌肉模式」。還沒有內容的部位點選後顯示「內容建置中」。

參考：docs/spec-massage-areas.md（部位清單、分區歸屬規則）

**Blocked by:** 14

**Status:** done（2026-12-13，commit ee0e601）

- [x] 27 個部位都列在內容中，各自對應 Z-Anatomy 皮膚分區
- [x] 「肩上」先查網格範圍：大部分在後頸分區就把「後頸」改名「後頸與肩上」，分不清楚就問使用者
- [x] 有爭議的分區（脊柱帶、側胸、髖部外側、股三角、聽診三角、臀溝、胸前各小區）列給使用者決定後再歸類
- [x] 模型中每個 `A` 網格都歸屬某個部位或列在不可點選清單中（測試）
- [x] 清單依部位分類收合、標題顯示數量；俗名可搜尋到部位
- [x] 部位模式搜到肌肉名稱時顯示切換提示
- [x] 沒有內容的部位顯示「內容建置中」
- [x] 手動驗證：抽查膝蓋、手掌、前臂掌側、肩胛下方、臀、肩胛、腰、後頸與肩上、胸（從清單選取）的點選範圍與左右同亮；腹部、胸骨前、乳頭、脊柱帶點了沒有反應。其餘部位未逐一點選，hover 未檢查。

## 前置決定（2026-12-11，使用者確認「全部照建議」）

### 肩上

後頸分區（Posterior region of neck）往外延伸到三角肌上緣（x 0–0.146m），往下接到肩胛區頂端，涵蓋斜方肌上緣。所以「後頸」改名為「後頸與肩上」。

### 有爭議的分區

| 分區 | 決定 |
|---|---|
| Vertebral region（脊柱帶） | 不可點選 |
| Lateral region of thorax（側胸） | 併入肩胛下方 |
| Hip region（髖部外側） | 併入臀 |
| Femoral triangle（股三角） | 不可點選 |
| Triangle of auscultation（聽診三角） | 併入肩胛下方 |
| Gluteal fold（臀溝） | 併入臀 |
| Infraclavicular fossa、Deltopectoral triangle | 併入胸 |
| Mammary region | 併入胸（2026-12-13 改：原本不可點選，胸的高亮會有兩個乳頭大小的洞） |
| Presternal region、Inframammary region | 不可點選 |
| Greater／Lesser supraclavicular fossa（鎖骨上窩） | 不可點選 |

### 完整對應（模型中 78 個身體分區；Urogenital region 是抹平後的版本，側為 C）

- 後頸與肩上：Posterior region of neck
- 側頸：Lateral region of neck、Sternocleidomastoid region
- 肩膀：Deltoid region
- 肩胛：Scapular region
- 肩胛之間：Interscapular region
- 肩胛下方：Infrascapular region、Lateral region of thorax、Triangle of auscultation
- 腰：Lumbar region
- 薦骨：Sacral region
- 臀：Gluteal region、Hip region、Gluteal fold
- 上臂前側：Anterior region of arm、Medial bicipital groove、Lateral bicipital groove
- 上臂後側：Posterior region of arm
- 手肘：Anterior region of elbow、Posterior region of elbow、Cubital fossa
- 前臂掌側：Anterior region of forearm、Medial border of forearm
- 前臂背側：Posterior region of forearm、Lateral border of forearm
- 手腕：Anterior region of wrist、Posterior region of wrist、Radial foveola
- 手掌：Palm、Palmar surfaces of digits of hand
- 手背：Dorsum of hand、Dorsal surfaces of digits of hand
- 大腿前側：Anterior region of thigh
- 大腿後側：Posterior region of thigh
- 膝蓋：Anterior region of knee
- 膕窩：Popliteal fossa、Posterior region of knee
- 小腿前側：Anterior region of leg
- 小腿後側：Posterior region of leg
- 腳踝：Anterior region of ankle、Lateral malleolus、Medial malleolus、Lateral retromalleolar region、Medial retromalleolar region
- 腳底：Sole、Heel region、Plantar surfaces of digits of foot、Distal transverse arch of foot、Proximal transverse arch of foot、Lateral part of longitudinal arch of foot、Medial part of longitudinal arch of foot、Hallucial eminence、Metatarsal region、Lateral border of foot、Medial border of foot
- 腳背：Dorsum of foot、Dorsal surfaces of digits of foot
- 胸：Pectoral region、Mammary region、Infraclavicular fossa、Deltopectoral triangle
- 不可點選：Vertebral region、Femoral triangle、Presternal region、Inframammary region、Greater supraclavicular fossa、Lesser supraclavicular fossa、Carotid triangle、Muscular triangle、Epigastric region、Hypochondriac region、Umbilical region、Umbilicus、Lateral region of abdomen、Hypogastric region、Inguinal region、Anal region、Urogenital region
