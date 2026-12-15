# 01: 專案骨架＋第一塊肌肉從頭到尾跑通

**What to build:** 按摩師打開網站，在左側清單點選「菱形肌」，就會看到中英文名稱（菱形肌 Rhomboid）、起點、止點、功能，以及「按摩教學」分頁中 2–3 種手法。每種手法都有循環播放、靜音的示範影片（先用佔位檔）、客人姿勢、操作步驟、力道與時間建議、禁忌。頁面上有「僅供專業參考，非醫療建議」的免責聲明。

同時建立專案基礎：Vite + React + TypeScript、git init（不 commit）與 .gitignore（排除 node_modules、建置輸出、Playwright 報告、Blender 與 Z-Anatomy 原始檔），以及 Vitest 與 Playwright 的測試環境。

內容目錄（Content Catalog）在這張建立：以 JSON 存放肌肉內容，提供依 ID 取得肌肉的功能，並在測試中驗證內容格式。選取狀態（Selection State）也在這張建立，先支援「選取肌肉」。

參考：docs/spec.md

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] `npm run dev` 可啟動網站，左側清單列出菱形肌
- [x] 點選菱形肌後，左側顯示中英文名稱、起點、止點、功能
- [x] 「按摩教學」分頁顯示 2–3 種手法，每種有影片（loop、muted、autoplay）、客人姿勢、步驟、力道與時間、禁忌
- [x] 頁面顯示免責聲明
- [x] Vitest：用實際內容 JSON 驗證格式（必填欄位齊全、ID 不重複、影片檔案存在），缺欄位或 ID 重複時測試失敗
- [x] Vitest：內容目錄依 ID 取得肌肉；選取狀態能選取肌肉
- [x] Playwright：從清單選取菱形肌 → 顯示名稱 → 按摩分頁有循環影片
- [x] 已執行 git init 並建立 .gitignore，沒有任何 commit
