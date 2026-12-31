// Host only: one place as an A4 PDF, made on the device. Everything its page says comes first,
// then one page with all of its photos. Loaded the first time it is asked for.
const W = 210, H = 297, M = 14, IW = W - M * 2, FOOT = 15; // millimetres
const INK = [27, 31, 36], SOFT = [92, 99, 108], LINE = [223, 226, 230], WASH = [245, 246, 247], ACC = [18, 122, 137];
const PT = 0.3528; // one point, in millimetres

let kit = null; // the library and the two fonts, kept once loaded
async function tools() {
  const font = async (n) => { const r = await fetch(`fonts/pdf/bricolage-${n}.ttf?v=1`); if (!r.ok) throw new Error('font'); let s = ''; for (const b of new Uint8Array(await r.arrayBuffer())) s += String.fromCharCode(b); return btoa(s); };
  const [lib, regular, bold] = await Promise.all([import('./vendor/jspdf.js?v=4.2.1'), font('regular'), font('bold')]);
  return { jsPDF: lib.jsPDF, regular, bold };
}

// a photo as a JPEG, cropped to the shape it will have on the page
async function shot(url, ratio, px, signal) {
  const res = await fetch(url, { signal }); if (!res.ok) throw new Error(`photo ${res.status}`);
  const u = URL.createObjectURL(await res.blob());
  try {
    const im = new Image(); im.src = u; await im.decode();
    const iw = im.naturalWidth, ih = im.naturalHeight, sw = Math.min(iw, ih * ratio), sh = sw / ratio;
    const c = document.createElement('canvas'); c.width = Math.round(Math.min(px, sw)); c.height = Math.round(c.width / ratio);
    c.getContext('2d').drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    const out = c.toDataURL('image/jpeg', 0.84); c.width = c.height = 0; // Safari keeps the memory otherwise
    return out;
  } finally { URL.revokeObjectURL(u); }
}

