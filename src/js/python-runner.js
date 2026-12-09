// python-runner.js — runs your Python code with the Python Lab tests, inside a Web Worker.
// If the program takes too long (for example an infinite loop), the worker is stopped and restarted.

import { harness } from "./lab.js";

let worker = null;
let seq = 0;
const waiting = new Map();
let ready = null; // resolves when Python finished loading in the worker

function start() {
  worker = new Worker("js/pyworker.js");
  let markReady;
  ready = new Promise((r) => { markReady = r; });
  worker.onmessage = (e) => {
    if (e.data.id === "ready") { markReady(e.data); return; }
    const job = waiting.get(e.data.id);
    if (!job) return;
    waiting.delete(e.data.id);
    job.resolve(e.data);
  };
}

// Load Python in the background (the first time takes a few seconds).
export function warmUp() { if (!worker) start(); }

export async function runPython(code, tests, timeoutMs = 8000) {
  if (!worker) start();
  const boot = await ready; // the time limit only counts once Python is loaded
  if (boot.error) return { error: { type: "Python", msg: "Python could not start: " + boot.error, line: null }, out: "", results: [] };
  const w = worker; // the worker this run uses (it may be replaced while we wait)
  const id = ++seq;
  const answer = new Promise((resolve) => waiting.set(id, { resolve }));
  worker.postMessage({ id, code: harness(code, tests) });
  const timeout = new Promise((resolve) => setTimeout(() => resolve({ id, timeout: true }), timeoutMs));
  const res = await Promise.race([answer, timeout]);
  if (res.timeout) {
    waiting.delete(id);
    w.terminate(); // stop the stuck program
    if (worker === w) worker = null;
    return { error: { type: "Timeout", msg: "Your program took too long — maybe a loop that never ends.", line: null }, out: "", results: tests.map((t) => ({ ok: false, got: "(no result)", expect: t.out ?? t.expect, call: t.call })) };
  }
  if (res.error) return { error: { type: "Python", msg: res.error, line: null }, out: "", results: [] };
  try {
    return JSON.parse(res.out.trim().split("\n").pop());
  } catch {
    return { error: { type: "Python", msg: "Could not read the result. Try running again.", line: null }, out: res.out || "", results: [] };
  }
}
