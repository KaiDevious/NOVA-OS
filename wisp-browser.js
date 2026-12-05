(() => {
  "use strict";
  // Resolve runtime assets from this script, not the page URL. This remains correct
  // even when GitHub Pages is opened without a trailing slash or from a nested route.
  const scriptUrl = document.currentScript && document.currentScript.src;
  const base = new URL("./", scriptUrl || location.href);
  const path = name => new URL(name, base).href;
  const WISP_URL = "wss://wisp.mercurywork.shop/";
  let bootPromise = null;
  let controller = null;
  let transport = null;
  const activeStatuses = new Set();
  const setStatus = (node, message) => {
    if (!node) return;
    const target = node.querySelector(".wisp-status-message") || node;
    target.textContent = message;
  };
  const loadScript = src => new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = path(src);
    script.onload = resolve;
    script.onerror = () => reject(new Error("Could not load " + src));
    document.head.appendChild(script);
  });
  async function boot() {
    if (controller) return controller;
    if (bootPromise) return bootPromise;
    bootPromise = (async () => {
      if (!("serviceWorker" in navigator)) throw new Error("This browser does not support service workers.");
      const registration = await navigator.serviceWorker.register(path("sw.js"), {
        scope: base.pathname,
        updateViaCache: "none"
      });
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error("NOVA's browser worker did not take control. Reload NOVA and try again.")), 12000);
          navigator.serviceWorker.addEventListener("controllerchange", () => { clearTimeout(timer); resolve(); }, { once: true });
        });
      }
      const worker = navigator.serviceWorker.controller || registration.active;
      if (!worker) throw new Error("The NOVA browser worker is not active.");
      await loadScript("scram/scramjet.js");
      await loadScript("controller/controller.api.js");
      await loadScript("utils/scramjet-utils.js");
      const { default: LibcurlClient } = await import(path("libcurl/index.mjs"));
      transport = new LibcurlClient({ wisp: WISP_URL });
      await transport.init();
      const originalRequest = transport.request.bind(transport);
      transport.request = async (...args) => {
        try {
          const response = await originalRequest(...args);
          for (const node of activeStatuses) {
            if (node.isConnected) setStatus(node, "Wisp tunnel responding · " + response.status);
            else activeStatuses.delete(node);
          }
          return response;
        } catch (error) {
          const message = error && error.message ? error.message : String(error);
          console.error("[NOVA Wisp] Destination request failed:", error);
          for (const node of activeStatuses) {
            if (node.isConnected) setStatus(node, "Wisp request failed: " + message);
            else activeStatuses.delete(node);
          }
          throw error;
        }
      };
      const api = window.$scramjetController;
      if (!api || !api.Controller) throw new Error("Scramjet controller did not load.");
      controller = new api.Controller({
        serviceworker: worker,
        transport,
        config: {
          prefix: base.pathname + "~/sj/",
          scramjetPath: path("scram/scramjet.js"),
          injectPath: path("controller/controller.inject.js"),
          wasmPath: path("scram/scramjet.wasm")
        }
      });
      await controller.wait();
      setInterval(() => navigator.serviceWorker.controller?.postMessage("keepalive"), 15000);
      return controller;
    })().catch(error => { bootPromise = null; throw error; });
    return bootPromise;
  }
  async function attach(iframe, url, statusNode) {
    try {
      if (statusNode) {
        setStatus(statusNode, "Starting NOVA browser…");
        activeStatuses.add(statusNode);
      }
      const ctl = await boot();
      const frame = ctl.createFrame(iframe);
      frame.go(url);
      if (statusNode) setStatus(statusNode, "Browser ready · waiting for Wisp response…");
      return frame;
    } catch (error) {
      if (statusNode) setStatus(statusNode, "Browser setup failed: " + error.message);
      if (statusNode) activeStatuses.delete(statusNode);
      throw error;
    }
  }
  window.NOVAWisp = {
    endpoint: WISP_URL,
    ready: () => boot(),
    attach,
    get connected() { return Boolean(controller); }
  };
})();