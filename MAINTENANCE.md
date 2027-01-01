# DSE 經濟科溫習網（2627F6PSeconfkc）日後維護與新增檔案指南

本專案已將共用的 **Google 試算表交分網址**、**瀏覽器班別／學號記憶鍵名**、**交分邏輯** 及 **全班即時匿名龍虎榜讀取功能** 統一抽離到同層檔案 `econ-sync.js`，方便日後維護與擴充。

---

## 一、檔案分工一覽

- `econ-sync.js`：全站共用設定與工具（`CONFIG`、`UNITS`、`bindIdentityInputs`、`submitScore`、`fetchLeaderboard`、`renderLeaderboard`、`escapeHtml`）。
- `index.html`：總站外框與側邊欄選單（管理所有課題連結、教學影片、PDF 講義）。
- `home.html`：預設首頁進度儀表板（含 GoatCounter 流量統計，無測驗交分區）。
- `daily-task.html`：宏觀每日溫習任務（單元 1–13，動態依單元名稱呼叫 `EconSync`）。
- `bk1-ch1-2.html`、`bk1-ch3-5.html`、`bk1-ch6-7.html`：第一冊微觀互動練習（皆已串接 `econ-sync.js` 與即時匿名龍虎榜）。
- `bk5-ch1-2.html`、`bk5-ch5-7.html`、`bk5-ch5-7v2.html`、`bk6-ch8-9.html`：第五／六冊宏觀互動練習（皆已串接 `econ-sync.js` 與即時匿名龍虎榜）。
- `bk5-ch3-4.html`：互動實驗室／圖解檢核／翻轉卡頁面（無傳統 MC 測驗，已補齊 GoatCounter）。
- `checklist1.html`：舊版 v1 總站（目前未被 `index.html` 引用；若不再對外使用，可封存或刪除）。

---

## 二、日後想修改共用設定，應該改哪裡？

### 1. 更換 Google 試算表後台網址（`SCORE_SHEET_URL`）
只需要打開 **`econ-sync.js`**，修改最上方 `CONFIG.SCORE_SHEET_URL` 這一行：

```js
const CONFIG = {
  SCORE_SHEET_URL: "貼上新的 Apps Script Web App 網址（結尾為 /exec）",
  STUDENT_CLASS_KEY: "dse_econ_student_class",
  STUDENT_NO_KEY: "dse_econ_student_no"
};
```

> 修改完成後，所有已引入 `econ-sync.js` 的網頁都會自動套用新網址，**不用逐個 HTML 修改**。

### 2. 新增或修改「教學影片」與「講義 PDF」
打開 **`index.html`**，找到 `NAV_SECTIONS` 內的 `id: "resources"` 區塊（約 L382–L419）：
- **替換為 YouTube 影片**：把 `type` 改成 `"youtube"`，`url` 填入 YouTube 影片 ID（即 `watch?v=` 後面的代碼，例如 `"ABC123xyz"`），並把 `note` 改成簡短介紹。
- **替換為 PDF 講義**：先把 PDF 檔案放進本資料夾（同一個 GitHub 倉庫），再把 `type` 改成 `"pdf"`，`url` 填入檔名（例如 `"macro-formulas.pdf"`）。
- **暫時隱藏示範位置**：如果還沒有影片或 PDF，可把 `res-video-sample`／`res-pdf-sample` 兩個物件加上註解 `/* ... */` 或改寫成你希望學生看到的提示文字。

### 3. 更換 GoatCounter 流量統計碼
GoatCounter 建議保留在**每個 HTML 檔案的 `<head>` 內**（`</head>` 上方一行）：

```html
<script data-goatcounter="https://pseconfkc.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
```

---

## 三、日後新增一個全新課題 HTML 檔案的標準步驟

假設你要新增一個檔案叫 `bk6-ch10.html`：

### 步驟 1：在 `<head>` 加入兩行共用碼（放在 `</head>` 之前）
```html
<script data-goatcounter="https://pseconfkc.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
<script src="econ-sync.js"></script>
```

