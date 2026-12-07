// Shared interface pieces: dialogs, forms, menus, tables, charts and states.
import { h, icon, toast, reducedMotion, debounce, letterFor } from './dom.js';

/* ================= dialogs ================= */

export function openDialog(content, { wide = false, dismissible = true, label, cls } = {}) {
  const dialog = h('dialog', { class: [wide ? 'wide' : '', cls || ''].join(' ').trim() || null, 'aria-label': label }, content);
  const close = () => {
    if (!dialog.open || dialog.classList.contains('closing')) return;
    if (reducedMotion()) { dialog.close(); return; }
    dialog.classList.add('closing');
    setTimeout(() => dialog.close(), 140);
  };
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); if (dismissible) close(); });
  dialog.addEventListener('mousedown', (e) => { if (dismissible && e.target === dialog) close(); });
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  return { dialog, close };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(f, raw) {
  const name = f.label.toLowerCase();
  if (raw === '') return f.required ? (f.type === 'select' ? 'Choose ' + name + '.' : 'Enter ' + name + '.') : '';
  if (f.type === 'email' && !EMAIL.test(raw)) return 'Enter a valid email address.';
  if (f.type === 'number' || f.numeric) {
    const n = Number(raw);
    if (Number.isNaN(n)) return 'Enter a number.';
    if (f.min !== undefined && n < f.min) return 'Enter a number from ' + f.min + ' to ' + f.max + '.';
    if (f.max !== undefined && n > f.max) return 'Enter a number from ' + f.min + ' to ' + f.max + '.';
  }
  if (f.minlength && raw.length < f.minlength) return 'Use at least ' + f.minlength + ' characters.';
  return '';
}

function pairUp(fields, rows) {
  const out = [];
  for (let i = 0; i < fields.length; i++) {
    if (fields[i].half && fields[i + 1] && fields[i + 1].half) {
      out.push(h('div', { class: 'field-row' }, rows[i], rows[i + 1]));
      i++;
    } else out.push(rows[i]);
  }
  return out;
}

/** fields: [{name,label,type,options,required,maxlength,min,max,minlength,hint,half,numeric}] */
export function openForm({ title, description, fields, values = {}, submitLabel = 'Save', onSubmit, after, wide }) {
  const error = h('div', { class: 'alert hidden', role: 'alert' });
  const controls = {};
  const errors = {};

  const rows = fields.map((f) => {
    const id = 'f-' + f.name;
    let control;
    if (f.type === 'select') {
      control = h('select', { id, name: f.name }, h('option', { value: '' }, f.required ? 'Choose…' : 'None'),
        (f.options || []).map((o) => h('option', { value: o.value }, o.label)));
      control.value = values[f.name] === null || values[f.name] === undefined ? '' : String(values[f.name]);
    } else if (f.type === 'textarea') {
      control = h('textarea', { id, name: f.name, maxlength: f.maxlength }, values[f.name] || '');
    } else {
      control = h('input', {
        id, name: f.name, type: f.type || 'text', maxlength: f.maxlength, min: f.min, max: f.max, step: f.step,
        autocomplete: 'off', value: values[f.name] === null || values[f.name] === undefined ? '' : String(values[f.name]),
      });
    }
    const err = h('div', { class: 'field-error', id: id + '-err' });
    control.setAttribute('aria-describedby', id + '-err' + (f.hint ? ' ' + id + '-hint' : ''));
    if (f.required) control.setAttribute('aria-required', 'true');
    controls[f.name] = control;
    errors[f.name] = err;
    const show = () => {
      const msg = validate(f, control.value.trim());
      err.textContent = msg;
      control.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return msg;
    };
    control.addEventListener('blur', show);
    control.addEventListener('input', () => { if (err.textContent) show(); });
    f.check = show;
    return h('div', { class: 'field' }, h('label', { for: id }, f.label + (f.required ? '' : ' (optional)')), control,
      f.hint ? h('span', { class: 'hint', id: id + '-hint' }, f.hint) : null, err);
  });

  const cancel = h('button', { type: 'button', class: 'btn secondary' }, 'Cancel');
  const submit = h('button', { type: 'submit', class: 'btn' }, submitLabel);
  const form = h('form', { class: 'dlg', novalidate: true },
    h('header', {}, h('h2', {}, title), description ? h('p', {}, description) : null),
    error, pairUp(fields, rows), after ? after(controls) : null,
    h('div', { class: 'dlg-actions' }, cancel, submit));
  const dlg = openDialog(form, { wide, label: title });
  cancel.addEventListener('click', dlg.close);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const failed = fields.filter((f) => f.check());
    if (failed.length) { controls[failed[0].name].focus(); return; }
    const out = {};
    for (const f of fields) {
      const raw = controls[f.name].value.trim();
      out[f.name] = raw === '' ? null : (f.type === 'number' || f.numeric) ? Number(raw) : raw;
    }
    setBusy(submit, true);
    error.classList.add('hidden');
    try {
      await onSubmit(out);
      dlg.close();
    } catch (e) {
      error.textContent = e.message;
      error.classList.remove('hidden');
      setBusy(submit, false);
    }
  });
  const first = form.querySelector('input, select, textarea');
  if (first) first.focus();
  return { ...dlg, controls };
}

