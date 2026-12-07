// The frame around every signed-in page: sidebar, top bar, breadcrumbs, search and theme.
import { h, icon, initials, reducedMotion } from './dom.js';
import { session, load } from './api.js';
import { attachMenu, openDialog } from './ui.js';

export const NAV = {
  ADMIN: [
    { label: null, items: [['', 'Dashboard', 'home']] },
    { label: 'People', items: [['students', 'Students', 'users'], ['lecturers', 'Lecturers', 'user']] },
    { label: 'Academics', items: [['courses', 'Courses', 'book'], ['programmes', 'Programmes', 'layers'], ['departments', 'Departments', 'building'], ['enrolments', 'Enrolments', 'clipboard'], ['grades', 'Grades', 'award']] },
  ],
  LECTURER: [
    { label: null, items: [['', 'Dashboard', 'home']] },
    { label: 'Teaching', items: [['courses', 'My courses', 'book'], ['students', 'My students', 'users'], ['grades', 'Marks', 'award']] },
  ],
  STUDENT: [
    { label: null, items: [['', 'Dashboard', 'home']] },
    { label: 'Study', items: [['courses', 'My courses', 'book'], ['grades', 'My grades', 'award']] },
  ],
};

const ROLE_NAME = { ADMIN: 'Administrator', LECTURER: 'Lecturer', STUDENT: 'Student' };

const effectiveTheme = () => document.documentElement.getAttribute('data-theme')
  || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

export function renderShell(me, { onLogout }) {
  const root = h('div', { class: 'app' });
  let collapsed = false;
  try { collapsed = localStorage.getItem('sms.sidebar') === 'collapsed'; } catch (e) { /* ignore */ }
  root.dataset.collapsed = String(collapsed);

  const closeDrawer = () => { delete root.dataset.drawer; };

  /* sidebar */
  const links = new Map();
  const nav = h('nav', { class: 'nav', 'aria-label': 'Main' }, NAV[me.role].map((group) => h('div', { class: 'nav-group' },
    group.label ? h('div', { class: 'nav-label' }, group.label) : null,
    group.items.map(([path, label, ic]) => {
      const a = h('a', { href: '#/' + path, title: label, onclick: closeDrawer }, icon(ic, 18), h('span', {}, label));
      links.set(path, a);
      return a;
    }))));
  const collapseLabel = h('span', {}, collapsed ? 'Expand' : 'Collapse');
  const collapseBtn = h('button', { type: 'button', title: 'Collapse sidebar', 'aria-label': collapsed ? 'Expand sidebar' : 'Collapse sidebar', 'aria-expanded': String(!collapsed) }, icon('left', 18), collapseLabel);
  collapseBtn.addEventListener('click', () => {
    const next = root.dataset.collapsed !== 'true';
    root.dataset.collapsed = String(next);
    collapseBtn.setAttribute('aria-expanded', String(!next));
    collapseBtn.setAttribute('aria-label', next ? 'Expand sidebar' : 'Collapse sidebar');
    collapseLabel.textContent = next ? 'Expand' : 'Collapse';
    try { localStorage.setItem('sms.sidebar', next ? 'collapsed' : 'open'); } catch (e) { /* ignore */ }
  });
  const sidebar = h('aside', { class: 'sidebar', id: 'sidebar' },
    h('div', { class: 'brand' }, h('div', { class: 'brand-mark' }, icon('cap', 18)), h('div', { class: 'brand-name' }, 'Student records', h('small', {}, ROLE_NAME[me.role]))),
    nav, h('div', { class: 'sidebar-foot' }, collapseBtn));

  /* top bar */
  const crumbs = h('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' });
  const menuToggle = h('button', { type: 'button', class: 'btn ghost icon menu-toggle', 'aria-label': 'Open menu', 'aria-controls': 'sidebar', onclick: () => { root.dataset.drawer = 'open'; } }, icon('menu', 20));
  const searchBtn = h('button', { type: 'button', class: 'search-trigger', 'aria-label': 'Search', onclick: () => openPalette(me) }, icon('search', 16), h('span', {}, 'Search'), h('kbd', {}, '/'));

  const themeBtn = h('button', { type: 'button', class: 'btn ghost icon', 'aria-label': 'Switch theme' });
  const paintTheme = () => { themeBtn.replaceChildren(icon(effectiveTheme() === 'dark' ? 'sun' : 'moon', 18)); themeBtn.title = effectiveTheme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'; };
  themeBtn.addEventListener('click', () => {
    const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('sms.theme', next); } catch (e) { /* ignore */ }
    paintTheme();
  });
  paintTheme();

  const userBtn = h('button', { type: 'button', class: 'user-btn', 'aria-label': 'Account menu' },
    h('span', { class: 'avatar', 'aria-hidden': 'true' }, /^\d+$/.test(me.username) ? icon('user', 16) : initials(me.username)), h('span', { class: 'who' }, me.username, h('small', {}, ROLE_NAME[me.role])), icon('down', 14));
  attachMenu(userBtn, () => [
    { head: me.username, sub: ROLE_NAME[me.role] },
    { divider: true },
    { label: 'Account and password', icon: 'key', onClick: () => { location.hash = '#/account'; } },
    { label: 'Sign out', icon: 'logout', onClick: onLogout },
  ]);

  const topbar = h('header', { class: 'topbar' }, menuToggle, crumbs, h('div', { class: 'top-actions' }, searchBtn, themeBtn, userBtn));
  const page = h('main', { class: 'page', id: 'page', tabindex: '-1' });
  root.append(sidebar, h('div', { class: 'scrim', onclick: closeDrawer }), h('div', { class: 'content' }, topbar, page));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });

  return {
    root,
    page,
    setActive(section) {
      for (const [path, a] of links) {
        if (path === section) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      }
    },
    setCrumbs(list) {
      crumbs.replaceChildren();
      list.forEach((c, i) => {
        if (i) crumbs.append(icon('right', 14));
        const last = i === list.length - 1;
        crumbs.append(c.href && !last ? h('a', { href: c.href }, c.label) : h('span', { 'aria-current': last ? 'page' : null }, c.label));
      });
    },
  };
}

