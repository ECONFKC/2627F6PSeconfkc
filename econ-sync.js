/* =====================================================================
 * DSE 經濟科溫習網（2627F6PSeconfkc）共用交分與即時匿名龍虎榜模組
 * ---------------------------------------------------------------------
 * 只要以後想更換 Google 試算表後台網址或 localStorage 鍵名，
 * 只需要修改本檔案最上方的 CONFIG 區，全站已引入的 HTML 就會同步生效！
 * ===================================================================== */
(function (global) {
  "use strict";

  const CONFIG = {
    SCORE_SHEET_URL: "https://script.google.com/macros/s/AKfycbxgBHJzcaEvi4bO_qDDodGxj1ElrZeq4pib4g1_Wa-46Cv4bThYVx9oaZLLWZzPY554jw/exec",
    STUDENT_CLASS_KEY: "dse_econ_student_class",
    STUDENT_NO_KEY: "dse_econ_student_no"
  };

  /**
   * 既有單元標題對照表（請勿隨意修改已經使用中的字串，
   * 否則會與 Google 試算表內既有的歷史成績紀錄對不上。）
   * 日後新增課題時，可在這裡順手登記新單元標題方便管理。
   */
  const UNITS = {
    "bk1-ch1-2": "第一冊 第1-2課｜基礎經濟概念",
    "bk1-ch3-5": "第一冊 CH3-5｜供求與彈性",
    "bk1-ch6-7": "第一冊 CH6-7｜政府干預與市場效率",
    "bk5-ch1-2": "第五冊 第1-2課｜國民收入與物價平減指數",
    "bk5-ch5-7": "第五冊 第5-7課｜政府預算、財政政策與貨幣政策",
    "bk5-ch5-7v2": "第五冊 第5-7課｜互動閃卡與政策實驗室 v2",
    "bk6-ch8-9": "第六冊 第8-9課｜貨幣與銀行及貨幣供應與創造"
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeGetStorage(key) {
    try {
      return localStorage.getItem(key) || "";
    } catch (e) {
      return "";
    }
  }

  function safeSetStorage(key, value) {
    try {
      localStorage.setItem(key, String(value == null ? "" : value).trim());
    } catch (e) {
      // 忽略私密瀏覽模式或儲存空間受限錯誤
    }
  }

  function getIdentity() {
    return {
      className: safeGetStorage(CONFIG.STUDENT_CLASS_KEY).trim(),
      studentNo: safeGetStorage(CONFIG.STUDENT_NO_KEY).trim()
    };
  }

  function saveIdentity(className, studentNo) {
    if (className !== undefined) safeSetStorage(CONFIG.STUDENT_CLASS_KEY, className);
    if (studentNo !== undefined) safeSetStorage(CONFIG.STUDENT_NO_KEY, studentNo);
  }

  /**
   * 綁定班別與學號輸入框，自動讀取與同步儲存至全站共用的 localStorage
   */
  function bindIdentityInputs(classInputOrId, noInputOrId) {
    const classEl = typeof classInputOrId === "string"
      ? document.getElementById(classInputOrId)
      : classInputOrId;
    const noEl = typeof noInputOrId === "string"
      ? document.getElementById(noInputOrId)
      : noInputOrId;

    const saved = getIdentity();

    if (classEl) {
      classEl.value = saved.className;
      if (!classEl.dataset.econSyncBound) {
        classEl.addEventListener("input", function () {
          safeSetStorage(CONFIG.STUDENT_CLASS_KEY, classEl.value);
        });
        classEl.dataset.econSyncBound = "1";
      }
    }

    if (noEl) {
      noEl.value = saved.studentNo;
      if (!noEl.dataset.econSyncBound) {
        noEl.addEventListener("input", function () {
          safeSetStorage(CONFIG.STUDENT_NO_KEY, noEl.value);
        });
        noEl.dataset.econSyncBound = "1";
      }
    }

    return { classEl, noEl };
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return mm + ":" + ss;
  }

  function rankBadge(rankNum) {
    if (rankNum === 1) return "🥇 #1";
    if (rankNum === 2) return "🥈 #2";
    if (rankNum === 3) return "🥉 #3";
    return "#" + rankNum;
  }

  /**
   * 提交成績到 Google 試算表後台（POST + mode: 'no-cors'）
   */
  async function submitScore(options) {
    const opts = options || {};
    const className = String(opts.className || "").trim();
    const studentNo = String(opts.studentNo || "").trim();
    const btn = typeof opts.button === "string" ? document.getElementById(opts.button) : opts.button;
    const originalBtnText = opts.originalBtnText || (btn ? btn.textContent : "");

    if (!className || !studentNo) {
      const msg = opts.missingIdentityMsg || "請先填寫班別與學號！";
      if (typeof opts.onValidationError === "function") opts.onValidationError(msg);
      return { ok: false, reason: "missing_identity", message: msg };
    }

    saveIdentity(className, studentNo);

    const payload = {
      className: className,
      studentNo: studentNo,
      unitTitle: String(opts.unitTitle || ""),
      score: opts.score,
      total: opts.total,
      answers: String(opts.answers || ""),
      drawingDone: String(opts.drawingDone || "")
    };

    if (btn) {
      btn.disabled = true;
      btn.textContent = opts.loadingBtnText || "傳送中…";
    }
    if (typeof opts.onSubmitting === "function") opts.onSubmitting(payload);

    try {
      await fetch(CONFIG.SCORE_SHEET_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });

      if (typeof opts.onSuccess === "function") opts.onSuccess(payload);

      if (typeof opts.onAfterSuccess === "function") {
        const delay = typeof opts.refreshDelayMs === "number" ? opts.refreshDelayMs : 1500;
        setTimeout(function () {
          opts.onAfterSuccess(payload);
        }, delay);
      }

      return { ok: true, payload: payload };
    } catch (err) {
      if (typeof opts.onError === "function") opts.onError(err, payload);
      return { ok: false, reason: "network_error", error: err };
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = originalBtnText;
      }
    }
  }

  /**
   * 讀取指定單元的即時匿名龍虎榜（GET ?action=leaderboard&unit=...）
   */
  async function fetchLeaderboard(unitTitle) {
    const url = CONFIG.SCORE_SHEET_URL
      + "?action=leaderboard&unit="
      + encodeURIComponent(String(unitTitle || ""));
    const res = await fetch(url, { method: "GET", cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (data && data.ok && Array.isArray(data.items)) {
      return data.items;
    }
    throw new Error("Invalid leaderboard response");
  }

  /**
   * 通用的龍虎榜卡片渲染器（適合直接掛載於任何課題頁面）
   */
  async function renderLeaderboard(options) {
    const opts = options || {};
    const containerEl = typeof opts.container === "string"
      ? document.getElementById(opts.container)
      : opts.container;
    const statusEl = typeof opts.statusEl === "string"
      ? document.getElementById(opts.statusEl)
      : opts.statusEl;
    const unitTitle = String(opts.unitTitle || "");
    const maxItems = Number(opts.maxItems) || 10;
    const defaultTotal = opts.defaultTotal || "";

    if (!containerEl) return [];

    if (statusEl && opts.showLoadingStatus !== false) {
      statusEl.textContent = "正在讀取全班即時匿名龍虎榜…";
    }
    if (opts.loadingText !== false) {
      containerEl.innerHTML = `<div style="padding:12px; opacity:0.75; font-size:0.9rem;">正在讀取全班即時匿名龍虎榜…</div>`;
    }

    try {
      const items = await fetchLeaderboard(unitTitle);
      if (items.length === 0) {
        containerEl.innerHTML = `<div style="padding:12px; opacity:0.8; font-size:0.9rem;">已連線至後台，目前本單元暫未有同學提交紀錄，快成為第一位上榜的同學！</div>`;
        if (statusEl) {
          statusEl.textContent = "已連線至後台，目前本單元暫無紀錄。";
        }
        return items;
      }

      const sorted = items.slice().sort(function (a, b) {
        const sa = Number(a.score) || 0;
        const sb = Number(b.score) || 0;
        if (sb !== sa) return sb - sa;
        const ta = Number(a.timeSec) > 0 ? Number(a.timeSec) : 999999;
        const tb = Number(b.timeSec) > 0 ? Number(b.timeSec) : 999999;
        return ta - tb;
      }).slice(0, maxItems);

      const rowsHtml = sorted.map(function (item, idx) {
        const rank = rankBadge(idx + 1);
        const alias = escapeHtml(item.alias || ("匿名同學 #" + (idx + 1)));
        const score = escapeHtml(item.score != null ? item.score : 0);
        const total = escapeHtml(item.total || defaultTotal);
        const scoreText = total ? (score + " / " + total) : String(score);
        const gradeText = item.grade ? escapeHtml(item.grade) : "";
        const timeText = Number(item.timeSec) > 0 ? formatTime(item.timeSec) : "";
        const metaParts = [];
        if (timeText) metaParts.push(timeText);
        if (gradeText) metaParts.push(gradeText);
        const metaHtml = metaParts.length > 0
          ? `<span style="opacity:0.7; font-size:0.82rem; margin-left:8px;">${metaParts.join(" · ")}</span>`
          : "";

        return (
          `<div style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:8px 10px; border-bottom:1px solid rgba(128,128,128,0.2);">`
          + `<div style="display:flex; align-items:center; gap:10px; min-width:0;">`
          + `<strong style="font-variant-numeric:tabular-nums; min-width:48px;">${rank}</strong>`
          + `<span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${alias}</span>`
          + `</div>`
          + `<div style="white-space:nowrap; font-variant-numeric:tabular-nums;"><strong>${scoreText}</strong>${metaHtml}</div>`
          + `</div>`
        );
      }).join("");

      containerEl.innerHTML = rowsHtml;

      if (statusEl) {
        statusEl.textContent = "已更新全班即時匿名龍虎榜（共 " + items.length + " 筆紀錄，顯示前 " + sorted.length + " 名）。";
      }
      return items;
    } catch (err) {
      containerEl.innerHTML = `<div style="padding:12px; opacity:0.8; font-size:0.9rem;">暫未能讀取後台即時龍虎榜，請確認 Google 試算表指令碼已更新部署並支援 leaderboard 讀取功能。</div>`;
      if (statusEl) {
        statusEl.textContent = "暫未能讀取後台榜單，請稍後按重新整理再試。";
      }
      return null;
    }
  }

  global.EconSync = {
    CONFIG: CONFIG,
    UNITS: UNITS,
    escapeHtml: escapeHtml,
    getIdentity: getIdentity,
    saveIdentity: saveIdentity,
    bindIdentityInputs: bindIdentityInputs,
    formatTime: formatTime,
    rankBadge: rankBadge,
    submitScore: submitScore,
    fetchLeaderboard: fetchLeaderboard,
    renderLeaderboard: renderLeaderboard
  };
})(window);