### 步驟 2：在 `econ-sync.js` 登記新單元的標題
打開 `econ-sync.js`，在 `UNITS` 物件多加一行（**請注意：已經上線使用中的舊標題切勿改名，否則會與試算表歷史成績對不上**）：

```js
"bk6-ch10": "第六冊 第10課｜國際貿易與匯率",
```

### 步驟 3：在網頁內放上「交分與即時匿名龍虎榜」HTML 區塊
```html
<div>
  <label>班別 <input id="sheet-class-input" type="text" maxlength="20" placeholder="例如：5A"></label>
  <label>學號 <input id="sheet-no-input" type="text" maxlength="20" placeholder="例如：12"></label>
  <button type="button" id="sheet-submit-btn" onclick="submitToTeacherSheet()">提交成績給老師</button>
  <div id="sheet-submit-feedback" aria-live="polite"></div>

  <hr>
  <div>
    <strong>全班即時匿名龍虎榜（前 10 名）</strong>
    <span id="live-lb-status" aria-live="polite"></span>
    <button type="button" onclick="refreshLiveLeaderboard()">重新整理龍虎榜</button>
  </div>
  <div id="live-lb-list"></div>
</div>
```

### 步驟 4：在 `<script>` 結尾貼上標準接線程式碼
```js
const UNIT_TITLE = EconSync.UNITS["bk6-ch10"];

function initStudentIdentityFields() {
  EconSync.bindIdentityInputs("sheet-class-input", "sheet-no-input");
}

function refreshLiveLeaderboard() {
  return EconSync.renderLeaderboard({
    container: "live-lb-list",
    statusEl: "live-lb-status",
    unitTitle: UNIT_TITLE,
    defaultTotal: QUIZ_QUESTIONS.length, // 改成你的總題數／滿分
    maxItems: 10
  });
}

async function submitToTeacherSheet() {
  const className = document.getElementById("sheet-class-input").value.trim();
  const studentNo = document.getElementById("sheet-no-input").value.trim();
  const fb = document.getElementById("sheet-submit-feedback");

  // 依你的頁面題庫計算得分與作答摘要
  const score = 0; // TODO: 換成實際得分
  const total = 10; // TODO: 換成滿分
  const answers = ""; // TODO: 換成逐題對錯文字
  const drawingDone = ""; // TODO: 換成任務／閃卡完成度

  await EconSync.submitScore({
    className,
    studentNo,
    unitTitle: UNIT_TITLE,
    score,
    total,
    answers,
    drawingDone,
    button: "sheet-submit-btn",
    onSubmitting: () => { fb.textContent = "正在傳送成績至老師的試算表…"; },
    onSuccess: () => { fb.textContent = `✅ 已成功提交！${className} ${studentNo}｜得分 ${score}/${total}`; },
    onError: () => { fb.textContent = "傳送失敗，請檢查網絡連線後再試。"; },
    onAfterSuccess: () => { refreshLiveLeaderboard(); }
  });
}

document.addEventListener("DOMContentLoaded", function () {
  initStudentIdentityFields();
  refreshLiveLeaderboard();
});
```

### 步驟 5：把新檔案加到 `index.html` 側邊欄
打開 `index.html`，找到 `NAV_SECTIONS` 對應的分區（如 `"macro"` 或 `"micro"`），在 `items` 陣列複製貼上一筆（記得前一筆結尾要加逗號 `,`）：

```js
{
  id: "macro-bk6-ch10",
  title: "第六冊 第 10 課（BK6 CH10）",
  type: "html",
  url: "bk6-ch10.html",
  note: "國際貿易與匯率互動網頁"
}
```

### 步驟 6：上傳前快速自我檢查清單
- [ ] HTML 與 `econ-sync.js` 放在同一層資料夾（或調整 `<script src="...">` 路徑）
- [ ] `<head>` 已有 GoatCounter 與 `econ-sync.js`
- [ ] `econ-sync.js` 的 `UNITS` 已登記新單元標題
- [ ] `index.html` 的 `NAV_SECTIONS` 已加上連結，且 `url` 與檔名大小寫完全一致
- [ ] 實際用手機／瀏覽器開啟後，測試填一次班別與學號，切換到其他單元是否能自動帶入
