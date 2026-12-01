// Turns Claude Design .dc.html boards (or any HTML) into editor pages.
// Input: [{name, text}] files. Output: [{name, html, css}] in canvas order.
(function () {
  function parse(text) {
    return new DOMParser().parseFromString(text, 'text/html');
  }

  function baseName(n) {
    return n.split('/').pop().replace(/\.dc\.html$|\.html?$/i, '');
  }

  // Root markup and CSS of one board, before dc-import expansion.
  function extract(doc) {
    let css = '';
    doc.querySelectorAll('style').forEach(s => { css += s.textContent + '\n'; s.remove(); });
    doc.querySelectorAll('script, helmet, link, meta, title, iframe, frame, object, embed, base, noscript').forEach(el => el.remove());
    const host = doc.querySelector('x-dc') || doc.body;
    clean(host);
    css = css.replace(/<\/style/gi, '');
    return { root: host, css };
  }

  // Wireframes are layout only: no handlers, no script URLs, no form posts.
  const URL_ATTRS = ['href', 'src', 'action', 'formaction', 'srcdoc', 'xlink:href', 'poster', 'data'];
  function clean(root) {
    root.querySelectorAll('*').forEach(el => {
      Array.from(el.attributes).forEach(a => {
        const n = a.name.toLowerCase();
        const v = a.value.replace(/[\s\u0000-\u001f]/g, '').toLowerCase();
        if (n.startsWith('on') || n === 'srcdoc' || n === 'action' || n === 'formaction') el.removeAttribute(a.name);
        else if (URL_ATTRS.includes(n) && (v.startsWith('javascript:') || v.startsWith('vbscript:') || v.startsWith('data:text/html'))) el.removeAttribute(a.name);
      });
    });
  }

  function expandImports(root, boards, seen) {
    root.querySelectorAll('dc-import').forEach(imp => {
      const key = imp.getAttribute('name');
      const src = boards[key];
      if (!src || seen.has(key)) {
        const ph = root.ownerDocument.createElement('div');
        ph.className = 'b';
        ph.style.cssText = 'padding:16px;font-size:13px';
        ph.textContent = 'Missing component: ' + key + ' (drop ' + key + '.dc.html with this file)';
        imp.replaceWith(ph);
        return;
      }
      const copy = parse(src.text);
      const part = extract(copy);
      expandImports(part.root, boards, new Set([...seen, key]));
      src.usedAsComponent = true;
      const frag = root.ownerDocument.createDocumentFragment();
      Array.from(part.root.childNodes).forEach(n => frag.appendChild(root.ownerDocument.importNode(n, true)));
      imp.replaceWith(frag);
    });
  }

  function ingestFiles(files) {
    const boards = {};
    let index = null;
    files.forEach(f => {
      if (/canvas\.json$/i.test(f.name)) {
        try { index = JSON.parse(f.text); } catch (e) { throw new Error('canvas.json is not valid JSON: ' + e.message); }
      } else if (/\.html?$/i.test(f.name)) {
        boards[baseName(f.name)] = { file: f.name, text: f.text };
      }
    });
    if (!Object.keys(boards).length) throw new Error('No .html files found in what you dropped.');

    const built = {};
    Object.keys(boards).forEach(key => {
      const doc = parse(boards[key].text);
      const title = (doc.querySelector('title') || {}).textContent || key;
      const part = extract(doc);
      expandImports(part.root, boards, new Set([key]));
      built[key] = { title: title.trim(), html: part.root.innerHTML.trim(), css: part.css };
    });

    let order = Object.keys(boards);
    if (index && Array.isArray(index.order)) {
      const fromIndex = index.order.map(baseName).filter(k => built[k]);
      order = fromIndex.concat(order.filter(k => !fromIndex.includes(k)));
    }
    return order
      .filter(k => !boards[k].usedAsComponent)
      .map(k => {
        const meta = index && index.boards && index.boards[boards[k].file.split('/').pop()];
        return { id: k, name: (meta && meta.title) || built[k].title, html: built[k].html, css: built[k].css };
      });
  }

  window.WFIngest = { ingestFiles, URL_ATTRS };
})();
