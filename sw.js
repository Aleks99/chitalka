// Keeps the reader working without internet: the page and its libraries are saved on the phone.
// The page itself is fetched fresh when online (to get updates) and taken from the phone when offline.
const CACHE='chitalka-v40';
const LIBS=[
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'
];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all([c.add('./').catch(()=>{}),...LIBS.map(u=>c.add(new Request(u,{mode:'no-cors'})).catch(()=>{}))])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  // translators are never cached
  if(/googleapis\.com$|openai\.com$|deepseek\.com$/.test(u.hostname)&&!/fonts\.googleapis\.com/.test(u.hostname))return;
  const isPage=r.mode==='navigate'||(u.origin===location.origin&&/\/(index\.html)?$/.test(u.pathname));
  if(isPage){
    // on a weak connection the phone used to wait for the page from the internet; now after 2.5 s the saved copy opens,
    // and the fresh page is still saved for the next start
    e.respondWith(new Promise(resolve=>{let done=false;const fin=x=>{if(!done){done=true;resolve(x)}};
      const t=setTimeout(()=>caches.match('./').then(hit=>{if(hit)fin(hit)}),2500);
      fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put('./',cp))}clearTimeout(t);fin(res)})
        .catch(()=>caches.match('./').then(hit=>{clearTimeout(t);fin(hit||Response.error())}))}));
    return;
  }
  if(/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|tessdata\.projectnaptha\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(u.hostname)||u.origin===location.origin){
    e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));return res})));
  }
});
