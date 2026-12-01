(function () {
  var DB = 'kaseet-voices', ST = 'kv';
  function open() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ST); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function get(k) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var q = db.transaction(ST).objectStore(ST).get(k);
        q.onsuccess = function () { res(q.result); };
        q.onerror = function () { rej(q.error); };
      });
    });
  }
  function set(k, v) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(ST, 'readwrite');
        tx.objectStore(ST).put(v, k);
        tx.oncomplete = function () { res(); };
        tx.onerror = function () { rej(tx.error); };
      });
    });
  }
  var ch = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('kaseet-voices') : null;
  // samples: [category, title, seconds, audioBlob?, fileName?]
  var defaults = [
    { name: 'طارق المومني', added: '2026-03-01', featured: true, gender: 'ذكر', age: '30–40', dialect: 'فصحى', type: 'وثائقي', tones: ['عميق', 'رزين'], cover: 'assets/sm/cv-doc.jpg',
      samples: [['وثائقي', 'رحلة إلى وادي رم', 249], ['وثائقي', 'تاريخ البتراء', 182], ['إعلاني', 'إعلان بنك — نسخة رزينة', 34], ['رد آلي', 'ترحيب مؤسّسي', 22]] },
    { name: 'ليلاس جروان', added: '2026-04-12', featured: false, gender: 'أنثى', age: '25–35', dialect: 'فصحى', type: 'إخباري', tones: ['واضح', 'رسمي'], cover: 'assets/sm/cv-news.jpg',
      samples: [['إخباري', 'نشرة اقتصادية', 405], ['إخباري', 'موجز رياضي', 96], ['تقرير', 'تقرير مصوّر — المناخ', 154], ['رد آلي', 'قائمة خيارات شركة اتصالات', 41]] },
    { name: 'هنادي البلوي', added: '2026-06-20', featured: false, gender: 'أنثى', age: '25–35', dialect: 'أردنية', type: 'بودكاست', tones: ['دافئ', 'قريب'], cover: 'assets/sm/cv-pod.jpg',
      samples: [['بودكاست', 'حلقة: البدايات', 341], ['بودكاست', 'مقدّمة برنامج', 48], ['إعلاني', 'إعلان مقهى — لهجة أردنية', 30], ['كتب صوتية', 'مقطع من رواية', 210]] },
    { name: 'رغد يغنم', added: '2026-08-05', featured: false, gender: 'أنثى', age: '20–30', dialect: 'فصحى', type: 'أطفال', tones: ['مرح', 'حيوي'], cover: 'assets/sm/cv-kids.jpg',
      samples: [['أطفال', 'قصة الأرنب الذكي', 411], ['أطفال', 'أغنية تعليمية — الحروف', 75], ['تعليمي', 'شرح درس علوم', 132]] },
    { name: 'جمانة المؤقت', added: '2026-09-28', featured: false, gender: 'أنثى', age: '25–35', dialect: 'أردنية', type: 'إعلاني', tones: ['حماسي', 'واثق'], cover: 'assets/sm/cv-ad.jpg',
      samples: [['إعلاني', 'إعلان عطور', 30], ['إعلاني', 'برومو مهرجان', 45], ['إعلاني', 'إعلان تطبيق توصيل', 28], ['رد آلي', 'رسالة انتظار', 26], ['بودكاست', 'فاصل برنامج', 18]] }
  ];
  window.KaseetStore = {
    defaults: defaults,
    load: function () { return get('voices').then(function (v) { return v || null; }); },
    save: function (voices) { return set('voices', voices).then(function () { if (ch) ch.postMessage('updated'); }); },
    onChange: function (fn) { if (ch) ch.onmessage = fn; },
    categories: ['وثائقي', 'إخباري', 'إعلاني', 'بودكاست', 'كتب صوتية', 'أطفال', 'تعليمي', 'تقرير', 'رد آلي', 'دوبلاج'],
    ages: ['18–25', '20–30', '25–35', '30–40', '40–50', '50+'],
    dialects: ['فصحى', 'أردنية', 'خليجية', 'مصرية', 'شامية']
  };
})();
