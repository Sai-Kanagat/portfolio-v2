(function () {
  const STORE_KEY = 'wfstudio-v1';
  const GRID = 8;
  const hadSaved = !!localStorage.getItem(STORE_KEY);
  const $ = id => document.getElementById(id);
  const status = msg => { $('status').textContent = msg; clearTimeout(status.t); status.t = setTimeout(() => { $('status').textContent = ''; }, 4000); };

  const X = 'class="x"';
  const blocks = [
    ['section', 'Section', '<section class="s"><div class="tag">NEW SECTION · purpose</div><h2 class="h2">Section heading</h2><div class="ls" style="margin-top:24px"><div class="l" style="width:80%"></div><div class="l" style="width:60%"></div></div></section>'],
    ['hero', 'Hero', '<section class="s" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px;align-items:center;min-height:560px"><div class="tag">HERO</div><div style="display:flex;flex-direction:column;gap:24px"><h1 class="h1">Headline</h1><div class="ls"><div class="l" style="width:90%"></div><div class="l" style="width:70%"></div></div><div style="display:flex;gap:16px"><a class="btn pri" href="#">Primary</a><a class="btn" href="#">Secondary</a></div></div><div ' + X + ' style="height:420px"></div></section>'],
    ['header', 'Header', '<header style="height:88px;padding:0 64px;display:flex;align-items:center;gap:40px;border-bottom:1.5px solid #2B2B2B"><b style="font-size:20px">Logo</b><nav style="display:flex;gap:28px;flex-grow:1;font-size:15px"><a href="#">Link</a><a href="#">Link</a><a href="#">Link</a></nav><a class="btn pri" href="#" style="height:44px">CTA</a></header>'],
    ['footer', 'Footer', '<footer style="padding:56px 64px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:32px;border-top:1.5px solid #2B2B2B;font-size:14px"><div class="ls"><b>Column</b><span>Link</span><span>Link</span></div><div class="ls"><b>Column</b><span>Link</span><span>Link</span></div><div class="ls"><b>Column</b><span>Link</span><span>Link</span></div><div class="ls"><b>Column</b><span>Link</span><span>Link</span></div></footer>'],
    ['image', 'Image box', '<div ' + X + ' style="height:240px"></div>'],
    ['lines', 'Text lines', '<div class="ls"><div class="l" style="width:92%"></div><div class="l" style="width:84%"></div><div class="l" style="width:60%"></div></div>'],
    ['heading', 'Heading', '<h2 class="h2">Heading</h2>'],
    ['text', 'Label', '<span class="k">Small label text</span>'],
    ['button', 'Button', '<a class="btn" href="#">Button</a>'],
    ['primary', 'Primary button', '<a class="btn pri" href="#">Primary</a>'],
    ['card', 'Card', '<div class="b" style="padding:24px;display:flex;flex-direction:column;gap:16px"><div ' + X + ' style="height:160px"></div><h3 class="h3">Card title</h3><div class="ls"><div class="l" style="width:90%"></div><div class="l" style="width:60%"></div></div></div>'],
    ['grid2', '2 columns', '<div class="g2"><div class="b" style="min-height:160px"></div><div class="b" style="min-height:160px"></div></div>'],
    ['grid3', '3 columns', '<div class="g3"><div class="b" style="min-height:160px"></div><div class="b" style="min-height:160px"></div><div class="b" style="min-height:160px"></div></div>'],
    ['grid4', '4 columns', '<div class="g4"><div class="b" style="min-height:140px"></div><div class="b" style="min-height:140px"></div><div class="b" style="min-height:140px"></div><div class="b" style="min-height:140px"></div></div>'],
    ['field', 'Form field', '<label style="display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:500">Field label<input style="height:44px;border:1.5px solid #2B2B2B;border-radius:6px;background:transparent"></label>'],
    ['row', 'Table row', '<div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:24px;padding:16px 0;border-top:1.5px solid #2B2B2B"><span>Row label</span><div class="l" style="margin-top:10px"></div><div class="l" style="margin-top:10px"></div></div>'],
    ['tag', 'Annotation', '<div class="tag" style="position:static">NOTE · what this does</div>'],
    ['motion', 'Motion pill', '<span class="tag mo" style="position:static;margin:0">Motion: describe it</span>'],
  ].map(([id, label, content]) => ({ id, label, content, category: 'Wireframe' }));

  const editor = grapesjs.init({
    container: '#gjs',
    height: '100%',
    fromElement: false,
    pageManager: { pages: [] },
    storageManager: { type: 'local', autosave: true, autoload: true, stepsBeforeSave: 1, options: { local: { key: STORE_KEY } } },
    deviceManager: { devices: [
      { id: 'Desktop', name: 'Desktop', width: '' },
      { id: 'Tablet', name: 'Tablet', width: '768px', widthMedia: '992px' },
      { id: 'Mobile', name: 'Mobile', width: '390px', widthMedia: '480px' },
    ] },
    canvas: { styles: ['wf-base.css'] },
    blockManager: { blocks },
    selectorManager: { componentFirst: true },
    parser: { optionsHtml: { allowScripts: false, allowUnsafeAttr: false, allowUnsafeAttrValue: false } },
  });

  // Strip handlers, script URLs and embed types from every page (used after project import).
  const BAD_TYPES = ['script', 'iframe', 'object', 'embed', 'frame', 'base'];
  function sanitizeProject() {
    editor.Pages.getAll().forEach(pg => {
      const walk = cmp => {
        cmp.components().toArray().forEach(walk);
        if (BAD_TYPES.includes(cmp.get('type')) || BAD_TYPES.includes(cmp.get('tagName'))) { cmp.remove(); return; }
        const attrs = cmp.getAttributes();
        Object.keys(attrs).forEach(k => {
          const n = k.toLowerCase();
          const v = String(attrs[k]).replace(/[\s\u0000-\u001f]/g, '').toLowerCase();
          if (n.startsWith('on') || n === 'srcdoc' || n === 'action' || n === 'formaction' ||
            (WFIngest.URL_ATTRS.includes(n) && /^(javascript:|vbscript:|data:text\/html)/.test(v))) cmp.removeAttributes(k);
        });
      };
      walk(pg.getMainComponent());
    });
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // ---------- pages ----------
  function refreshPages() {
    const sel = $('page-select');
    const cur = editor.Pages.getSelected();
    sel.innerHTML = '';
    editor.Pages.getAll().forEach(p => {
      const o = document.createElement('option');
      o.value = p.getId();
      o.textContent = p.getName() || p.getId();
      if (cur && cur.getId() === p.getId()) o.selected = true;
      sel.appendChild(o);
    });
  }
  editor.on('page', refreshPages);
  $('page-select').addEventListener('change', e => editor.Pages.select(e.target.value));
  $('page-add').addEventListener('click', () => {
    const name = prompt('Page name', 'New page');
    if (!name) return;
    const p = editor.Pages.add({ name, component: '<div class="wf-page"><section class="s"><div class="tag">NEW PAGE</div><h2 class="h2">' + name.replace(/</g, '&lt;') + '</h2></section></div>' });
    editor.Pages.select(p);
  });
  $('page-rename').addEventListener('click', () => {
    const p = editor.Pages.getSelected();
    const name = p && prompt('Rename page', p.getName());
    if (name) { p.set('name', name); refreshPages(); editor.store(); }
  });
  $('page-delete').addEventListener('click', () => {
    const p = editor.Pages.getSelected();
    if (!p || editor.Pages.getAll().length < 2) { status('Keep at least one page'); return; }
    if (!confirm('Delete page "' + p.getName() + '"? This cannot be undone.')) return;
    const next = editor.Pages.getAll().find(x => x !== p);
    editor.Pages.select(next);
    editor.Pages.remove(p);
    refreshPages();
  });

  function loadPages(pages, replace) {
    if (!pages.length) throw new Error('Nothing to load');
    if (replace) {
      const old = editor.Pages.getAll().slice();
      const first = editor.Pages.add({ id: 'p-' + Date.now() + '-0', name: pages[0].name, component: pages[0].html, styles: pages[0].css });
      editor.Pages.select(first);
      old.forEach(p => editor.Pages.remove(p));
      pages.slice(1).forEach((p, i) => editor.Pages.add({ id: 'p-' + Date.now() + '-' + (i + 1), name: p.name, component: p.html, styles: p.css }));
    } else {
      let firstNew;
      pages.forEach((p, i) => {
        const pg = editor.Pages.add({ id: 'p-' + Date.now() + '-' + i, name: p.name, component: p.html, styles: p.css });
        firstNew = firstNew || pg;
      });
      editor.Pages.select(firstNew);
    }
    refreshPages();
    editor.store();
  }

  async function loadSeed() {
    const idx = await fetch('seed/canvas.json').then(r => { if (!r.ok) throw new Error('seed/canvas.json ' + r.status); return r.text(); });
    const order = JSON.parse(idx).order;
    const files = await Promise.all(order.map(f => fetch('seed/' + f).then(r => {
      if (!r.ok) throw new Error('seed/' + f + ' ' + r.status);
      return r.text();
    }).then(text => ({ name: f, text }))));
    files.push({ name: 'canvas.json', text: idx });
    loadPages(WFIngest.ingestFiles(files), true);
    status('Midas wireframe loaded');
  }

  // ---------- ingest ----------
  function readFiles(list) {
    return Promise.all(Array.from(list).map(f => f.text().then(text => ({ name: f.name, text }))));
  }
  async function ingest(list) {
    try {
      const files = await readFiles(list);
      const project = files.length === 1 && /\.json$/i.test(files[0].name) && !/canvas\.json$/i.test(files[0].name);
      if (project) { importProject(files[0].text); return; }
      const pages = WFIngest.ingestFiles(files);
      loadPages(pages, false);
      status('Ingested ' + pages.length + ' page' + (pages.length === 1 ? '' : 's'));
    } catch (e) {
      console.error(e);
      alert('Ingest failed: ' + e.message);
    }
  }
  $('ingest').addEventListener('click', () => $('file-in').click());
  $('file-in').addEventListener('change', e => { ingest(e.target.files); e.target.value = ''; });

  let dragDepth = 0;
  window.addEventListener('dragenter', e => { if (e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')) { dragDepth++; $('drop').hidden = false; } });
  window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) $('drop').hidden = true; });
  window.addEventListener('dragover', e => { if (e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')) e.preventDefault(); });
  window.addEventListener('drop', e => {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault(); dragDepth = 0; $('drop').hidden = true;
    ingest(e.dataTransfer.files);
  });

  $('paste').addEventListener('click', () => {
    const wrap = document.createElement('div');
    wrap.className = 'wf-modal';
    wrap.innerHTML = '<label style="display:block;font-size:13px;margin-bottom:8px">Paste a .dc.html board or any HTML</label><textarea aria-label="HTML to ingest"></textarea><label style="display:block;margin-top:12px;font-size:13px">Page name <input type="text" value="Pasted page" style="height:32px;border:1.5px solid #2B2B2B;border-radius:6px;padding:0 8px"></label><button type="button">Add as page</button>';
    wrap.querySelector('button').addEventListener('click', () => {
      const html = wrap.querySelector('textarea').value;
      const name = wrap.querySelector('input').value || 'Pasted page';
      try {
        const pages = WFIngest.ingestFiles([{ name: name.replace(/[^\w-]+/g, '-') + '.html', text: html }]);
        pages[0].name = name;
        loadPages(pages, false);
        editor.Modal.close();
        status('Page added');
      } catch (e) { alert('Ingest failed: ' + e.message); }
    });
    editor.Modal.open({ title: 'Paste HTML', content: wrap });
  });

  // ---------- import / export ----------
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function slug(s) { return (s || 'page').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  $('export-json').addEventListener('click', () => {
    download('wireframe-project.json', JSON.stringify(editor.getProjectData(), null, 2), 'application/json');
  });
  $('export-html').addEventListener('click', async () => {
    const base = await fetch('wf-base.css').then(r => r.text());
    const p = editor.Pages.getSelected();
    const doc = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>' + esc(p.getName() || 'Wireframe') + '</title>\n<style>\n' + (base + '\n' + editor.getCss()).replace(/<\/style/gi, '<\\/style') + '\n</style>\n</head>\n<body>\n' + editor.getHtml() + '\n</body>\n</html>\n';
    download(slug(p.getName()) + '.html', doc, 'text/html');
  });
  function importProject(text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { alert('Not a valid project file: ' + e.message); return; }
    if (!data.pages) { alert('Not a Wireframe Studio project file (no pages).'); return; }
    if (!confirm('Replace the current project with this file?')) return;
    editor.loadProjectData(data);
    sanitizeProject();
    refreshPages();
    editor.store();
    status('Project imported');
  }
  $('import-json').addEventListener('click', () => $('json-in').click());
  $('json-in').addEventListener('change', async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f) importProject(await f.text());
  });
  $('reset').addEventListener('click', () => {
    if (!confirm('Replace everything with the original Midas wireframe? Export first if you want to keep your edits.')) return;
    loadSeed().catch(err => { console.error(err); alert('Could not load seed: ' + err.message); });
  });

  // ---------- device, zoom, drag mode ----------
  document.querySelectorAll('[data-device]').forEach(b => b.addEventListener('click', () => {
    editor.setDevice(b.dataset.device);
    document.querySelectorAll('[data-device]').forEach(x => x.classList.toggle('on', x === b));
  }));
  function setZoom(z) {
    z = Math.max(25, Math.min(150, z));
    editor.Canvas.setZoom(z);
    $('zoom-val').textContent = z + '%';
  }
  $('zoom-in').addEventListener('click', () => setZoom(editor.Canvas.getZoom() + 10));
  $('zoom-out').addEventListener('click', () => setZoom(editor.Canvas.getZoom() - 10));

  let free = false;
  $('mode').addEventListener('click', () => {
    free = !free;
    editor.setDragMode(free ? 'absolute' : '');
    $('mode').textContent = free ? 'Mode: Free' : 'Mode: Flow';
    $('mode').setAttribute('aria-pressed', String(free));
    status(free ? 'Free drag: snaps to edges + 8px grid' : 'Flow: drag to reorder, page reflows');
  });

  // Free mode: built-in guides snap to sibling edges, then round to the 8px grid.
  editor.on('component:drag:end', ev => {
    const cmp = (ev && ev.target) || ev;
    if (!free || !cmp || !cmp.getStyle) return;
    const st = cmp.getStyle();
    const out = {};
    ['top', 'left'].forEach(k => {
      const v = parseFloat(st[k]);
      if (!isNaN(v)) out[k] = Math.round(v / GRID) * GRID + 'px';
    });
    if (Object.keys(out).length) cmp.addStyle(out);
  });

  editor.on('load', () => {
    editor.Blocks.render();
    refreshPages();
    setZoom(100);
    if (!hadSaved || !editor.Pages.getAll().length) {
      loadSeed().catch(err => { console.error(err); alert('Could not load seed: ' + err.message); });
    }
  });
  editor.on('storage:end:store', () => status('Saved'));
  editor.on('storage:error', err => { console.error(err); status('Save failed'); });

  window.wfEditor = editor;
})();
