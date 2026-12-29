# 香櫃 · Scent Cabinet

個人香港香水櫃 PWA Web App（React + TypeScript + Vite + Tailwind CSS），為 24 支正裝／日本 LV 分裝／試香分裝度身訂造：

- **今日揀香**：接駁香港天文台實時氣溫濕度、173cm 美式穿搭色系、以及醫院實習／24/7 Gym 禮儀自動過濾，給出首選、噴數位置與一鍵穿香扣餘量（支援即時復原）。
- **24 支香櫃**：附 Scento 官方驗證三調金字塔與原頁連結、即時加減餘量、一鍵將日本預定 LV 轉為正式收藏、以及新增香水（支援 Scento 自動填入三調）。
- **疊噴實驗室**：收錄 11 組實測疊噴食譜（含 LV 冰鮮甜橙紅茶與桂花蜜橙冰茶），加上自訂疊噴配對機與過重香／次序防錯提示。
- **買前防撞味＆格價**：直連免費免 Key 嘅 [Scento Perfume API](https://www.scento.com/developers)（1,600+ 支香水），即場掃描重疊度與香櫃空缺，並內置日本／海外退稅價對比香港水貨計數機。
- **本機儲存＋跨裝置備份**：所有編輯自動儲存於瀏覽器 `localStorage`，並支援 JSON 匯出／匯入及 Markdown 複製同步。

## 本機啟動

```bash
npm install
npm run dev
```

或在 Windows 雙擊 `launch.bat` 於 `http://127.0.0.1:5175` 打開。

## 資料鳴謝

- 官方三調與香水資料庫查詢：[Scento Perfume API](https://www.scento.com/)（`Scento Perfume API, scento.com`）
- 香港即時氣溫與濕度：[香港天文台開放數據](https://www.hko.gov.hk/tc/weatherAPI/opendata/opendata.htm)
- 字體：Public Sans（依 `public/OFL.txt` SIL Open Font License 授權）
