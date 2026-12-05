# 聽見核心工作室公開網站

本專案為純靜態前端網站（GitHub Pages 部署），採「台灣獨立刊物 × 紀實攝影誌」單一暖棉紙亮色設計。所有內容集中於 `js/data/*.js` 並透過 Git 版控維護，不包含後端、登入或資料管理後台。

## 頁面結構（7 頁）

- `index.html`：首頁（含全站唯一可互動 Leaflet 地區資源地圖）
- `about.html`：關於我們（團隊、四階段模型、SDGs、榮耀時刻、歷年服務）
- `services.html`：服務項目與活動現場紀實
- `explore.html`：探索資源篩選與 Google Maps 導連
- `provider.html`：探索場域詳情、課程流程、專訪連動與 Google Maps 導連
- `blog.html`：最新消息、人物專訪 Q&A 與榮耀時刻
- `404.html`：找不到頁面

## 樣式與設計系統

- `css/base.css`：暖棉紙色盤、思源宋體與黑體排版系統、表單與降動效規則
- `css/components.css`：12 欄非對稱刊物網格、1px 細線結構、頁首頁尾、Modal 與 Lightbox
- `css/utilities.css`：版面容器與輔助類

## 主要程式與工具

- `js/utils/html.js`：HTML 跳脫、URL 白名單、Google Maps 連結產生與衍生圖屬性組裝
- `js/navFooter.js`：共用刊物頁首、頁尾與聯絡資訊
- `js/render-index.js`、`js/map-index.js`：首頁六章節與互動地圖
- `js/about.js`、`js/services.js`、`js/explore.js`、`js/provider-detail.js`、`js/blog.js`：各頁渲染邏輯
- `js/lightbox.js`、`js/toast.js`：圖片檢視器與狀態提示
- `tools/generate_image_manifest.py`：產生去 EXIF 多尺寸 WebP 衍生圖（`img/derived/`）與 `js/data/imageManifest.js`

## 驗證指令

```powershell
C:\Users\botsz\venv\Scripts\python.exe tools\generate_image_manifest.py
C:\Users\botsz\venv\Scripts\python.exe test_refactor.py
C:\Users\botsz\venv\Scripts\python.exe test_index_redesign.py
Get-ChildItem -LiteralPath 'js' -Recurse -Filter '*.js' | ForEach-Object { node --check $_.FullName }
```
