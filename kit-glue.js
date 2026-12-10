/* Imagecraft on snicker-kit, the shared snicker02 desktop controls (loaded from the site root). Each left-rail
   section and the Palette / Materials panes become kit sections: floating palettes on desktop, tabs on phones.
   The stage keeps its Blocks / 3D / Source tabs. MIT License, Copyright (c) 2026 Brad Stefanov (snicker02) */
const $ = (id) => document.getElementById(id);
// shared by the kit glue files: fit a rendered canvas to the size picked in the kit's Export panel and save it
function skFit(src, w, h, smooth) {
  if (src.width === w && src.height === h) return src;
  let cur = src, cw = src.width, ch = src.height;
  if (smooth !== false) {
    while (cw / 2 >= w && ch / 2 >= h) {
      const t = document.createElement('canvas'); t.width = Math.round(cw / 2); t.height = Math.round(ch / 2);
      const g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, t.width, t.height);
      cur = t; cw = t.width; ch = t.height;
    }
  }
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const g = out.getContext('2d'); g.imageSmoothingEnabled = smooth !== false; g.imageSmoothingQuality = 'high';
  g.drawImage(cur, 0, 0, w, h);
  return out;
}
function skSave(canvas, o, base) {
  return new Promise((res, rej) => canvas.toBlob((b) => {
    if (!b) { rej(new Error('encode failed')); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = base + '.' + o.ext;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); res();
  }, o.mime, o.quality));
}

function start() {
  if (!window.SnickerKit) return;   // no kit: the original layout stays
  const I = window.imagecraftKit;
  // build name and stats move into palettes; the PNG button is the kit's Export
  const nameRow = document.createElement('div'); nameRow.className = 'row';
  const nl = document.createElement('label'); nl.htmlFor = 'name'; nl.textContent = 'Build name';
  const nm = $('name'); nm.classList.add('grow'); nameRow.append(nl, nm);
  const secs = [...document.querySelectorAll('#left > section')];
  const build = secs.find((s) => s.querySelector('h2').textContent.startsWith('Build'));
  build.querySelector('h2').after(nameRow);
  $('pane-mat').querySelector('.pane-head').prepend(document.querySelector('#bar .stats'));
  $('blocklist').dataset.sk = 'keep';   // the block list keeps its own rows (swatch, name, count, on/off)
  // long labels get a full-width field
  secs.concat([$('pane-pal')]).forEach((s) => s.querySelectorAll('label').forEach((l) => {
    if (l.textContent.trim().length > 12) (l.classList.contains('check') ? l : l.closest('.row') || l).dataset.wide = '';
  }));
  const park = document.createElement('div'); park.hidden = true; document.body.append(park); park.append($('btn-png'));
  const title = (s) => s.querySelector('h2').firstChild.textContent.trim();
  const ICONS = { Image: 'open', Grid: 'detail', Adjust: 'color', Matching: 'layers', Build: 'shape', Presets: 'preset' };
  const sections = secs.map((s) => ({ id: 'ic-' + title(s).toLowerCase(), title: title(s), icon: ICONS[title(s)] || 'dot', el: s }));
  $('pane-pal').classList.add('on'); $('pane-mat').classList.add('on');
  sections.push({ id: 'ic-palette', title: 'Palette', icon: 'color', el: $('pane-pal') }, { id: 'ic-materials', title: 'Materials', icon: 'save', el: $('pane-mat') });
  const kit = window.SnickerKit.create({
    app: 'Imagecraft', version: '2.0.0',
    viewer: $('stage'),
    sections,
    presets: false,
    actions: { open: () => $('file').click() },
    export: {
      formats: ['png', 'jpg', 'webp'], maxSize: 16384,
      source: () => I.size(),
      run: async (o) => {
        try { const r = I.exportCanvas(o.w, o.h); await skSave(skFit(r.canvas, o.w, o.h, r.smooth), o, I.exportName()); kit.toast('Saved ' + o.w + ' × ' + o.h); }
        catch (e) { kit.toast('Export failed: ' + e.message); }
      }
    },
    keys: [['Drag', 'Pan (Blocks) / orbit (3D)'], ['Scroll', 'Zoom'], ['Click a palette block', 'Pick it up to paint'], ['Right-click', 'Erase painted block'], ['Shift / right-drag', 'Pan in 3D']],
    about: 'Turns an image into a Minecraft build: pixelize, match each cell to a block, then export a .mcpack, .mcstructure, OBJ, tiles or a materials list. Export saves the block grid (or the 3D view when that tab is open) as an image. Created with help from Claude AI.'
  });
  window.__kit = kit;
  ['btn-list', 'btn-obj', 'btn-structure', 'btn-tiles', 'btn-mcpack'].forEach((id) => kit.addTop($(id)));
  $('bar').style.display = 'none'; $('app').style.display = 'none';
  new ResizeObserver(() => I.redraw()).observe($('stage'));
  I.redraw();
}
(function wait(n) { if (window.imagecraftKit || n > 400) start(); else setTimeout(() => wait(n + 1), 25); })(0);
