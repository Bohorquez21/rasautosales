/* Tombstone service worker.
 *
 * An old Workbox service worker was registered on this domain and is still
 * active in the browser of everyone who has visited before. Its precache
 * keeps serving them the js and css from whenever it was installed, so new
 * deployments never reach returning visitors: the files on the server change
 * and the page they see does not.
 *
 * The script itself had been removed from the repo, which does not undo the
 * registration. It only means the browser has nothing to replace it with.
 * This file is that replacement. It takes over, empties every cache the old
 * worker left behind, unregisters itself, and reloads any open page so the
 * visitor lands on the real files.
 *
 * Browsers re-check this script on navigation once their copy is a day old,
 * so returning visitors clear themselves within about 24 hours of their next
 * visit. Do not delete this file. Removing it would leave the registration
 * in place again for anyone who has not been back since.
 */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
      await self.registration.unregister();

      /* Reload open pages so they pick up the real files straight away.
         There is no reload loop: by this point the registration is gone. */
      const windows = await self.clients.matchAll({ type: "window" });
      windows.forEach((c) => {
        if ("navigate" in c) c.navigate(c.url);
      });
    })()
  );
});

/* Pass every request straight to the network while this runs. */
self.addEventListener("fetch", () => {});
