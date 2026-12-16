/* global document, URL */
(() => {
  const script = document.currentScript;
  if (!script) return;
  const source = new URL("/widget", script.src);
  if (source.protocol !== "https:" && source.hostname !== "localhost" && source.hostname !== "127.0.0.1") return;
  const frame = document.createElement("iframe");
  frame.src = source.href;
  frame.title = "TokenYield monthly LLM cost calculator";
  frame.loading = "lazy";
  frame.referrerPolicy = "no-referrer";
  frame.setAttribute("sandbox", "allow-scripts allow-popups allow-popups-to-escape-sandbox");
  frame.setAttribute("width", "100%");
  frame.setAttribute("height", "630");
  frame.style.cssText = "display:block;width:100%;max-width:720px;border:0";
  script.after(frame);
})();
