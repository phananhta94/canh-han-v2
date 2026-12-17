// Service worker của Canh Hạn: mở app tức thì từ bản lưu trong máy (cả khi mất mạng).
// Cập nhật theo VERSION: mỗi lần đăng bản mới PHẢI đổi VERSION ở đây, data-ban của index.html và dấu bản
// đầu 5 file JS (test kiểm cả ba). Trình duyệt chỉ tải lại sw.js (vài KB) để biết có bản mới; có thì service
// worker mới tải trọn bộ file của bản đó vào bộ nhớ riêng rồi mới thay bản cũ (không bao giờ nửa cũ nửa mới).
const VERSION = "canh-han-v2-7";
const ICONS = "canh-han-v2-logo"; // logo dịch vụ (Google Favicon, logo ngân hàng VietQR), tách riêng khỏi bản cũ v1
// File tĩnh có ?v=VERSION trong index.html để bộ nhớ đệm HTTP không trả bản cũ.
const TINH = ["app.css", "theme.js", "nen.js", "giao-dien.js", "thao-tac.js", "nhap-lieu.js", "khoi-dong.js"];
const SHELL = ["index.html", "manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png", ...TINH.map((f) => `${f}?v=${VERSION}`)];

self.addEventListener("install", (e) => {
  // cache: "reload": lấy thẳng từ máy chủ, không lấy bản cũ trong bộ nhớ đệm HTTP. addAll: thiếu một file thì hỏng cả lần cài.
  // index.html tải về phải đúng bản này (GitHub Pages đang đăng dở có thể còn trả bản cũ): sai thì bỏ, lần mở sau cài lại.
  e.waitUntil((async () => {
    try {
      const c = await caches.open(VERSION);
      await c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })));
      const trang = await (await c.match("index.html")).clone().text();
      if (!trang.includes(`data-ban="${VERSION}"`)) throw new Error("index.html chưa phải bản " + VERSION);
    } catch (loi) { await caches.delete(VERSION); throw loi; } // cài hỏng: không để lại cache dở
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const cu = (await caches.keys()).filter((k) => k.startsWith("canh-han-v2-") && k !== VERSION && k !== ICONS);
    await Promise.all(cu.map((k) => caches.delete(k)));
    await self.clients.claim();
    // Thay bản cũ (không phải lần cài đầu): báo app đang mở để hiện "Có bản mới · Tải lại".
    if (cu.length) (await self.clients.matchAll({ type: "window" })).forEach((w) => w.postMessage({ type: "ban-moi" }));
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Logo dịch vụ: lấy bản lưu trước, chưa có thì tải và lưu. Mất mạng mà chưa có thì app hiện emoji.
  if ((url.hostname === "www.google.com" && url.pathname === "/s2/favicons") || url.hostname === "cdn.vietqr.io") {
    e.respondWith(caches.open(ICONS).then(async (c) => {
      const hit = await c.match(req.url);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === "opaque") c.put(req.url, res.clone());
      return res;
    }));
    return;
  }
  // Không đụng tới lệnh gọi máy chủ (Supabase, Worker) hay bất kỳ trang ngoài nào khác.
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate" || url.pathname.endsWith("/index.html")) {
    // Trang chính: lấy từ bộ nhớ của đúng bản này (không chờ mạng); chưa có thì tải.
    e.respondWith(caches.open(VERSION).then((c) => c.match("index.html")).then((hit) => hit || fetch(req.url, { cache: "no-cache", credentials: "same-origin" })));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});

// Bản app cũ (trước khi tách file) nhắn "kiem-tra" để hỏi bản mới: giờ chỉ cần hỏi lại sw.js.
self.addEventListener("message", (e) => { if (e.data && e.data.type === "kiem-tra") e.waitUntil(self.registration.update()); });

// Thông báo đẩy từ push/worker.mjs. Luôn hiện thông báo (iPhone sẽ khóa push nếu nhận mà không hiện).
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : "" }; }
  // Số trên biểu tượng app = việc đến hạn/quá hạn (iPhone: chỉ khi app đã thêm vào Màn hình chính).
  const soBadge = typeof d.badge === "number" && self.navigator.setAppBadge
    ? (d.badge > 0 ? self.navigator.setAppBadge(d.badge) : self.navigator.clearAppBadge()).catch(() => {})
    : Promise.resolve();
  e.waitUntil(Promise.all([soBadge, self.registration.showNotification(d.title || "Canh Hạn", {
    body: d.body || "Có việc sắp tới hạn. Mở app để xem.",
    tag: d.tag || "canh-han-v2",
    icon: "icon-192.png",
    badge: "icon-192.png",
    data: { url: d.url || "./", itemId: (d.data && d.data.itemId) || d.itemId || "" },
  })]));
});

// Bấm vào thông báo: mở app (hoặc đưa cửa sổ đang mở lên trước).
// Thông báo của một mục (có itemId): app đang chạy thì nhận tin OPEN_ITEM, app đóng thì mở ./?open=<id> → Chi tiết mục đó.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const d = e.notification.data || {}, id = String(d.itemId || "");
  const target = new URL(id ? "./?open=" + encodeURIComponent(id) : d.url || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url.startsWith(self.registration.scope) && "focus" in c) {
      if (id) c.postMessage({ type: "OPEN_ITEM", id });
      return Promise.resolve(c.focus()).catch(() => self.clients.openWindow(target));
    }
    return self.clients.openWindow(target);
  }));
});