/* ================= search palette ================= */

let cache = null;

async function sources(me) {
  if (cache && cache.user === me.username && Date.now() - cache.at < 60000) return cache.data;
  const [courses, students, lecturers] = await Promise.all([
    me.role === 'ADMIN' ? load.courses() : load.myCourses(),
    me.role === 'STUDENT' ? [] : load.students(),
    me.role === 'ADMIN' ? load.lecturers() : [],
  ]);
  const pages = NAV[me.role].flatMap((g) => g.items).map(([path, label]) => ({ group: 'Pages', label, sub: '', href: '#/' + path }));
  pages.push({ group: 'Pages', label: 'Account and password', sub: '', href: '#/account' });
  const data = [
    ...pages,
    ...courses.map((c) => ({ group: 'Courses', label: c.courseCode + ' · ' + c.courseName, sub: c.department || '', href: '#/courses/' + c.courseId, find: c.courseCode + ' ' + c.courseName + ' ' + (c.department || '') })),
    ...students.map((s) => ({ group: 'Students', label: s.firstName + ' ' + s.lastName, sub: s.studentNumber, href: '#/students/' + s.studentId, find: s.firstName + ' ' + s.lastName + ' ' + s.studentNumber })),
    ...lecturers.map((l) => ({ group: 'Lecturers', label: l.firstName + ' ' + l.lastName, sub: l.department || '', href: '#/lecturers/' + l.lecturerId, find: l.firstName + ' ' + l.lastName + ' ' + l.email })),
  ];
  cache = { user: me.username, at: Date.now(), data };
  return data;
}

export function clearSearchCache() { cache = null; }

export function openPalette(me) {
  if (document.querySelector('dialog.palette')) return;
  const input = h('input', { type: 'search', placeholder: 'Search pages, courses and people', 'aria-label': 'Search', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'palette-list', autocomplete: 'off' });
  const list = h('div', { class: 'results', id: 'palette-list', role: 'listbox' });
  const dlg = openDialog(h('div', {}, h('div', { class: 'input-wrap' }, icon('search', 18), input), list), { cls: 'palette', label: 'Search' });
  let data = [];
  let hits = [];
  let sel = 0;

  const paint = () => {
    const q = input.value.trim().toLowerCase();
    const match = (d) => !q || (d.find || d.label).toLowerCase().includes(q);
    hits = [];
    list.replaceChildren();
    for (const group of ['Pages', 'Courses', 'Students', 'Lecturers']) {
      const found = data.filter((d) => d.group === group && match(d)).slice(0, q ? 6 : group === 'Pages' ? 6 : 3);
      if (!found.length) continue;
      list.append(h('div', { class: 'group', role: 'presentation' }, group));
      for (const d of found) {
        const a = h('a', { class: 'hit', href: d.href, role: 'option', id: 'hit-' + hits.length, 'aria-selected': 'false', onclick: dlg.close }, h('span', {}, d.label), d.sub ? h('span', { class: 'sub' }, d.sub) : null);
        const index = hits.length;
        a.addEventListener('mousemove', () => select(index));
        hits.push(a);
        list.append(a);
      }
    }
    if (!hits.length) list.append(h('div', { class: 'none' }, 'No results for “' + input.value.trim() + '”.'));
    sel = 0;
    select(0);
  };
  function select(i) {
    if (!hits.length) return;
    hits[sel]?.setAttribute('aria-selected', 'false');
    sel = i;
    hits[sel].setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', hits[sel].id);
    hits[sel].scrollIntoView({ block: 'nearest' });
  }
  input.addEventListener('input', paint);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); select((sel + 1) % hits.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); select((sel - 1 + hits.length) % hits.length); }
    else if (e.key === 'Enter' && hits[sel]) { e.preventDefault(); hits[sel].click(); location.hash = hits[sel].getAttribute('href'); }
  });
  list.append(h('div', { class: 'none' }, 'Loading…'));
  sources(me).then((d) => { data = d; paint(); }).catch(() => { data = []; list.replaceChildren(h('div', { class: 'none' }, 'Search is unavailable right now.')); });
  input.focus();
}

export const shortcutOpensSearch = (e) => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
  return ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !document.querySelector('dialog[open]'));
};

export { reducedMotion };
