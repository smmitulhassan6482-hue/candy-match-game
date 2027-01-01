const CACHE_NAME = 'fruit-crush-offline-v6';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './Style.css',
  './game.js',
  './Board fruit 1.PNG',
  './Board fruit 2.PNG',
  './Board fruit 3.PNG',
  './Board fruit 4.PNG',
  './Chips blast.PNG',
  './Bomb blast.PNG',
  './Super blast.PNG',
  './Roket blast.PNG',
  './Arrow flash up-down.PNG',
  './Arrow flash left-right.PNG',
  './Map 1.jpg',
  './Map 2.jpg',
  './Map 3.jpg',
  './Map 4.jpg',
  './Map 5.jpg',
  './Map 6.jpeg',
  './Map 7.jpeg',
  './Map 8.jpeg',
  './Map 9.jpeg',
  './Coin bar.PNG',
  './Coin.png',
  './Gift.png',
  './Piggy coin.png',
  './Save 2.png',
  './Follow .png',
  './Fruit blast.mp3',
  './Fruit going down.mp3',
  './Upore fruit:tiles collect.mp3',
  './Roket blast.wav',
  './Clear line.mp3',
  './Super blast retro (mp3cut.net).wav',
  './Bomb blast.mp3',
  './Click button .mp3',
  './Star receiver .mp3',
  './winning-218995.mp3',
  './coin-recieved-230517.mp3',
  './Background .mp3'
];

// ইনস্টল হওয়ার সময় সব ছবি ও সাউন্ড ফোনের মেমোরিতে সেভ রাখা
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return Promise.allSettled(
        ASSETS_TO_CACHE.map(url => cache.add(encodeURI(url)).catch(() => {}))
      );
    })
  );
  self.skipWaiting();
});

// পুরনো ক্যাশ পরিষ্কার রাখা
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// অফলাইনে থাকলে ফোনের সেভ করা ফাইল থেকে গেম চালানো
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cached => {
      return cached || fetch(event.request).then(response => {
        if (response && response.status === 200 && event.request.method === 'GET') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => cached);
    })
  );
});