export function setBusy(button, busy) {
  if (busy) {
    button.dataset.label = button.textContent;
    button.setAttribute('aria-busy', 'true');
    button.replaceChildren(h('span', { class: 'spinner' }), button.dataset.label);
  } else {
    button.removeAttribute('aria-busy');
    button.textContent = button.dataset.label || button.textContent;
  }
}

export function confirmDialog({ title, message, confirmLabel, danger, onConfirm }) {
  const error = h('div', { class: 'alert hidden', role: 'alert' });
  const cancel = h('button', { type: 'button', class: 'btn secondary' }, 'Cancel');
  const go = h('button', { type: 'button', class: 'btn' + (danger ? ' danger solid' : '') }, confirmLabel);
  const dlg = openDialog(h('div', { class: 'dlg', role: 'alertdialog' }, h('header', {}, h('h2', {}, title), h('p', {}, message)), error,
    h('div', { class: 'dlg-actions' }, cancel, go)), { label: title });
  cancel.addEventListener('click', dlg.close);
  go.addEventListener('click', async () => {
    setBusy(go, true);
    try { await onConfirm(); dlg.close(); } catch (e) {
      error.textContent = e.message; error.classList.remove('hidden'); setBusy(go, false);
    }
  });
  cancel.focus();
}

async function copyText(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done, 'success'); }
  catch (e) { toast('Copy is blocked here. Select the text and copy it by hand.', 'error'); }
}

export function showCredentials(who, creds) {
  const saved = h('input', { type: 'checkbox', id: 'saved-creds' });
  const done = h('button', { type: 'button', class: 'btn', disabled: true }, 'Done');
  const line = (label, value, what) => h('div', { class: 'cred' }, h('div', {}, h('small', {}, label), h('code', {}, value)),
    h('button', { type: 'button', class: 'btn secondary small', onclick: () => copyText(value, what + ' copied.') }, icon('copy', 14), 'Copy'));
  const dlg = openDialog(h('div', { class: 'dlg' },
    h('header', {}, h('h2', {}, 'Sign-in details for ' + who),
      h('p', {}, 'Save these now and give them to the person. The password is shown only once and cannot be looked up later. They will choose their own password the first time they sign in.')),
    line('Username', creds.username, 'Username'),
    line('Temporary password', creds.temporaryPassword, 'Password'),
    h('label', { class: 'check', for: 'saved-creds' }, saved, 'I have saved these details'),
    h('div', { class: 'dlg-actions' }, done)), { dismissible: false, label: 'Sign-in details' });
  saved.addEventListener('change', () => { done.disabled = !saved.checked; });
  done.addEventListener('click', dlg.close);
  saved.focus();
}

