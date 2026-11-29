// node cdp.mjs info|install|installRaw — runs one step in Sylphe's main window (opened with
// --remote-debugging-port=9229) through the Chromium debugger and prints the result as JSON.
const EXPR = {
  info: 'window.api.updateInfo()',
  install: `new Promise((res) => {
    const seen = [];
    window.api.onUpdateProgress((p) => seen.push(p.phase === 'download' ? 'download ' + p.pct : p.phase));
    window.api.installUpdate().then((r) => res({ ...r, progress: seen.length, first: seen[0], last: seen.slice(-2) }));
  })`,
  installRaw: 'window.api.installUpdate()',
};
const expr = EXPR[process.argv[2]];
if (!expr) { console.error('usage: node cdp.mjs info|install|installRaw'); process.exit(2); }
let page = null;
for (let i = 0; i < 60 && !page; i++) {
  try { page = (await (await fetch('http://127.0.0.1:9229/json/list')).json()).find((t) => t.type === 'page' && /index\.html/.test(t.url)); } catch { /* not up yet */ }
  if (!page) await new Promise((r) => setTimeout(r, 1000));
}
if (!page) { console.error('the main window did not open'); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
let n = 0;
const wait = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
await new Promise((r) => { ws.onopen = r; });
const ev = (expression) => new Promise((r) => {
  const id = ++n;
  wait.set(id, r);
  ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
});
for (let i = 0; i < 40; i++) {
  const d = await ev('typeof window.api?.installUpdate');
  if (d.result?.result?.value === 'function') break;
  await new Promise((r) => setTimeout(r, 500));
}
const d = await ev(expr);
if (d.result?.exceptionDetails) { console.error(JSON.stringify(d.result.exceptionDetails)); process.exit(1); }
console.log(JSON.stringify(d.result?.result?.value ?? null));
ws.close();
process.exit(0);
