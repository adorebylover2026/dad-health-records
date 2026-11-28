爸爸每日健康紀錄 App｜部署與設定說明

本包內容
- 手機優先的 PWA 網頁，可加入 iPhone／Android 主畫面
- Firebase Email/Password 登入
- Firestore 家庭共享紀錄（同一家庭登入帳號可查看及編輯）
- 每日早晚血壓、體溫、血氧、心跳
- 體重、睡眠、精神、說話、吃飯、嗆咳、排尿、排便、走路、異常及備註
- 歷史紀錄、血壓紀錄摘要、列印／存成 PDF
- 不包含既有任何健康紀錄資料；從部署後開始新增

重要：firebase-config.js 已填入 Dad healthcare 網頁應用程式設定。
仍須啟用 Firebase Authentication 的 Email/Password、建立家庭登入帳號、
建立／確認 Firestore Database 並發布 firestore.rules，部署後才可登入及同步資料。

A. Firebase 網頁 App 設定
1. 登入 https://console.firebase.google.com/
2. 開啟既有專案 dad-health-records
3. 點齒輪「專案設定」→「一般」
4. 在「您的應用程式」新增 Web App（若已經有 Web App，直接使用既有設定）
5. 本版本已使用你提供的 Dad healthcare 設定，通常不需再修改 firebase-config.js。
6. 若日後重建 Web App，才需要將新的設定更新至 firebase-config.js。
   不要放入 Admin SDK 私密金鑰。

B. 開啟登入
1. Firebase Console → Authentication → Sign-in method
2. 啟用 Email/Password
3. Authentication → Users，確認家庭共用帳號已建立
4. 家人可共用同一組帳號登入。此第一版採共用家庭帳號設計。

C. Firestore
1. Firebase Console → Firestore Database，確認已建立資料庫（區域 asia-east1）。
2. 開啟 Firestore → Rules
3. 將本包 firestore.rules 的內容貼上並發布。
4. 規則只允許已登入帳號讀寫，不可改成 allow read, write: if true。

D. 部署
可使用 Firebase Hosting 或 GitHub Pages（必須使用 HTTPS）。
Firebase Hosting：
1. 安裝 Firebase CLI 並登入
2. 在本資料夾執行 firebase init hosting
3. 選擇既有專案 dad-health-records，public directory 選目前資料夾，單頁應用程式選 No
4. 執行 firebase deploy --only hosting
也可將資料夾內容放到支援 HTTPS 的靜態網站主機。

E. 加到手機桌面
iPhone：用 Safari 開啟部署網址 → 分享 → 加入主畫面。
Android：用 Chrome 開啟部署網址 → 右上角選單 → 安裝應用程式／加到主畫面。

注意事項
- 目前登入採家庭共用帳號，所有登入者可讀寫全部紀錄；請只分享給可信任家人。
- 本版本未加入細緻的個別家人權限、通知提醒、照片上傳、離線資料同步佇列。
- PWA 離線快取只快取程式外殼；新增及讀取紀錄仍需網路。
- 本 App 是家屬觀察紀錄工具，不提供診斷或緊急監測。緊急狀況請立即求助 119。
- 健康資料屬敏感個資，請妥善保管帳號密碼，不要公開部署 Firestore Rules。