/** Tick which courses belong to something. `add` and `remove` are called only for the changes. */
export function manageCourses({ title, description, load, add, remove, courses, done }) {
  load().then((ids) => {
    const current = new Set(ids);
    const boxes = courses.map((c) => {
      const box = h('input', { type: 'checkbox', value: c.courseId, checked: current.has(c.courseId) });
      return { c, box, el: h('label', {}, box, h('span', {}, c.courseCode + ' · ' + c.courseName)) };
    });
    const error = h('div', { class: 'alert hidden', role: 'alert' });
    const cancel = h('button', { type: 'button', class: 'btn secondary' }, 'Cancel');
    const save = h('button', { type: 'button', class: 'btn' }, 'Save courses');
    const dlg = openDialog(h('div', { class: 'dlg' }, h('header', {}, h('h2', {}, title), description ? h('p', {}, description) : null), error,
      boxes.length ? h('div', { class: 'checks' }, boxes.map((b) => b.el)) : h('p', { class: 'muted' }, 'No courses exist yet. Add courses first.'),
      h('div', { class: 'dlg-actions' }, cancel, save)), { label: title });
    cancel.addEventListener('click', dlg.close);
    save.addEventListener('click', async () => {
      setBusy(save, true);
      try {
        for (const { c, box } of boxes) {
          if (box.checked && !current.has(c.courseId)) await add(c.courseId);
          if (!box.checked && current.has(c.courseId)) await remove(c.courseId);
        }
        dlg.close();
        toast('Courses saved.', 'success');
        if (done) done();
      } catch (e) {
        error.textContent = e.message; error.classList.remove('hidden'); setBusy(save, false);
      }
    });
  }).catch((e) => toast(e.message, 'error'));
}

/* ================= popover menu ================= */

let openMenu = null;

export function closeMenu() { if (openMenu) openMenu.close(); }

/** items: [{label, icon, danger, onClick} | {divider:true} | {head:'Name', sub:'role'}] */
export function attachMenu(trigger, getItems) {
  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    const same = openMenu && openMenu.trigger === trigger;
    closeMenu();
    if (!same) showMenu(trigger, getItems());
  });
}

function showMenu(trigger, items) {
  const el = h('div', { class: 'menu', role: 'menu' }, items.map((item) => {
    if (item.divider) return h('hr');
    if (item.head) return h('div', { class: 'menu-head' }, h('strong', {}, item.head), h('small', {}, item.sub));
    return h('button', { type: 'button', role: 'menuitem', class: item.danger ? 'danger' : null, onclick: () => { close(); item.onClick(); } },
      item.icon ? icon(item.icon, 16) : null, item.label);
  }));
  document.body.append(el);
  const rect = trigger.getBoundingClientRect();
  const left = Math.min(Math.max(8, rect.right - el.offsetWidth), window.innerWidth - el.offsetWidth - 8);
  let top = rect.bottom + 6;
  if (top + el.offsetHeight > window.innerHeight - 8) top = Math.max(8, rect.top - el.offsetHeight - 6);
  el.style.left = left + 'px';
  el.style.top = top + 'px';
  trigger.setAttribute('aria-expanded', 'true');

  const buttons = () => [...el.querySelectorAll('button')];
  const onKey = (e) => {
    if (e.key === 'Escape') { close(); trigger.focus(); }
    else if (e.key === 'Tab') close();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const list = buttons();
      const i = list.indexOf(document.activeElement);
      list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus();
    }
  };
  const onOutside = (e) => { if (!el.contains(e.target)) close(); };
  function close() {
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('click', onOutside, true);
    window.removeEventListener('resize', close);
    window.removeEventListener('scroll', close, true);
    trigger.setAttribute('aria-expanded', 'false');
    el.remove();
    if (openMenu && openMenu.el === el) openMenu = null;
  }
  document.addEventListener('keydown', onKey);
  document.addEventListener('click', onOutside, true);
  window.addEventListener('resize', close);
  window.addEventListener('scroll', close, true);
  openMenu = { el, close, trigger };
  const first = buttons()[0];
  if (first) first.focus();
}

/* ================= small pieces ================= */

