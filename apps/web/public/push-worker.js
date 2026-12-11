const artisanIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

self.addEventListener("push", (event) => {
  event.waitUntil((async () => {
    let data;
    try { data = event.data?.json(); } catch { return; }
    if (data?.type !== "artisan-request" || typeof data.artisanId !== "string"
      || !artisanIdPattern.test(data.artisanId) || typeof data.title !== "string" || typeof data.body !== "string") return;
    const actions = [
      { action: "approve", title: data.approve },
      { action: "reject", title: data.reject },
    ].filter(({ title }) => typeof title === "string" && title.length > 0);
    await self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icon-192.png",
      tag: "artisan-request-" + data.artisanId,
      data: { artisanId: data.artisanId },
      actions,
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  const artisanId = event.notification.data?.artisanId;
  if (typeof artisanId !== "string" || !artisanIdPattern.test(artisanId)) return;
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL("/", self.registration.scope);
    target.hash = "#organiser/artisans";
    target.searchParams.set("artisan", artisanId);
    if (event.action === "approve" || event.action === "reject") target.searchParams.set("decision", event.action);

    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const app = windows.find((client) => {
      const { pathname, origin } = new URL(client.url);
      return origin === target.origin && (pathname === "/" || pathname.startsWith("/join/"));
    });
    if (app) {
      try {
        const client = await app.navigate(target.href);
        if (client) return await client.focus();
      } catch {
        // L'onglet a pu se fermer pendant la navigation.
      }
    }
    await self.clients.openWindow(target.href);
  })());
});

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(self.clients.matchAll({ type: "window" }).then((windows) => {
    for (const window of windows) window.postMessage({ type: "push-subscription-changed" });
  }));
});
