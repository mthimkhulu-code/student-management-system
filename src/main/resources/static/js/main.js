// Entry point: decides what to show (sign in, first-time password, or the app) and routes pages.
import { h, reload, icon } from './dom.js';
import { api, session, setToken, setExpiredHandler } from './api.js';
import { renderShell, NAV, openPalette, shortcutOpensSearch, clearSearchCache } from './shell.js';
import { skeletonPage, errorState } from './ui.js';
import { loginScreen, forcedChangeScreen, accountView } from './views/auth.js';
import { VIEWS } from './views/index.js';

const $app = document.getElementById('app');
let shell = null;
let navToken = 0;

function pageHead({ title, subtitle, actions }) {
  return h('div', { class: 'page-head' }, h('div', {}, h('h1', {}, title), subtitle ? h('p', {}, subtitle) : null),
    actions ? h('div', { class: 'actions' }, actions) : null);
}

function logout() {
  setToken(null);
  session.me = null;
  shell = null;
  clearSearchCache();
  location.hash = '#/';
  route();
}

function afterAuth() { shell = null; location.hash = '#/'; route(); }

setExpiredHandler(() => { shell = null; $app.replaceChildren(loginScreen({ message: 'Your session ended. Sign in again.', onDone: afterAuth })); document.title = 'Sign in · Student records'; });

function parse() {
  const [section = '', id, sub] = location.hash.replace(/^#\/?/, '').split('/');
  return { section, id: id || null, sub: sub || null };
}

async function route() {
  if (!session.token) {
    shell = null;
    $app.replaceChildren(loginScreen({ onDone: afterAuth }));
    document.title = 'Sign in · Student records';
    return;
  }
  if (!session.me) {
    try { session.me = await api('/me'); } catch (e) {
      if (e.status === 401) return;
      $app.replaceChildren(loginScreen({ message: e.message, onDone: afterAuth }));
      return;
    }
  }
  const me = session.me;
  if (me.mustChangePassword) {
    shell = null;
    $app.replaceChildren(forcedChangeScreen({ onDone: afterAuth, onLogout: logout }));
    document.title = 'Choose a password · Student records';
    return;
  }
  if (!shell || shell.user !== me.username) {
    shell = { user: me.username, ...renderShell(me, { onLogout: logout }) };
    $app.replaceChildren(shell.root);
  }

  let { section, id, sub } = parse();
  const allowed = NAV[me.role].flatMap((g) => g.items).map((i) => i[0]);
  const views = VIEWS[me.role];
  let view;
  if (section === 'account') view = () => accountView({ me, onDone: () => { shell = null; route(); } });
  else if (!allowed.includes(section)) { history.replaceState(null, '', '#/'); section = ''; id = null; sub = null; view = () => views[''].list({ me }); }
  else {
    const entry = views[section];
    const fn = id && entry.detail ? entry.detail : entry.list;
    view = () => fn({ me, id, sub });
  }

  const token = ++navToken;
  shell.setActive(section);
  // Only show the skeleton if loading is slow enough to notice.
  const timer = setTimeout(() => { if (token === navToken) shell.page.replaceChildren(skeletonPage()); }, 140);
  let result;
  try { result = await view(); } catch (e) {
    clearTimeout(timer);
    if (token !== navToken || e.status === 401) return;
    shell.setCrumbs([{ label: 'Something went wrong' }]);
    shell.page.replaceChildren(pageHead({ title: 'That did not load' }), errorState(e.message, reload));
    return;
  }
  clearTimeout(timer);
  if (token !== navToken) return;

  const crumbs = result.crumbs || [{ label: result.title }];
  shell.setCrumbs([{ label: 'Home', href: '#/' }, ...(section === '' && !result.crumbs ? [] : crumbs)].filter((c, i, a) => !(a.length > 1 && i === 0 && c.label === 'Home' && crumbs[0] && crumbs[0].label === 'Dashboard')));
  const nodes = [result.hero || pageHead(result), result.content];
  shell.page.replaceChildren(...nodes);
  shell.page.classList.remove('enter');
  void shell.page.offsetWidth;
  shell.page.classList.add('enter');
  document.title = (result.docTitle || result.title) + ' · Student records';
  window.scrollTo(0, 0);
  if (!document.activeElement || document.activeElement === document.body) shell.page.focus({ preventScroll: true });
}

window.addEventListener('hashchange', route);
window.addEventListener('app:reload', route);
document.addEventListener('keydown', (e) => {
  if (session.me && shell && shortcutOpensSearch(e)) { e.preventDefault(); openPalette(session.me); }
});

route();
