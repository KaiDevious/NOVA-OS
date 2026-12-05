(() => {
  "use strict";
  const base = new URL("./", location.href);
  const path = name => new URL(name, base).pathname;
  const WISP_URL = "wss://wisp.mercurywork.shop/";
  let bootPromise = null;
  let controller = null;
  let transport = null;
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
      const api = window.$scramjetController;
      if (!api || !api.Controller) throw new Error("Scramjet controller did not load.");
      controller = new api.Controller({
        serviceworker: worker,
        transport,
        config: {
          prefix: path("~ /sj/").replace("~%20", "~/"),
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
      if (statusNode) statusNode.textContent = "Connecting to NOVA Wisp…";
      const ctl = await boot();
      const frame = ctl.createFrame(iframe);
      frame.go(url);
      if (statusNode) statusNode.textContent = "Connected · Wisp browser";
      return frame;
    } catch (error) {
      if (statusNode) statusNode.textContent = "Browser setup failed: " + error.message;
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