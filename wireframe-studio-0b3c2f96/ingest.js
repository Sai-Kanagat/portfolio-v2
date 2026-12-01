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
    doc.querySelectorAll(BAD_SEL).forEach(el => el.remove());
    const host = doc.querySelector('x-dc') || doc.body;
    clean(host);
    css = css.replace(/<\/style/gi, '');
    return { root: host, css };
  }

  // Wireframes are layout only: no handlers, no script URLs, no form posts.
  const BAD_TAGS = ['script', 'helmet', 'link', 'meta', 'title', 'iframe', 'frame', 'object', 'embed', 'base', 'noscript', 'template', 'animate', 'set', 'animatemotion', 'animatetransform', 'foreignobject'];
  const BAD_SEL = BAD_TAGS.join(', ');
  const SCHEME = /(java|vb)script:|data:text\/html/;
  function badAttr(name, value) {
    const n = name.toLowerCase();
    const v = String(value).replace(/[\s\u0000-\u001f]/g, '').toLowerCase();
    return n.startsWith('on') || n === 'srcdoc' || n === 'action' || n === 'formaction' || n === 'attributename' || SCHEME.test(v);
  }
  function clean(root) {
    root.querySelectorAll(BAD_SEL).forEach(el => el.remove());
    root.querySelectorAll('*').forEach(el => {
      Array.from(el.attributes).forEach(a => { if (badAttr(a.name, a.value)) el.removeAttribute(a.name); });
    });
  }

  // Markup string -> same markup with every bad tag and attribute removed. Never decodes entities to text.
  function cleanHTML(str) {
    const doc = new DOMParser().parseFromString('<body>' + str, 'text/html');
    clean(doc.body);
    return doc.body.innerHTML;
  }

  // Raw GrapesJS project JSON, cleaned before loadProjectData ever sees it.
  function sanitizeProjectData(data) {
    const walk = node => {
      if (typeof node === 'string') return cleanHTML(node);
      if (!node || typeof node !== 'object') return node;
      if (Array.isArray(node)) return node.map(walk).filter(Boolean);
      const tag = String(node.tagName || node.type || '').toLowerCase();
      if (BAD_TAGS.includes(tag)) return null;
      delete node.script; delete node['script-props']; delete node['script-export'];
      if (node.attributes && typeof node.attributes === 'object') {
        Object.keys(node.attributes).forEach(k => { if (badAttr(k, node.attributes[k])) delete node.attributes[k]; });
      }
      if (typeof node.content === 'string' && /[<&]/.test(node.content)) node.content = cleanHTML(node.content);
      if (node.components) node.components = walk(node.components);
      return node;
    };
    (data.pages || []).forEach(p => (p.frames || []).forEach(f => { f.component = walk(f.component); }));
    if (Array.isArray(data.symbols)) data.symbols = walk(data.symbols);
    if (Array.isArray(data.styles)) data.styles = data.styles.filter(s => !SCHEME.test(JSON.stringify(s).toLowerCase()));
    return data;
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

  window.WFIngest = { ingestFiles, sanitizeProjectData, badAttr, BAD_TAGS };
})();
