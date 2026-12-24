/* Service worker Syntx AI Toolkit: precache сборки и статики, network-first для навигации. */
import { build, files, prerendered, version } from '$service-worker';

const CACHE = `syntx-toolkit-${version}`;
const ASSETS = [...new Set([...build, ...files, ...prerendered])];
const OFFLINE = ASSETS.find((asset) => asset.endsWith('404.html')) ?? ASSETS[0];

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(ASSETS))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	if (new URL(request.url).origin !== self.location.origin) return;

	if (request.mode === 'navigate') {
		event.respondWith(
			fetch(request)
				.catch(() =>
					caches
						.match(request)
						.then((hit) => hit || caches.match(OFFLINE))
				)
		);
		return;
	}

	event.respondWith(
		caches.match(request).then((hit) => {
			if (hit) return hit;
			return fetch(request).then((response) => {
				if (response.ok) {
					const copy = response.clone();
					caches.open(CACHE).then((cache) => cache.put(request, copy));
				}
				return response;
			});
		})
	);
});
