# COFeel 凱飛 銷售管理系統

雲端部署版本：[cofeel-admin.vercel.app](https://cofeel-admin.vercel.app)

## 📦 技術架構

- 前端：純 HTML + JavaScript（零依賴，零建置）
- 後端：Google Apps Script
- 資料儲存：Google Sheets
- 部署：Vercel（靜態託管）

## 🔐 登入資訊

- 帳號：marvelmax
- 密碼：詳見內部文件
- 會話：12 小時自動登出

## 🔑 重要設定

### 如需更換密碼

在 `index.html` 找到 `CREDS_HASH.passHash`，
用瀏覽器 Console 執行以下代碼產生新 hash：

```javascript
(async () => {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('新密碼'));
  console.log(Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join(''));
})();
```

### 如需更換 Google Sheet

修改 `index.html` 中：
- `SHEET_ID`
- `API_URL`

## 🚀 本機測試

```bash
# 開啟瀏覽器即可，無需啟動伺服器
open index.html
```

## 📱 部署到 Vercel

1. 上傳到 GitHub 新 repository
2. Vercel → Import Project → 選取 repo
3. 不需要 build command（靜態站）
4. Deploy