export function stamp(letter, big = false) {
  return letter
    ? h('span', { class: 'stamp' + (big ? ' big' : ''), 'data-g': letter, role: 'img', 'aria-label': 'Grade ' + letter }, letter)
    : h('span', { class: 'muted' }, 'Not graded');
}

export function statusPill(status) {
  const cls = status === 'SUSPENDED' ? 'warn' : status === 'WITHDRAWN' ? 'bad' : status === 'GRADUATED' ? 'neutral' : '';
  return h('span', { class: 'pill ' + cls }, status ? status.charAt(0) + status.slice(1).toLowerCase() : '–');
}

export function avatar(name, large = false) {
  return h('span', { class: 'avatar' + (large ? ' lg' : ''), 'aria-hidden': 'true' },
    (name || '?').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join(''));
}

export function panel(title, body, { subtitle, action, flush } = {}) {
  return h('section', { class: 'panel' },
    title ? h('div', { class: 'panel-head' }, h('div', {}, h('h2', {}, title), subtitle ? h('p', {}, subtitle) : null), action || null) : null,
    flush ? body : h('div', { class: 'panel-body' }, body));
}

export function emptyState({ iconName = 'inbox', title, text, action }) {
  const btn = action ? (action.href
    ? h('a', { class: 'btn', href: action.href }, action.label)
    : h('button', { type: 'button', class: 'btn', onclick: action.onClick }, action.icon ? icon(action.icon, 16) : null, action.label)) : null;
  return h('div', { class: 'empty' }, h('div', { class: 'ring-icon' }, icon(iconName, 22)), h('h3', {}, title), text ? h('p', {}, text) : null, btn);
}

export function errorState(message, retry) {
  return h('div', { class: 'stack' }, h('div', { class: 'alert', role: 'alert' }, icon('alert', 18), h('span', {}, message)),
    retry ? h('div', {}, h('button', { type: 'button', class: 'btn secondary', onclick: retry }, icon('reset', 16), 'Try again')) : null);
}

export function skeletonPage() {
  const block = (w, ht) => h('div', { class: 'skeleton', style: 'width:' + w + ';height:' + ht });
  return h('div', { class: 'stack', 'aria-busy': 'true', 'aria-label': 'Loading' },
    h('div', {}, block('14rem', '2rem'), h('div', { style: 'height:.6rem' }), block('22rem', '1rem')),
    block('100%', '5.5rem'),
    h('div', { class: 'grid-2' }, block('100%', '16rem'), block('100%', '16rem')));
}

/* ================= charts ================= */

function afterPaint(fn) { requestAnimationFrame(() => requestAnimationFrame(fn)); }

export function barList(items, { format = (v) => v } = {}) {
  const max = Math.max(1, ...items.map((i) => i.max ?? i.value));
  const fills = [];
  const root = h('div', { class: 'bars' }, items.map((i) => {
    const fill = h('div', { class: 'bar-fill' });
    fills.push([fill, Math.min(100, (i.value / max) * 100)]);
    return h('div', { class: 'bar-row' }, i.href ? h('a', { class: 'label', href: i.href, title: i.label }, i.label) : h('span', { class: 'label', title: i.label }, i.label),
      h('div', { class: 'bar-track', role: 'img', 'aria-label': i.label + ': ' + format(i.value) }, fill), h('span', { class: 'value' }, format(i.value)));
  }));
  afterPaint(() => fills.forEach(([el, pct]) => { el.style.width = pct + '%'; }));
  return root;
}

export function gradeColumns(counts) {
  const letters = ['A', 'B', 'C', 'D', 'F'];
  const max = Math.max(1, ...letters.map((l) => counts[l] || 0));
  const fills = [];
  const root = h('div', { class: 'cols', role: 'img', 'aria-label': 'Grade distribution: ' + letters.map((l) => l + ' ' + (counts[l] || 0)).join(', ') },
    letters.map((l) => {
      const fill = h('div', { class: 'fill' });
      fills.push([fill, ((counts[l] || 0) / max) * 100]);
      return h('div', { class: 'col', 'data-g': l }, h('span', { class: 'n' }, counts[l] || 0), h('div', { class: 'well' }, fill), h('span', { class: 'g' }, l));
    }));
  afterPaint(() => fills.forEach(([el, pct]) => { el.style.height = pct + '%'; }));
  return root;
}

