// sw.js — Service Worker: saves the app files so StudyLab opens even without internet.
// When you change the app, increase VERSION so the browser downloads the new files.

const VERSION = "studylab-v18";
const FILES = [
  "./", "./index.html", "./css/style.css",
  "./js/app.js", "./js/db.js", "./js/srs.js", "./js/ai.js", "./js/english.js", "./js/backup.js", "./js/ui.js", "./js/content.js", "./js/brain.js", "./js/brain-view.js", "./js/icons.js", "./js/paths/cs.js", "./js/paths/more.js", "./js/paths/study.js",
  "./js/dictionary/index.js", "./js/dictionary/terms-core.js", "./js/dictionary/terms-tools.js", "./js/dictionary-view.js",
  "./js/math.js", "./js/math-view.js", "./vendor/ts-fsrs.js", "./js/lab.js", "./js/lab-view.js", "./js/weekly-view.js", "./js/python-runner.js", "./js/pyworker.js", "./js/dictionary/python-practice.js",
  "./vendor/3d-force-graph.min.js", "./js/pclab-parts.js", "./js/pclab-view.js", "./js/pclab-models.js", "./js/pclab-mini.js", "./js/pclab-inside.js", "./js/pclab-laptop.js",
  "./vendor/three/three.module.js", "./vendor/three/three.core.js", "./vendor/three/addons/loaders/GLTFLoader.js",
  "./vendor/three/addons/utils/BufferGeometryUtils.js", "./vendor/three/addons/utils/SkeletonUtils.js", "./vendor/three/addons/controls/OrbitControls.js",
  "./vendor/three/addons/environments/RoomEnvironment.js", "./vendor/three/addons/libs/meshopt_decoder.module.js",
  "./js/learn.js", "./js/learn-view.js", "./js/paths/index.js", "./js/paths/web.js",
  "./fonts/space-grotesk-latin-400-normal.woff2", "./fonts/space-grotesk-latin-500-normal.woff2",
  "./fonts/space-grotesk-latin-700-normal.woff2", "./fonts/jetbrains-mono-latin-400-normal.woff2",
  "./fonts/jetbrains-mono-latin-700-normal.woff2",
  "./manifest.webmanifest", "./icons/icon.svg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// "Network first": try the newest file; if offline, use the saved copy.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // AI calls go straight to the network
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
