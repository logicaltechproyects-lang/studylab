// pyworker.js — runs Python (Pyodide) in a separate thread, so a slow or infinite program
// never freezes the app. The page sends { id, code } and gets back { id, out } or { id, error }.
/* global loadPyodide */
importScripts("../vendor/pyodide/pyodide.js");

const ready = loadPyodide({ indexURL: new URL("../vendor/pyodide/", self.location.href).href });

// Run one program at a time (each run captures its own output).
let queue = Promise.resolve();
self.onmessage = (e) => { queue = queue.then(() => runOne(e.data)); };

async function runOne({ id, code }) {
  try {
    const py = await ready;
    let out = "";
    py.setStdout({ batched: (s) => { out += s + "\n"; } });
    py.setStderr({ batched: (s) => { out += s + "\n"; } });
    await py.runPythonAsync(code);
    self.postMessage({ id, out });
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message || err) });
  }
}
ready.then(() => self.postMessage({ id: "ready" }), (err) => self.postMessage({ id: "ready", error: String(err) }));