export function gradeCounts(grades) {
  const counts = {};
  for (const g of grades) if (g.letterGrade) counts[g.letterGrade] = (counts[g.letterGrade] || 0) + 1;
  return counts;
}

export function ring({ value, centre, caption }) {
  const R = 50, C = 2 * Math.PI * R;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 120 120');
  svg.setAttribute('aria-hidden', 'true');
  const mk = (cls) => { const c = document.createElementNS(ns, 'circle'); c.setAttribute('cx', 60); c.setAttribute('cy', 60); c.setAttribute('r', R); c.setAttribute('class', cls); return c; };
  const meter = mk('meter');
  meter.style.strokeDasharray = C;
  meter.style.strokeDashoffset = C;
  svg.append(mk('track'), meter);
  afterPaint(() => { meter.style.strokeDashoffset = C * (1 - Math.max(0, Math.min(1, value))); });
  return h('div', { class: 'ring', role: 'img', 'aria-label': caption + ': ' + centre }, svg, h('div', { class: 'centre' }, h('strong', {}, centre), h('span', {}, caption)));
}

export function progress(value) {
  const bar = h('span');
  afterPaint(() => { bar.style.width = Math.max(0, Math.min(1, value)) * 100 + '%'; });
  return h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(value * 100) }, bar);
}

export function counter(el, target) {
  if (reducedMotion() || !Number.isFinite(target) || target < 2) { el.textContent = String(target); return; }
  const start = performance.now(), dur = 700;
  const tick = (now) => {
    const t = Math.min(1, (now - start) / dur);
    el.textContent = String(Math.round(target * (1 - Math.pow(1 - t, 3))));
    if (t < 1) requestAnimationFrame(tick);
  };
  el.textContent = '0';
  requestAnimationFrame(tick);
}

/* ================= data table ================= */

const tableState = new Map();

/**
 * columns: [{key,label,render(row),sortValue(row),cls,primary}]
 * Remembers search, filters, sort and page by `id` so a reload after an edit keeps your place.
 */
