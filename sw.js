const CACHE_NAME = "pf-hub-v5";
const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(SHELL_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE_NAME; })
            .map(function(k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function(event) {
  var req = event.request;
  var url = req.url || "";
  // Never intercept Apps Script API or non-GET calls
  if (req.method !== "GET" || url.indexOf("script.google.com") !== -1 || url.indexOf("script.googleusercontent.com") !== -1) {
    return;
  }
  // Network-first for HTML so app updates arrive immediately, falling back to cache offline
  if (req.mode === "navigate" || url.endsWith("index.html")) {
    event.respondWith(
      fetch(req).then(function(res) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function(cache) { cache.put(req, copy); });
        return res;
      }).catch(function() {
        return caches.match("./index.html");
      })
    );
    return;
  }
  // Cache-first for static assets
  event.respondWith(
    caches.match(req).then(function(cached) {
      return cached || fetch(req).then(function(res) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function(cache) { cache.put(req, copy); });
        return res;
      });
    })
  );
});
