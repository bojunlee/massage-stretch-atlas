# 05: 3D 模型處理流程＋場景顯示

**What to build:** 網站右側顯示 3D 人體肌肉骨架模型。首次載入時有進度條；按摩師可以拖曳旋轉、滾輪或雙指縮放（支援觸控），有正面、背面、左側、右側四個預設視角按鈕和「重置視角」按鈕。骨骼以淡色顯示。頁尾標示模型出處與授權（Z-Anatomy，CC BY-SA）。

模型由一支可重跑的 Blender Python 腳本產生：從 Z-Anatomy 篩選肌肉與骨骼 → 減面 → 依固定規則整理網格名稱（`<M|B>__<Z-Anatomy 英文名>__<L|R|C>`，見 spec；肌肉 ID 的對應寫在內容 JSON，由 06 解析）→ 匯出 glb → Draco 壓縮，目標小於 15MB。這張只負責顯示，點選互動在 06。

前置條件：使用者需安裝 Blender；下載 Z-Anatomy 原始檔前須先向使用者確認。原始檔不納入版控。

參考：docs/spec.md

**Blocked by:** 01（專案骨架＋第一塊肌肉從頭到尾跑通）

**Status:** ready-for-agent

- [x] Blender 腳本可重跑，產出 Draco 壓縮的 glb，檔案小於 15MB
- [x] 網格命名規則有文件說明；肌肉與骨骼網格可由名稱前綴區分，名稱保留 Z-Anatomy 英文名與左右側
- [x] 模型載入時顯示進度條，載入後可拖曳旋轉、縮放（含觸控）
- [x] 四個預設視角按鈕與重置按鈕可用
- [x] 骨骼以淡色顯示
- [x] 頁尾顯示 Z-Anatomy 出處與 CC BY-SA 授權
- [x] Playwright 冒煙測試：模型載入完成、沒有 console error（headless 開啟 GPU 或 SwiftShader 參數）
