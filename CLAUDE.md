# CLAUDE.md — COFeel 銷售管理系統（cofeel-admin.vercel.app）

每次在這個專案工作前先讀這份。

## 老闆是誰、怎麼合作
- 老闆 Kevin（朝俊），一人經營，時間很少，常用手機。回覆一律繁體中文、直接給結論。
- 能自己做完就自己做完：改好、測好、push 上線，最後用一兩句話回報改了什麼。不要丟步驟給他照做。
- 只有需要登入、帳密、金鑰時才找他。
- 給他東西要給「完整可用的檔案」，不要給 diff 片段叫他自己貼。

## 架構
- 純 HTML + JavaScript，零依賴、不用 build。主程式 `index.html`，日報 `daily-report.html` + `report.js`，樣式 `theme.css`。
- 後端：Google Apps Script（`index.html` 裡的 `API_URL`），資料存在 Google Sheet「COFeel 銷售管理系統」（`SHEET_ID`）。
- 部署：GitHub `kevin6218/cofeel-admin` → Vercel 靜態託管。

## 資料從哪來
- 門市實際用的是外包平板 POS（後台 ca.jdcard.com.tw），那是最完整的門市銷售紀錄。
- 每天有自動化把 POS 訂單匯出、寫進上面那張 Google Sheet，本系統再讀這張表。
- 自建的 cofeel-pos 沒有在門市使用，不要假設資料來自它。

## 絕對不能做
- 不能改 Google Sheet 的欄位順序或分頁名稱，Apps Script 和前端都靠固定欄位讀寫。
- 這個 repo 是公開的：不能把明碼密碼、金鑰寫進程式或文件。登入只存 SHA-256 hash（`CREDS_HASH`）。
- 有約 1,100 筆歷史資料已遷移完成，不要寫出會整批覆蓋或清空資料表的動作；要動資料先備份。
- Apps Script 改了程式要「管理部署作業 → 新版本」才會生效，這一步需要 Kevin 登入 Google 帳號。

## 功能現況
- 銷售登錄、成本計算、Chart.js 儀表板、雲端同步。
- 月損益分析：含固定租金、手動成本、損益兩平計算，這部分目前存在 localStorage（換裝置會不見）。

## 改完要驗
- 直接用瀏覽器打開 `index.html` 確認登入、讀表、圖表都正常；手機寬度也要看。

## 踩過的坑（之後遇到新的就往下加）
- Vercel Team 帳號在 Hobby 方案會讓靜態檔案一直出現 403，部署要用個人帳號。


## 收工／開工（交接）
- 開工時先看 repo 根目錄有沒有 `HANDOFF.md`：有的話先讀，用 2～3 行講上次停在哪，再從「下一步」接著做。
- Kevin 說「收工」時，照 `.claude/skills/shougong-handoff/SKILL.md` 收尾：沒有做到一半的事就直接收工；有的話問一句要不要留交接筆記，他說要才寫 HANDOFF.md，並且 commit + push。
- HANDOFF.md 只放短期進度，交接的事做完就刪掉；長期規則才寫進本檔。
