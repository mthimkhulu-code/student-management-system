// Small helpers shared by the view modules.
import { h } from '../dom.js';
import { avatar } from '../ui.js';

export const fullName = (p) => p.firstName + ' ' + p.lastName;
export const byId = (list, key) => new Map(list.map((x) => [x[key], x]));

export function groupCount(list, key) {
  const m = new Map();
  for (const x of list) m.set(x[key], (m.get(x[key]) || 0) + 1);
  return m;
}

/** Options for a select, with numeric ids. */
export const options = (list, value, label) => list.map((x) => ({ value: x[value], label: typeof label === 'function' ? label(x) : x[label] }));

export const selectField = (name, label, list, value, labelOf, extra = {}) => ({
  name, label, type: 'select', numeric: true, required: true, options: options(list, value, labelOf), ...extra,
});

export const personCell = (name, sub) => h('span', { class: 'cell-person' }, avatar(name), h('span', {}, name, sub ? h('small', {}, sub) : null));

/** A definition list that skips empty values. */
export function details(pairs) {
  const shown = pairs.filter(([, v]) => v !== null && v !== undefined && v !== '');
  return h('dl', { class: 'details' }, shown.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
}

export function courseCard(course, { bar, left, right } = {}) {
  return h('a', { class: 'panel course-card', href: '#/courses/' + course.courseId },
    h('span', { class: 'code' }, course.courseCode),
    h('h3', {}, course.courseName),
    bar || null,
    h('div', { class: 'foot' }, h('span', {}, left), h('span', {}, right)));
}

export const toolbarEnd = (...kids) => h('div', { class: 'toolbar-end' }, kids);

export const titled = (title, body, subtitle) => h('section', { class: 'stack', style: 'gap:var(--s3)' },
  h('div', {}, h('h2', { style: 'font-size:var(--fs-lg)' }, title), subtitle ? h('p', { class: 'muted', style: 'font-size:var(--fs-sm)' }, subtitle) : null), body);
