# 授權與來源標示（Notices）

## 程式碼

除了下面列出的檔案，這個 repo 的程式碼採用 [MIT License](LICENSE)。

## 文字內容 — CC BY-SA 4.0

`src/content/areas.json`、`src/content/muscles.json`、`src/content/problems.json` 裡的手法、拉伸、基礎解剖、常見問題與研究實證說明文字，以及 `docs/content-review.md`，採用 [Creative Commons 姓名標示－相同方式分享 4.0 國際](https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hant)（CC BY-SA 4.0）授權。

- 標示方式：「肌肉按摩與拉伸指引（massage-stretch-atlas），bojunlee，CC BY-SA 4.0」，並附上 repo 連結。
- 內容是草稿，還沒有經過專業審核，僅供專業參考，非醫療建議。

研究實證引用的文獻，著作權屬於原作者與出版社；這裡只列出書目和 DOI／PubMed 連結，沒有轉載原文。

## 3D 模型 — CC BY-SA 4.0

`public/models/body.glb` 由 `scripts/build-model.py` 從 Z-Anatomy 的 Blender 檔產生（篩選網格、合併、命名、壓縮，並在生殖器區域以平滑曲面填補），屬於衍生作品，依原授權以 CC BY-SA 4.0 釋出。

- [Z-Anatomy](https://www.z-anatomy.com/)，CC BY-SA 4.0
- 衍生自 BodyParts3D, © The Database Center for Life Science，[CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/)

## Draco 解碼器 — Apache License 2.0

`public/draco/draco_decoder.wasm` 與 `public/draco/draco_wasm_wrapper.js` 來自 [Google Draco](https://github.com/google/draco)（透過 three.js 散布），採用 [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0)。
