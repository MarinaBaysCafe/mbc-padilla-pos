/* The one-time import into Padilla's own storage names. */
const fs = require('fs'), path = require('path');
const { JSDOM } = require('jsdom');
const { IDBFactory } = require('fake-indexeddb');
const html = fs.readFileSync(path.join(__dirname, '..', 'migrate.html'), 'utf8');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

(async () => {
  const idb = new IDBFactory();
  const open = idb.open('mbc-orders', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('sales', { keyPath: 'id' });
  const db = await req(open);
  await req(db.transaction('sales', 'readwrite').objectStore('sales').put({ id: 'a', net: 100 }));
  db.close();

  const dom = new JSDOM(html, { url: 'https://site/padilla/migrate.html', runScripts: 'dangerously',
    beforeParse(w) { w.indexedDB = idb; w.localStorage.setItem('marinabays_sales_v1', '{"sales":[]}'); } });
  const w = dom.window;
  w.document.getElementById('import').click();
  for (let i = 0; i < 100 && !w.localStorage.getItem('mbcpadilla.migrated'); i++) await new Promise(r => setTimeout(r, 20));

  ok(w.localStorage.getItem('mbcpadilla.migrated') === 'imported', 'import finishes');
  ok(w.localStorage.getItem('mbcpadilla_sales_v1') === '{"sales":[]}', 'localStorage is copied');
  ok(w.localStorage.getItem('marinabays_sales_v1') !== null, 'old data is left in place');
  const copy = await req(idb.open('mbcpadilla-orders'));
  ok((await req(copy.transaction('sales').objectStore('sales').getAll())).length === 1, 'IndexedDB orders are copied');
  ok(!(await idb.databases()).some(d => d.name === 'mbc_vault'), 'a missing old database is not created');
  console.log(failed ? failed + ' failed' : 'all 5 passed');
  process.exit(failed ? 1 : 0);
})();