export function dataTable(o) {
  const filters = o.filters || [];
  const st = { q: '', filters: {}, sort: o.defaultSort || null, dir: 'asc', page: 1, ...(o.id ? tableState.get(o.id) : null) };
  const pageSize = o.pageSize || 10;
  const save = () => { if (o.id) tableState.set(o.id, st); };

  function visible() {
    let rows = o.rows;
    const q = st.q.trim().toLowerCase();
    if (q && o.searchText) rows = rows.filter((r) => o.searchText(r).toLowerCase().includes(q));
    for (const f of filters) if (st.filters[f.key]) rows = rows.filter((r) => f.test(r, st.filters[f.key]));
    const col = o.columns.find((c) => c.key === st.sort);
    if (col) {
      const get = col.sortValue || ((r) => r[col.key]);
      rows = [...rows].sort((a, b) => {
        const x = get(a), y = get(b);
        const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true, sensitivity: 'base' });
        return st.dir === 'asc' ? c : -c;
      });
    }
    return rows;
  }

  const search = o.searchText ? h('div', { class: 'search-input' }, icon('search', 16),
    h('input', { type: 'search', placeholder: o.searchPlaceholder || 'Search', 'aria-label': o.searchPlaceholder || 'Search', value: st.q })) : null;
  const selects = filters.map((f) => {
    const sel = h('select', { 'aria-label': f.label }, h('option', { value: '' }, f.label), f.options.map((x) => h('option', { value: x.value }, x.label)));
    sel.value = st.filters[f.key] || '';
    sel.addEventListener('change', () => { st.filters[f.key] = sel.value; st.page = 1; save(); draw(); });
    return sel;
  });
  const count = h('span', { class: 'count', 'aria-live': 'polite' });
  const toolbar = (search || selects.length) ? h('div', { class: 'dt-toolbar' }, search, selects, count) : null;
  const holder = h('div');
  const root = h('div', {}, toolbar, holder);

  if (search) {
    const input = search.querySelector('input');
    input.addEventListener('input', debounce(() => { st.q = input.value; st.page = 1; save(); draw(); }, 150));
  }

  function headCell(c) {
    if (!c.sortValue && c.sort !== true) return h('th', { class: c.cls, scope: 'col' }, c.label);
    const active = st.sort === c.key;
    const th = h('th', { class: c.cls, scope: 'col', 'aria-sort': active ? (st.dir === 'asc' ? 'ascending' : 'descending') : 'none' },
      h('button', { type: 'button', onclick: () => {
        if (st.sort === c.key) st.dir = st.dir === 'asc' ? 'desc' : 'asc'; else { st.sort = c.key; st.dir = 'asc'; }
        save(); draw();
      } }, c.label, h('span', { class: 'arrow' }, icon('up', 12))));
    return th;
  }

  function draw() {
    const rows = visible();
    const pages = Math.max(1, Math.ceil(rows.length / pageSize));
    st.page = Math.min(st.page, pages);
    const slice = rows.slice((st.page - 1) * pageSize, st.page * pageSize);
    count.textContent = rows.length === o.rows.length ? o.rows.length + (o.rows.length === 1 ? ' record' : ' records') : rows.length + ' of ' + o.rows.length;

    if (!o.rows.length) { holder.replaceChildren(o.empty ? emptyState(o.empty) : h('p', { class: 'empty' }, 'Nothing here yet.')); return; }
    if (!rows.length) {
      holder.replaceChildren(emptyState({ iconName: 'search', title: 'No matches', text: 'Try a different search or clear the filters.',
        action: { label: 'Clear search and filters', onClick: () => { st.q = ''; st.filters = {}; st.page = 1; if (search) search.querySelector('input').value = ''; selects.forEach((s) => { s.value = ''; }); save(); draw(); } } }));
      return;
    }
    const table = h('table', { class: 'dt' },
      o.caption ? h('caption', { class: 'sr-only' }, o.caption) : null,
      h('thead', {}, h('tr', {}, o.columns.map(headCell), o.actions ? h('th', { class: 'end', scope: 'col' }, h('span', { class: 'sr-only' }, 'Actions')) : null)),
      h('tbody', {}, slice.map((row) => {
        const href = o.rowHref ? o.rowHref(row) : null;
        const tr = h('tr', { class: href ? 'clickable' : null }, o.columns.map((c) => {
          const v = c.render ? c.render(row) : row[c.key];
          const content = c.primary && href ? h('a', { href }, v) : v;
          return h('td', { class: (c.cls || '') + (c.primary ? ' primary' : '') }, content);
        }));
        if (href) tr.addEventListener('click', (e) => { if (!e.target.closest('a, button, input, select')) location.hash = href; });
        if (o.actions) {
          const trigger = h('button', { type: 'button', class: 'btn ghost icon small', 'aria-label': 'Actions for ' + (o.rowLabel ? o.rowLabel(row) : 'this row') }, icon('more', 18));
          attachMenu(trigger, () => o.actions(row));
          tr.append(h('td', { class: 'end' }, trigger));
        }
        return tr;
      })));
    const foot = pages > 1 ? h('div', { class: 'dt-foot' }, h('span', {}, 'Page ' + st.page + ' of ' + pages),
      h('div', { class: 'pager' },
        h('button', { type: 'button', class: 'btn secondary small', disabled: st.page === 1, onclick: () => { st.page--; save(); draw(); } }, icon('left', 14), 'Previous'),
        h('button', { type: 'button', class: 'btn secondary small', disabled: st.page === pages, onclick: () => { st.page++; save(); draw(); } }, 'Next', icon('right', 14)))) : null;
    holder.replaceChildren(...[h('div', { class: 'table-scroll' }, table), foot].filter(Boolean));
  }
  draw();
  return h('section', { class: 'panel' }, root);
}

/** A read-only table with no toolbar, for short lists. */
export function simpleTable(columns, rows, empty) {
  return dataTable({ columns, rows, empty, pageSize: 50 });
}
