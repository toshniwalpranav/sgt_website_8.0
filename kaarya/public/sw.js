// Kaarya service worker: shows push notifications and opens the linked page on click.
self.addEventListener("push", (event) => {
  let data = { title: "Kaarya", body: "", url: "/" };
  try { data = { ...data, ...event.data.json() }; } catch (e) {}
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: new URL("icon-192.png", self.registration.scope).href,
      badge: new URL("icon-192.png", self.registration.scope).href,
      data: { url: data.url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // Links like "/stories/SGT-101" are inside Kaarya, so resolve them under its scope (/kaarya/).
  const url = new URL(String(event.notification.data?.url || "/").replace(/^\//, ""), self.registration.scope).href;
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.startsWith(self.location.origin) && "focus" in c) { c.navigate(url); return c.focus(); }
      }
      return clients.openWindow(url);
    }),
  );
});
