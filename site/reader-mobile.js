/* 手机阅读只保留轻导航；目录、设置与沉浸模式共用原来的阅读状态。 */
window.createMobileReader = function ({
  shell,
  onClose,
  onText,
  onCloseMap,
  captureAnchor,
  restoreAnchor,
}) {
  const el = (id) => document.getElementById(id);
  const query = matchMedia(
    "(max-width:760px), (max-height:500px) and (pointer:coarse)",
  );
  let immersive = false,
    previousFocus = null,
    current = {},
    mobile = false,
    cachedAnchor = null,
    pendingAnchor = null,
    resizeFrame = null;
  try {
    immersive = localStorage.getItem("sanguo-reader-immersive") === "1";
  } catch {}
  const bar = document.createElement("header");
  bar.className = "reader-mobile-header";
  bar.innerHTML =
    '<button id="reader-mobile-back">‹ 纸本地图</button><button id="reader-mobile-chapter" aria-label="打开回目目录"><b>原文精读</b><small></small></button><button id="reader-immerse" aria-pressed="false">沉浸</button>';
  shell.prepend(bar);
  const tools = document.createElement("section");
  tools.id = "reader-mobile-tools";
  tools.hidden = true;
  tools.setAttribute("role", "dialog");
  tools.setAttribute("aria-modal", "true");
  tools.setAttribute("aria-labelledby", "reader-mobile-tools-title");
  tools.innerHTML =
    '<div class="reader-mobile-tools-card"><header><h3 id="reader-mobile-tools-title">阅读工具</h3><button id="reader-mobile-tools-close" aria-label="收起阅读工具">收起 ▾</button></header><nav aria-label="阅读工具分类"><button data-mobile-tool="catalog" aria-pressed="true">回目与段落</button><button data-mobile-tool="settings" aria-pressed="false">阅读设置</button></nav><div class="reader-mobile-tools-body"><section id="reader-mobile-catalog"></section><section id="reader-mobile-settings" hidden><p class="reader-setting-caption">字形与字号 <span id="reader-font-value"></span></p><div id="reader-mobile-settings-slot"></div><button id="reader-settings-immerse">进入沉浸阅读</button><p class="reader-setting-note">轻点正文空白或“显示工具”即可退出沉浸；地名与注释仍可点击。</p></section></div></div>';
  shell.appendChild(tools);
  const reveal = document.createElement("button");
  reveal.id = "reader-immersive-show";
  reveal.textContent = "显示工具";
  reveal.setAttribute("aria-label", "退出沉浸，显示阅读工具");
  bar.appendChild(reveal);
  const notesExit = document.createElement("button");
  notesExit.id = "reader-notes-exit";
  notesExit.addEventListener("click", () => onClose());
  bar.appendChild(notesExit);
  const dock = shell.querySelector(".reader-mobile-tabs");
  dock.setAttribute("role", "toolbar");
  dock.setAttribute("aria-label", "阅读工具");
  dock.insertAdjacentHTML(
    "afterbegin",
    '<button id="reader-open-catalog" aria-expanded="false" aria-controls="reader-mobile-tools">目录</button><button id="reader-open-settings" aria-expanded="false" aria-controls="reader-mobile-tools">设置</button>',
  );
  for (const id of ["reader-text-tab", "reader-notes-tab"]) {
    el(id).removeAttribute("role");
    el(id).removeAttribute("aria-selected");
  }
  const controls = shell.querySelector(".reader-controls"),
    fontTools = shell.querySelector(".reader-tools"),
    footer = shell.querySelector(".reader-footer"),
    desktopHeader = shell.querySelector(".reader-header");
  const layout = shell.querySelector(".reader-layout");
  function applyText() {
    window.AtlasScript?.apply(shell);
  }
  function setBackgroundInert(value) {
    layout.inert = value;
    bar.inert = value;
    dock.inert = value;
  }
  function chooseTool(name) {
    for (const button of tools.querySelectorAll("[data-mobile-tool]"))
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.mobileTool === name),
      );
    el("reader-mobile-catalog").hidden = name !== "catalog";
    el("reader-mobile-settings").hidden = name !== "settings";
    if (!tools.hidden) {
      el("reader-open-catalog").setAttribute(
        "aria-expanded",
        String(name === "catalog"),
      );
      el("reader-open-settings").setAttribute(
        "aria-expanded",
        String(name === "settings"),
      );
    }
  }
  function showTools(name = "settings") {
    if (!mobile) return;
    onCloseMap();
    previousFocus = document.activeElement;
    chooseTool(name);
    tools.hidden = false;
    setBackgroundInert(true);
    el("reader-open-catalog").setAttribute(
      "aria-expanded",
      String(name === "catalog"),
    );
    el("reader-open-settings").setAttribute(
      "aria-expanded",
      String(name === "settings"),
    );
    applyText();
    el("reader-mobile-tools-close").focus({ preventScroll: true });
  }
  function closeTools({ restoreFocus = true } = {}) {
    if (tools.hidden) return;
    tools.hidden = true;
    setBackgroundInert(false);
    el("reader-open-catalog").setAttribute("aria-expanded", "false");
    el("reader-open-settings").setAttribute("aria-expanded", "false");
    if (
      restoreFocus &&
      previousFocus?.isConnected &&
      previousFocus.getClientRects().length
    )
      previousFocus.focus({ preventScroll: true });
  }
  function setImmersive(value) {
    if (!mobile) return;
    const anchor = captureAnchor();
    closeTools({ restoreFocus: false });
    immersive = !!value;
    shell.classList.toggle("reader-immersive", immersive);
    try {
      localStorage.setItem("sanguo-reader-immersive", immersive ? "1" : "0");
    } catch {}
    el("reader-immerse").setAttribute("aria-pressed", String(immersive));
    restoreAnchor(anchor);
    applyText();
    (immersive ? reveal : el("reader-immerse")).focus({ preventScroll: true });
  }
  function update(data) {
    current = data;
    if (data.view === "text" && pendingAnchor) {
      restoreAnchor(pendingAnchor);
      pendingAnchor = null;
    }
    if (data.view === "text" && !data.loading && !shell.hidden)
      requestAnimationFrame(() => {
        cachedAnchor = captureAnchor() || cachedAnchor;
      });
    el("reader-mobile-chapter").querySelector("b").textContent = data.loading
      ? "原文载入中"
      : data.chapter
        ? `第${data.chapter}回`
        : "原文精读";
    el("reader-mobile-chapter").querySelector("small").textContent =
      data.chapter && !data.loading
        ? data.paragraphId===Bookends.credit?"卷末":`${Number((data.paragraphId || "").split("p")[1]) || 1} / ${data.total} 段`
        : "";
    el("reader-mobile-back").textContent =
      data.view === "notes" ? "‹ 返回原文" : "‹ " + data.backLabel;
    el("reader-font-value").textContent = `${data.fontSize}`;
    el("reader-smaller").disabled = data.fontSize <= 16;
    el("reader-larger").disabled = data.fontSize >= 25;
    el("reader-notes-tab").disabled = !!data.loading || !data.chapter;
    notesExit.textContent = data.backLabel;
  }
  function syncLayout() {
    const next = query.matches;
    if (next === mobile && shell.classList.contains("reader-mobile") === next)
      return;
    const anchor = cachedAnchor || captureAnchor();
    closeTools({ restoreFocus: false });
    mobile = next;
    shell.classList.toggle("reader-mobile", mobile);
    shell.classList.toggle("reader-immersive", mobile && immersive);
    if (mobile) {
      el("reader-mobile-catalog").appendChild(controls);
      el("reader-mobile-catalog").appendChild(footer);
      el("reader-mobile-settings-slot").appendChild(fontTools);
    } else {
      desktopHeader.appendChild(fontTools);
      desktopHeader.after(controls);
      layout.after(footer);
    }
    el("reader-immerse").setAttribute(
      "aria-pressed",
      String(mobile && immersive),
    );
    restoreAnchor(anchor);
  }
  el("reader-mobile-back").addEventListener("click", () =>
    current.view === "notes" ? onText() : onClose(),
  );
  el("reader-mobile-chapter").addEventListener("click", () =>
    showTools("catalog"),
  );
  el("reader-open-catalog").addEventListener("click", () =>
    showTools("catalog"),
  );
  el("reader-open-settings").addEventListener("click", () =>
    showTools("settings"),
  );
  el("reader-mobile-tools-close").addEventListener("click", () => closeTools());
  el("reader-immerse").addEventListener("click", () => setImmersive(true));
  el("reader-settings-immerse").addEventListener("click", () => {
    onText();
    setImmersive(true);
  });
  reveal.addEventListener("click", () => setImmersive(false));
  tools.addEventListener("click", (e) => {
    if (e.target === tools) closeTools();
    const tab = e.target.closest("[data-mobile-tool]");
    if (tab) chooseTool(tab.dataset.mobileTool);
  });
  shell.querySelector("#reader-scroll").addEventListener("click", (e) => {
    if (
      mobile &&
      immersive &&
      tools.hidden &&
      current.view === "text" &&
      !window.getSelection()?.toString() &&
      !e.target.closest('button,a,input,select,summary,details,[role="button"]')
    )
      setImmersive(false);
  });
  let layoutWidth = innerWidth;
  window.addEventListener("resize", () => {
    const widthChanged = Math.abs(innerWidth - layoutWidth) > 1;
    layoutWidth = innerWidth;
    // 地址栏伸缩等高度变化交给正常滚动；宽度变化时才恢复文字锚点。
    if (shell.hidden || !mobile || !widthChanged) return;
    const anchor = cachedAnchor;
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      if (current.view === "text") restoreAnchor(anchor);
      else pendingAnchor = anchor;
    });
  });
  query.addEventListener("change", syncLayout);
  syncLayout();
  return {
    update,
    showTools,
    closeTools,
    setImmersive,
    isMobile: () => mobile,
    isImmersive: () => mobile && immersive,
    isToolsOpen: () => !tools.hidden,
    getAnchor: () => cachedAnchor,
    rememberAnchor: () => {
      cachedAnchor = captureAnchor() || cachedAnchor;
    },
    deferAnchor: (anchor) => {
      pendingAnchor = anchor;
    },
    focusScope: () => (tools.hidden ? shell : tools),
    focusBack: () => {
      el(mobile ? "reader-mobile-back" : "reader-close").focus({ preventScroll: true });
    },
  };
};
