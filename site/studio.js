import { title, t } from './i18n.js';

export function setupStudio(el, items) {
  const dialog = el('studio');
  const samples = items.filter(item => item.edition === 'shadow' && item.parts);
  const source = el('source'), consent = el('consent'), submit = el('design');
  let request, preview, available = false;

  // A project-site deployment must never probe the host's root API.
  if (location.hostname === '127.0.0.1' && ['/', '/index.html'].includes(location.pathname)) {
    fetch('api/status', {credentials:'omit', cache:'no-store'})
      .then(r => r.ok ? r.json() : null)
      .then(status => { available = status?.studio === true; })
      .catch(() => {});
  }
  function output(data, name) {
    for (const kind of ['views','parts']) {
      const img = el(kind);
      const figure = img.closest('figure');
      figure.hidden = !data[kind];
      if (figure.hidden) continue;
      const link = figure.querySelector('a');
      img.alt = t('shadow') + ' · ' + t(kind);
      img.src = link.href = data[kind];
      link.download = name ? name + '-' + kind + '.png' : data[kind].split('/').pop();
    }
    el('results').hidden = false;
  }
  function clearResults() {
    el('results').hidden = true;
    el('results').querySelectorAll('img,a').forEach(node => {
      node.removeAttribute('src');
      node.removeAttribute('href');
    });
    el('feedback').textContent = '';
  }
  el('examples').onchange = () => {
    const item = samples[el('examples').selectedIndex];
    if (item) output(item);
  };
  el('tryHome').onclick = () => {
    el('example').hidden = available;
    el('generate').hidden = !available;
    if (!available) {
      el('examples').hidden = !samples.length;
      if (!samples.length) el('feedback').textContent = t('noDemo');
      el('examples').replaceChildren(...samples.map(item =>
        new Option([title(item.name), title(item.style)].join(' · '), item.id)
      ));
      el('examples').onchange();
    }
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  function clearReference() {
    consent.checked = false;
    submit.disabled = true;
    el('reference').hidden = true;
    el('reference').removeAttribute('src');
    if (preview) URL.revokeObjectURL(preview);
    preview = undefined;
  }
  consent.onchange = () => { submit.disabled = !(consent.checked && preview); };
  source.onchange = () => {
    clearReference();
    clearResults();
    const file = source.files[0];
    if (!file) return;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || !file.size || file.size > 6*1024*1024) {
      source.value = '';
      el('feedback').textContent = t('upload');
      return;
    }
    preview = URL.createObjectURL(file);
    el('reference').src = preview;
    el('reference').hidden = false;
  };
  el('reference').onerror = () => {
    clearReference();
    source.value = '';
    el('feedback').textContent = t('upload');
  };
  submit.onclick = async () => {
    if (!available || !consent.checked || !preview || request) return;
    const task = new AbortController();
    request = task;
    source.disabled = consent.disabled = submit.disabled = true;
    clearResults();
    el('feedback').textContent = t('waiting');
    try {
      const response = await fetch('api/studio', {
        method:'POST', body:source.files[0], signal:task.signal,
        credentials:'omit', referrerPolicy:'same-origin', redirect:'error'
      });
      const data = await response.json();
      if (request !== task) return;
      const isPng = s => typeof s === 'string' && s.startsWith('data:image/png;base64,');
      const partial = data.error === 'parts_failed' && data.parts === null;
      if (!response.ok || !isPng(data.views) || !(partial || isPng(data.parts))) {
        el('feedback').textContent = t(['busy','metadata'].includes(data.error) ? data.error : 'error');
        return;
      }
      el('feedback').textContent = partial ? t('partial') : '';
      output(data, 'qiguang');
    } catch {
      if (request === task) el('feedback').textContent = t('error');
    } finally {
      if (request === task) {
        request = undefined;
        source.disabled = consent.disabled = consent.checked = false;
      }
    }
  };
  dialog.onclose = () => {
    request?.abort();
    request = undefined;
    source.disabled = consent.disabled = false;
    source.value = '';
    clearReference();
    clearResults();
  };
}
