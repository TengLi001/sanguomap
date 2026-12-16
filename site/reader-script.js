/* 字形只作用于显示；底本、锚点、链接与检索词条保留原值。 */
(() => {
  let mode = "hans",
    promise,
    toSimple,
    toTraditional;
  const originals = new WeakMap();
  try {
    if (localStorage.getItem("sanguo-reader-script") === "hant") mode = "hant";
  } catch {}
  function initialize() {
    toSimple = AtlasOpenCC.Converter({ from: "t", to: "cn" });
    toTraditional = AtlasOpenCC.Converter({ from: "cn", to: "t" });
  }
  function ready() {
    if (toSimple) return Promise.resolve();
    if (window.AtlasOpenCC) {
      try {
        initialize();
        return Promise.resolve();
      } catch {}
    }
    if (!promise)
      promise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "vendor/opencc/reader.js?v=baa630901d25";
        script.fetchPriority = "high";
        const timeout = setTimeout(
          () => fail(new Error("字形组件加载超时，请重试")),
          30000,
        );
        function fail(error) {
          clearTimeout(timeout);
          promise = null;
          script.remove();
          reject(error);
        }
        script.onload = () => {
          try {
            clearTimeout(timeout);
            initialize();
            resolve();
          } catch (e) {
            fail(e);
          }
        };
        script.onerror = () => {
          fail(new Error("字形组件暂未载入，请重试"));
        };
        document.head.appendChild(script);
      });
    return promise;
  }
  const simplified = (value) =>
    toSimple ? toSimple(String(value ?? "")) : String(value ?? "");
  const traditional = (value) =>
    toTraditional ? toTraditional(String(value ?? "")) : String(value ?? "");
  function text(value, original = false) {
    const source = String(value ?? "");
    return mode === "hans"
      ? simplified(source)
      : original
        ? source
        : traditional(source);
  }
  function apply(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode()); ) {
      if (
        !node.data.trim() ||
        node.parentElement?.closest("[data-script-control],script,style")
      )
        continue;
      let record = originals.get(node);
      if (!record || record.output !== node.data)
        record = { source: node.data };
      record.output = text(
        record.source,
        !!node.parentElement?.closest("[data-original-script]"),
      );
      node.data = record.output;
      originals.set(node, record);
    }
    root.lang = mode === "hans" ? "zh-Hans" : "zh-Hant";
    root.querySelectorAll("[data-reader-script]").forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.readerScript === mode),
      );
    });
    root.dataset.script = mode;
  }
  async function setMode(value) {
    if (!["hans", "hant"].includes(value)) return;
    await ready();
    mode = value;
    try {
      localStorage.setItem("sanguo-reader-script", mode);
    } catch {}
  }
  window.AtlasScript = {
    ready,
    isReady: () => !!toSimple,
    text,
    apply,
    setMode,
    simplified,
    traditional,
    getMode: () => mode,
  };
})();
