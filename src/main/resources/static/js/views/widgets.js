// Dashboard building blocks: stat cards, the course chart and the summary card.
import { h, icon, initials } from '../dom.js';

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
export const share = (part, whole) => part + ' (' + pct(part, whole) + '%)';

/** A headline figure with one supporting measure underneath. */
export function statCard({ iconName, value, label, note, noteValue, ratio = 0, tone = 'blue', href }) {
  const width = Math.max(0, Math.min(1, ratio || 0)) * 100;
  return h(href ? 'a' : 'div', { class: 'panel stat', href },
    h('div', { class: 'stat-top' },
      h('span', { class: 'stat-icon' }, icon(iconName, 20)),
      h('span', { class: 'stat-figure' }, h('strong', {}, value), h('span', {}, label))),
    h('div', { class: 'stat-foot' }, h('span', {}, note), h('b', {}, noteValue)),
    h('div', { class: 'meter ' + tone, 'aria-hidden': 'true' }, h('span', { style: 'width:' + width + '%' })));
}

export const statRow = (cards) => h('section', { class: 'stats', 'aria-label': 'Overview' }, cards);

function scale(max) {
  const rough = max / 5;
  const power = Math.pow(10, Math.floor(Math.log10(rough || 1)));
  const step = Math.max(1, [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough) || 10 * power);
  const top = step * Math.max(1, Math.ceil(max / step));
  const ticks = [];
  for (let t = 0; t <= top; t += step) ticks.push(t);
  return { top, ticks };
}

/**
 * Columns per course. series: [{name, tone}], items: [{label, href, values: [n|null]}].
 * The same figures are written out for screen readers.
 */
export function columnChart({ series, items, max, suffix = '', emptyNote = '' }) {
  const highest = max || Math.max(1, ...items.flatMap((i) => i.values.map((v) => v || 0)));
  const { top, ticks } = scale(highest);
  const at = (v) => 'bottom:' + (v / top) * 100 + '%';
  return h('figure', { class: 'chart' },
    h('div', { class: 'chart-area', 'aria-hidden': 'true' },
      h('div', { class: 'chart-grid' }, ticks.map((t) => h('div', { class: 'chart-line', style: at(t) }, h('span', {}, t + suffix)))),
      h('div', { class: 'chart-cols' }, items.map((i) => h(i.href ? 'a' : 'div', { class: 'chart-col', href: i.href, tabindex: i.href ? '-1' : null },
        h('span', { class: 'chart-bars' }, i.values.map((v, n) => (v === null
          ? h('span', { class: 'chart-none' }, emptyNote)
          : h('span', { class: 'chart-bar ' + series[n].tone, style: 'height:' + (v / top) * 100 + '%', title: series[n].name + ': ' + v + suffix })))),
        h('span', { class: 'chart-label' }, i.label))))),
    series.length > 1 ? h('figcaption', { class: 'chart-legend', 'aria-hidden': 'true' }, series.map((s) => h('span', {}, h('i', { class: s.tone }), s.name))) : null,
    h('table', { class: 'sr-only' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Course'), series.map((s) => h('th', { scope: 'col' }, s.name)))),
      h('tbody', {}, items.map((i) => h('tr', {}, h('th', { scope: 'row' }, i.href ? h('a', { href: i.href }, i.label) : i.label),
        i.values.map((v) => h('td', {}, v === null ? emptyNote : v + suffix)))))));
}

const LETTERS = ['A', 'B', 'C', 'D', 'F'];

/** The solid blue card: one figure, an optional grade spread, then a short list. */
export function featureCard({ value, label, badge, counts, listTitle, rows, empty }) {
  const most = counts ? Math.max(1, ...LETTERS.map((l) => counts[l] || 0)) : 1;
  return h('section', { class: 'panel feature' },
    h('div', { class: 'feature-top' },
      h('div', { class: 'feature-head' }, h('div', {}, h('strong', {}, value), h('h2', {}, label)), badge ? h('span', { class: 'feature-badge' }, badge) : null),
      counts ? h('div', { class: 'feature-cols', role: 'img', 'aria-label': 'Grade distribution: ' + LETTERS.map((l) => l + ' ' + (counts[l] || 0)).join(', ') },
        LETTERS.map((l) => h('div', {}, h('b', {}, counts[l] || 0), h('span', {}, h('i', { style: 'height:' + ((counts[l] || 0) / most) * 100 + '%' })), h('small', {}, l)))) : null),
    h('div', { class: 'feature-list' },
      listTitle ? h('h3', {}, listTitle) : null,
      rows.length ? rows.map((r) => h(r.href ? 'a' : 'div', { class: 'feature-row', href: r.href },
        h('span', { class: 'tile', 'aria-hidden': 'true' }, r.tile || initials(r.title)),
        h('span', { class: 'grow' }, h('b', {}, r.title), h('small', {}, r.sub)),
        h('span', { class: 'end' }, r.end))) : h('p', { class: 'muted' }, empty)));
}
