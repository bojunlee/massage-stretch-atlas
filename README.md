# 肌肉按摩與拉伸指引（Massage & Stretch Atlas）

點選 3D 人體的部位，查看按摩手法、拉伸教學和研究實證。這個網站是給按摩、推拿從業人員參考用的。

**線上試用：** https://bojunlee.github.io/massage-stretch-atlas/

> **僅供專業參考，非醫療建議。**
> 所有手法、拉伸和研究實證都是**草稿，還沒有經過專業人員審核**，可能有錯誤或不夠安全的地方。身體有疼痛、麻木、無力等症狀時，請先就醫。

## 功能

- **按摩部位：** 27 個身體部位（頸肩、背、腰臀、手臂、腿、胸）。每個部位有按摩手法（客人姿勢、步驟、力道與時間、禁忌）、拉伸教學和基礎解剖。
- **肌肉模式：** 切換到淺層或深層肌肉。15 塊常處理的肌肉有手法和拉伸，其他肌肉可以點選看名稱。
- **常見問題：** 例如長時間久坐、低頭滑手機，列出有順序的按摩步驟和建議回家做的拉伸。打開後，3D 上會亮起所有要按的部位。
- **研究實證：** 每個手法和拉伸都標出依據，有直接研究、從相關研究推論，或是尚無研究，並附上來源連結。

## 歡迎給建議

這個專案公開，是希望聽到大家的意見，特別是：

- **內容錯誤或不安全的手法：** 例如位置、力道、禁忌寫錯，或有漏掉的危險情況。
- **研究來源：** 引用的研究不支持說明的內容，或有更好的研究可以參考。
- **使用體驗：** 哪裡找不到、看不懂，或在手機、平板上不好用。

請到 [Issues](../../issues) 選擇對應的表單回報。回報內容錯誤時，附上來源（研究、教科書、臨床指引）會很有幫助。

## 在本機執行

需要 Node.js 20.19 以上（或 22.12 以上）。

```sh
npm ci
npm run dev        # 開發伺服器，http://localhost:5173
npm test           # 單元測試（Vitest）
npm run e2e        # 端對端測試（Playwright，使用 Microsoft Edge）
npm run build      # 建置到 dist/
```

## 專案結構

| 位置 | 內容 |
|---|---|
| `src/content/` | 所有內容：部位（`areas.json`）、肌肉（`muscles.json`）、常見問題（`problems.json`）。改內容只要改這裡，格式由 `validate.ts` 檢查 |
| `src/scene/` | 3D 檢視器（three.js、@react-three/fiber） |
| `src/panel/` | 左側的清單和資訊面板 |
| `src/selection/` | 選取狀態 |
| `docs/content-review.md` | 給專業人員的審核清單，由 `scripts/build-content-review.cjs` 產生 |
| `docs/` | 規格與開發紀錄 |
| `scripts/build-model.py` | 用 Blender 從 Z-Anatomy 產生 `public/models/body.glb`（原始 .blend 檔不在 repo 裡） |

## 授權

- **程式碼：** [MIT](LICENSE)。
- **文字內容**（`src/content/` 的手法、拉伸、研究實證說明，以及 `docs/content-review.md`）：[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hant)。
- **3D 模型**（`public/models/body.glb`）：衍生自 [Z-Anatomy](https://www.z-anatomy.com/)（CC BY-SA 4.0），Z-Anatomy 又衍生自 BodyParts3D, The Database Center for Life Science（CC BY-SA 2.1 Japan）。使用這個模型時，請保留來源標示並沿用 CC BY-SA 授權。
- **Draco 解碼器**（`public/draco/`）：來自 [Google Draco](https://github.com/google/draco)，Apache License 2.0。
- 研究實證引用的文獻，著作權屬於原作者與出版社，這裡只放書目和連結。

詳細說明見 [NOTICE.md](NOTICE.md)。

---

## English

An interactive 3D body map for massage and tuina practitioners. Click a body area to see massage techniques (client position, steps, pressure and duration, contraindications), stretches, basic anatomy, and the research evidence behind each item, with source links. The UI and content are in Traditional Chinese.

**Not medical advice.** All content is a draft that has not been reviewed by professionals. Feedback is very welcome — please open an [issue](../../issues).

Licenses: code under MIT; text content and the 3D model (derived from Z-Anatomy / BodyParts3D) under CC BY-SA 4.0; the Draco decoder under Apache 2.0. See [NOTICE.md](NOTICE.md).