// `d` is plain text, already in the right language (see pdfData in app.js)
export async function placePdf(d, { signal, onProgress = () => {} } = {}) {
  kit ||= tools().catch((e) => { kit = null; throw e; });
  const { jsPDF, regular, bold } = await kit;

  // the photo grid: three to a row; the first ones go double width when that is what fills the last row
  const n = d.photos.length, gap = 2.5, cw = (IW - gap * 2) / 3, extra = (3 - (n % 3)) % 3, wide = (i) => (extra > 0 && i === 0) || (extra === 2 && i === 3);
  const rows = Math.ceil((n + extra) / 3), top = M + 15, ch = Math.min(cw * 2 / 3, (H - FOOT - top - gap * (rows - 1)) / rows);
  const heroH = 70, jobs = [{ url: d.photos[0].src, r: IW / heroH, px: 1600 }, ...d.photos.map((p, i) => (wide(i) ? { url: p.src, r: (cw * 2 + gap) / ch, px: 1500 } : { url: p.m || p.src, r: cw / ch, px: 900 }))];
  const got = Array(jobs.length).fill(null); let next = 0, done = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < jobs.length) {
      const i = next++, j = jobs[i];
      for (let go = 0; go < 2 && !got[i]; go++) { signal?.throwIfAborted(); try { got[i] = await shot(j.url, j.r, j.px, signal); } catch (e) { if (signal?.aborted) throw e; } }
      onProgress(++done / jobs.length);
    }
  }));
  signal?.throwIfAborted();

  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  for (const [f, s] of [[regular, 'normal'], [bold, 'bold']]) { doc.addFileToVFS(`b-${s}.ttf`, f); doc.addFont(`b-${s}.ttf`, 'B', s); }
  doc.setProperties({ title: d.name, subject: d.where });
  let y = M;
  const set = (size, { b = false, c = INK } = {}) => { doc.setFont('B', b ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(...c); };
  const lh = (size, k = 1.4) => size * PT * k;
  const room = (h) => { if (y + h > H - FOOT) { doc.addPage(); y = M; } };
  const wrap = (t, w, size, o) => { set(size, o); return doc.splitTextToSize(String(t), w); };
  // lines of text from the top edge `at`; returns the height used
  const put = (lines, x, at, size, o = {}) => { set(size, o); const h = lh(size, o.k); lines.forEach((l, i) => doc.text(l, x, at + h * i + size * PT * 1.02, { align: o.align || 'left' })); return lines.length * h; };
  // running text down the page, line by line, so a long one can carry over
  const para = (t, size, o = {}) => { const w = o.w || IW, ls = wrap(t, w, size, o), h = lh(size, o.k); for (const l of ls) { room(h); put([l], o.x || M, y, size, o); y += h; } };
  const photo = (img, x, at, w, h, r = 2) => {
    if (!img) { doc.setFillColor(...WASH); doc.roundedRect(x, at, w, h, r, r, 'F'); return; }
    doc.saveGraphicsState(); doc.roundedRect(x, at, w, h, r, r, null); doc.clip(); doc.discardPath();
    doc.addImage(img, 'JPEG', x, at, w, h, undefined, 'FAST'); doc.restoreGraphicsState();
  };
  const head = (t, need = 14) => { y += 5.5; room(7.2 + need); put([t], M, y, 12.5, { b: true }); y += 7.2; };
  const rule = () => { doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, y, W - M, y); };
  // two columns of blocks side by side. Each block measures itself first, so a pair never splits over a page
  const pairs = (blocks) => { const w = (IW - 8) / 2; for (let i = 0; i < blocks.length; i += 2) { const two = blocks.slice(i, i + 2), hs = two.map((b) => b(M, 0, w, true)), h = Math.max(...hs); room(h); two.forEach((b, k) => b(M + k * (w + 8), y, w, false)); y += h + 4; } };

  // ── what the page says ──
  photo(got[0], M, y, IW, heroH, 3); y += heroH + 6;
  para([d.where, d.kind].filter(Boolean).join('  ·  '), 9.5, { c: SOFT }); y += 0.6;
  para(d.name, 23, { b: true, k: 1.12 }); y += 1.8;
  if (d.line) para(d.line, 11.5, { b: true, k: 1.35 });
  if (d.about) { y += 1.8; para(d.about, 9.5, { k: 1.48 }); }

  if (d.prices.length || d.priceNotes.length) {
    if (d.prices.length) {
      const w = (IW - 5) / 2, p = 4.5, iw = w - p * 2;
      const card = (s, x, at, dry, H2) => {
        let q = at + p; const out = (t, size, o = {}) => { const ls = wrap(t, iw, size, o); if (!dry) put(ls, x + p, q, size, o); q += ls.length * lh(size, o.k); };
        if (!dry) { doc.setFillColor(...WASH); doc.roundedRect(x, at, w, H2, 3, 3, 'F'); }
        out(s.dates, 9.5, { b: true }); out(s.tag, 8.5, { c: SOFT }); q += 1.4;
        out(s.big, 16, { b: true, c: s.off ? SOFT : ACC, k: 1.15 }); if (s.bigNote) out(s.bigNote, 8.5, { c: SOFT }); if (s.sub) out(s.sub, 8.5);
        for (const [k, v] of s.rows) { q += 1.2; out(k, 8, { c: SOFT, k: 1.25 }); out(v, 9, { k: 1.3 }); }
        if (s.note) { q += 1.6; out(s.note, 8.5, { k: 1.35 }); }
        return q + p - at;
      };
      const h = Math.max(...d.prices.map((s) => card(s, 0, 0, true))); head(d.t.price, h);
      d.prices.forEach((s, i) => card(s, M + i * (w + 5), y, false, h)); y += h + 3;
    } else head(d.t.price, 12);
    for (const t of d.priceNotes) { para(t, 8.5, { k: 1.4 }); y += 1; }
  }

  if (d.has.length || d.hasnt.length) {
    head(d.t.has, 8);
    let x = M; const ph = 6.4;
    for (const t of d.has) { set(9); const w = doc.getTextWidth(t) + 6; if (x + w > W - M) { x = M; y += ph + 1.8; room(ph); } doc.setFillColor(...WASH); doc.roundedRect(x, y, w, ph, ph / 2, ph / 2, 'F'); set(9); doc.text(t, x + 3, y + 4.35); x += w + 1.8; }
    if (d.has.length) y += ph + 1.5;
    if (d.hasnt.length) para(`${d.t.hasnt}: ${d.hasnt.join(', ')}`, 8.5, { c: SOFT });
  }

  if (d.lists.length) {
    head(d.t.pros, 22); y += 0.8;
    pairs(d.lists.map(({ h, items }) => (x, at, w, dry) => {
      let q = at; if (!dry) put([h], x, q, 9.5, { b: true }); q += 5.6;
      for (const [good, t] of items) {
        const ls = wrap(t, w - 5, 9); if (!dry) {
          doc.setLineWidth(0.45); doc.setDrawColor(...(good ? ACC : SOFT)); const m = q + 2.1;
          if (good) { doc.line(x + 0.2, m, x + 1.2, m + 1); doc.line(x + 1.2, m + 1, x + 3, m - 1.2); } else doc.line(x + 0.3, m, x + 2.8, m);
          put(ls, x + 5, q, 9, { k: 1.38 });
        }
        q += ls.length * lh(9, 1.38) + 0.9;
      }
      return q - at;
    })); y -= 4;
  }

  // a heading and its table: label on the left, text on the right, a hairline between rows. It moves to the
  // next page whole rather than being cut in two (or, if very long, takes its first row with it)
  const table = (title, list, lw = 40) => {
    const rows = list.map(({ k, k2, v, v2, url }) => {
      const a = wrap(k, lw - 4, 9, { b: true }), a2 = k2 ? wrap(k2, lw - 4, 8) : [], b = wrap(v, IW - lw, 9), b2 = v2 ? wrap(v2, IW - lw, 8.5) : [];
      return { a, a2, b, b2, url, h: Math.max(a.length * lh(9) + a2.length * lh(8), b.length * lh(9) + b2.length * lh(8.5)) + 3.4 };
    }), all = rows.reduce((s, r) => s + r.h, 0);
    head(title, all < 110 ? all : rows[0].h);
    rows.forEach(({ a, a2, b, b2, url, h }, i) => {
      room(h); if (i && y > M) rule();
      const q = y + 1.7; put(a, M, q, 9, { b: true }); if (a2.length) put(a2, M, q + a.length * lh(9), 8, { c: SOFT });
      const bh = put(b, M + lw, q, 9, { c: url ? ACC : INK }); if (url) doc.link(M + lw, q, IW - lw, bh, { url }); if (b2.length) put(b2, M + lw, q + bh, 8.5, { c: SOFT });
      y += h;
    });
  };
  if (d.rooms.length) { table(d.t.rooms, d.rooms); }
  if (d.way.length) { table(d.t.way, d.way); if (d.wayNote) { y += 1; para(d.wayNote, 8, { c: SOFT }); } }
  if (d.answers.length) { table(d.t.answers, d.answers); }
  if (d.facts.length) { table(d.t.facts, d.facts); }
  if (d.links.length) { table(d.t.links, d.links, 62); }

  const based = d.prices.filter((s) => s.basis || s.src.length);
  if (based.length) head(d.t.basis, 12);
  for (const s of based) {
    if (s.basis) para(`${s.dates}: ${s.basis}`, 8, { c: SOFT, k: 1.4 });
    if (s.src.length) { room(5); let x = M; s.src.forEach((u, i) => { const l = `${d.t.source} ${i + 1}`; set(8, { c: ACC }); const lw = doc.getTextWidth(l); if (x + lw > W - M) return; doc.textWithLink(l, x, y + 3, { url: u }); x += lw + 4; }); y += 4.6; }
    y += 1;
  }

  // ── all the photos, on one page ──
  doc.addPage(); put([d.t.photos], M, M, 12.5, { b: true }); put([d.name], W - M, M + 0.6, 9.5, { c: SOFT, align: 'right' });
  if (d.credit) put(wrap(d.credit, IW, 7).slice(0, 1), M, M + 7, 7, { c: SOFT });
  let col = 0, line = 0;
  d.photos.forEach((_, i) => {
    const span = wide(i) ? 2 : 1, x = M + col * (cw + gap), at = top + line * (ch + gap), w = cw * span + gap * (span - 1);
    photo(got[i + 1], x, at, w, ch);
    col += span; if (col >= 3) { col = 0; line++; }
  });

  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) { doc.setPage(i); put([d.foot], M, H - 10.5, 7.5, { c: SOFT }); put([`${i} / ${total}`], W - M, H - 10.5, 7.5, { c: SOFT, align: 'right' }); }
  return { blob: doc.output('blob'), missing: got.slice(1).filter((x) => !x).length, pages: total };
}
