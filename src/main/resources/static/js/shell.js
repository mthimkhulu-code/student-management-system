// The frame around every signed-in page: sidebar, top bar, breadcrumbs, search and theme.
import { h, icon, initials, reducedMotion, toast } from './dom.js';
import { logo } from './logo.js';
import { session, load } from './api.js';
import { attachMenu, openDialog } from './ui.js';
import { studentForm, lecturerForm, courseForm } from './views/admin.js';
import { enrolStudents } from './views/enrol.js';

export const NAV = {
  ADMIN: [
    { label: null, items: [['', 'Dashboard', 'home']] },
    { label: 'Admissions', items: [['admissions', 'Applications', 'clipboard']] },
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

/* Shortcuts behind the "+" button and the sidebar card. Only things the role is allowed to do. */
function quickActions(me) {
  if (me.role === 'ADMIN') return [
    { label: 'Add student', icon: 'users', onClick: () => studentForm({}) },
    { label: 'Add lecturer', icon: 'user', onClick: async () => { try { lecturerForm({ departments: await load.departments() }); } catch (e) { toast(e.message, 'error'); } } },
    { label: 'Add course', icon: 'book', onClick: () => courseForm({}) },
  ];
  if (me.role === 'LECTURER') return [{ label: 'Enrol students', icon: 'users', onClick: () => enrolStudents({ me }) }];
  return [];
}

function sideCard(me, actions) {
  const copy = {
    ADMIN: ['users', 'New student', 'Their username and a temporary password are created for them.', 'Add student'],
    LECTURER: ['users', 'Your class list', 'Add students to your courses by student number.', 'Enrol students'],
    STUDENT: ['award', 'Your results', 'A final mark appears once every assessment is marked.', 'View grades'],
  }[me.role];
  const [ic, title, text, label] = copy;
  return h('div', { class: 'side-card' }, icon(ic, 24), h('strong', {}, title), h('p', {}, text),
    actions.length ? h('button', { type: 'button', class: 'btn block', onclick: actions[0].onClick }, label) : h('a', { class: 'btn block', href: '#/grades' }, label));
}

export function renderShell(me, { onLogout }) {
  const root = h('div', { class: 'app' });
  let collapsed = false;
  try { collapsed = localStorage.getItem('sms.sidebar') === 'collapsed'; } catch (e) { /* ignore */ }
  root.dataset.collapsed = String(collapsed);

  const narrow = window.matchMedia('(max-width: 56rem)');
  const closeDrawer = () => { delete root.dataset.drawer; };
  const actions = quickActions(me);

  /* sidebar */
  const links = new Map();
  const nav = h('nav', { class: 'nav', 'aria-label': 'Main' }, NAV[me.role].map((group, n) => h('div', { class: 'nav-group' },
    h('div', { class: 'nav-label' }, n === 0 ? 'Navigation' : group.label),
    group.items.map(([path, label, ic]) => {
      const a = h('a', { href: '#/' + path, title: label, onclick: closeDrawer }, icon(ic, 18), h('span', {}, label), icon('right', 14));
      links.set(path, a);
      return a;
    }))));
  const sidebar = h('aside', { class: 'sidebar', id: 'sidebar' },
    h('a', { class: 'brand', href: '#/', 'aria-label': 'Veltrix home', onclick: closeDrawer },
      h('span', { class: 'brand-wide' }, logo({ height: 46 })), h('span', { class: 'brand-small' }, logo({ height: 36, variant: 'mark' }))),
    h('div', { class: 'side-scroll' }, nav, sideCard(me, actions)));

  /* top bar */
  const menuToggle = h('button', { type: 'button', class: 'btn-icon', 'aria-label': 'Toggle menu', 'aria-controls': 'sidebar' }, icon('menu', 22));
  menuToggle.addEventListener('click', () => {
    if (narrow.matches) { root.dataset.drawer = 'open'; return; }
    const next = root.dataset.collapsed !== 'true';
    root.dataset.collapsed = String(next);
    try { localStorage.setItem('sms.sidebar', next ? 'collapsed' : 'open'); } catch (e) { /* ignore */ }
  });

  let quickBtn = null;
  if (actions.length) {
    quickBtn = h('button', { type: 'button', class: 'btn-quick', 'aria-label': 'Quick actions' }, icon('plus', 18));
    attachMenu(quickBtn, () => actions);
  }

  const searchBtn = h('button', { type: 'button', class: 'btn-icon', 'aria-label': 'Search', title: 'Search ( / )', onclick: () => openPalette(me) }, icon('search', 20));

  const fullBtn = document.fullscreenEnabled
    ? h('button', { type: 'button', class: 'btn-icon full-toggle', 'aria-label': 'Toggle full screen', title: 'Full screen', onclick: () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } }, icon('expand', 20))
    : null;

  const themeBtn = h('button', { type: 'button', class: 'btn-icon', 'aria-label': 'Switch theme' });
  const paintTheme = () => { themeBtn.replaceChildren(icon(effectiveTheme() === 'dark' ? 'sun' : 'moon', 20)); themeBtn.title = effectiveTheme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'; };
  themeBtn.addEventListener('click', () => {
    const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('sms.theme', next); } catch (e) { /* ignore */ }
    paintTheme();
  });
  paintTheme();

  const userBtn = h('button', { type: 'button', class: 'user-btn', 'aria-label': 'Account menu for ' + me.username },
    h('span', { class: 'avatar', 'aria-hidden': 'true' }, /^\d+$/.test(me.username) ? icon('user', 18) : initials(me.username)));
  attachMenu(userBtn, () => [
    { head: me.username, sub: ROLE_NAME[me.role] },
    { divider: true },
    { label: 'Account and password', icon: 'key', onClick: () => { location.hash = '#/account'; } },
    { label: 'Sign out', icon: 'logout', onClick: onLogout },
  ]);

  const crumbs = h('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' });
  const topbar = h('header', { class: 'topbar' }, menuToggle, quickBtn, h('div', { class: 'top-actions' }, searchBtn, fullBtn, themeBtn, userBtn));
  const page = h('main', { class: 'page', id: 'page', tabindex: '-1' });
  root.append(sidebar, h('div', { class: 'scrim', onclick: closeDrawer }), h('div', { class: 'content' }, topbar, page));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });

  return {
    root,
    page,
    crumbs,
    setActive(section) {
      for (const [path, a] of links) {
        if (path === section) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      }
    },
    setCrumbs(list) {
      crumbs.replaceChildren();
      list.forEach((c, i) => {
        if (i) crumbs.append(icon('right', 12));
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
