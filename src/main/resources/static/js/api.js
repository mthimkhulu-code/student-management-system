// Talks to the Spring Boot API. The token lives in sessionStorage, so closing the tab signs out.
const TOKEN_KEY = 'sms.token';

function read() {
  try { return sessionStorage.getItem(TOKEN_KEY); } catch (e) { return null; }
}

export const session = { token: read(), me: null };

export function setToken(token) {
  session.token = token;
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token); else sessionStorage.removeItem(TOKEN_KEY);
  } catch (e) { /* storage blocked: stay signed in for this page only */ }
}

let onExpired = () => {};
export function setExpiredHandler(fn) { onExpired = fn; }

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (session.token) headers.Authorization = 'Bearer ' + session.token;
  let res;
  try {
    res = await fetch('/api' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) {
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.');
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }

  if (res.status === 401 && session.token && path !== '/auth/login') {
    setToken(null);
    session.me = null;
    onExpired();
    throw new ApiError(401, 'Your session ended. Sign in again.');
  }
  if (!res.ok) {
    const message = data && typeof data === 'object' && data.message ? data.message : 'Something went wrong (' + res.status + ').';
    throw new ApiError(res.status, message);
  }
  return data;
}

/** The endpoints, in one place. */
export const load = {
  students: (q) => api('/students' + (q ? '?search=' + encodeURIComponent(q) : '')),
  student: (id) => api('/students/' + id),
  lecturers: () => api('/lecturers'),
  programmes: () => api('/programs'),
  courses: () => api('/courses'),
  myCourses: () => api('/courses/mine'),
  departments: () => api('/departments'),
  enrolments: () => api('/enrollments'),
  grades: () => api('/grades'),
  assessments: (courseId) => api('/assessments/course/' + courseId),
  assessmentMarks: (enrollmentId) => api('/assessment-marks/enrollment/' + enrollmentId),
};
