<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/brand/veltrix-logo-white.svg">
  <img src="docs/brand/veltrix-logo.svg" alt="Veltrix Student Management" width="320">
</picture>

# Veltrix student management

Spring Boot 4 REST API with a built-in web front end for administrators, lecturers and students.

## Run it

Needs Java 21 and PostgreSQL. Copy `.env.example` to `.env`, fill it in, and export those values
(or set them in your IDE run configuration), then:

```
./mvnw spring-boot:run
```

Open http://localhost:8080 and sign in as the admin you configured.

| Setting | Notes |
| --- | --- |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | PostgreSQL connection |
| `JWT_SECRET` | Base64 text, at least 32 bytes. Make one with `openssl rand -base64 48` |
| `ADMIN_PASSWORD` | At least 12 characters. The first admin is only created when this is set |
| `ADMIN_USERNAME`, `ADMIN_EMAIL` | Optional |
| `SWAGGER_ENABLED` | `true` turns on `/swagger-ui.html` for local development. Off by default |

Tests use an in-memory H2 database and need no setup: `./mvnw test`.

## Who can do what

| Role | Access |
| --- | --- |
| Admin | Everything: students, lecturers, programmes, courses, departments, enrolments, marks |
| Lecturer | Only courses they are assigned to: enrol students, see those students (no phone, date of birth or address), set assessments and enter marks |
| Student | Only their own record, enrolments and marks |

Creating a student or lecturer also creates their sign-in. The temporary password is shown once, and
the person must choose their own at first sign-in. Admins can reset a password from the same page.

## Security notes

- There is no default password. If an older database still has `admin` / `admin123`, the app
  disables that account on start, or replaces its password when `ADMIN_PASSWORD` is set.
- Password changes and resets sign the user out everywhere (tokens carry a version number).
- Five failed sign-ins lock that username for 15 minutes. The count is kept in memory.
- Error responses never include stack traces or internal messages.
- The front end keeps the token in `sessionStorage`, so closing the tab signs the user out.
- The app does not enable CORS because the front end is served from the same origin.
  Add a CORS configuration only if you host the front end elsewhere.

## Front end

Plain HTML, CSS and JavaScript in `src/main/resources/static`. No build step.

Signed-out visitors get a public front page; `#/signin` is the sign-in screen. The design notes,
colours, type and photo briefs are in [docs/REDESIGN.md](docs/REDESIGN.md).

```
static/
  index.html          page shell, loads the scripts and styles below
  css/tokens.css      colours, type scale, spacing, radii, light and dark themes
  css/components.css buttons, forms, tables, dialogs, menus, toasts, charts, states
  css/layout.css      app shell, sign-in, dashboards, course workspace, responsive rules
  css/site.css        public front page
  css/fonts/          self-hosted fonts (SIL Open Font License)
  css/photos/         photographs for the front page, see docs/REDESIGN.md
  js/main.js          router and sign-in gating
  js/shell.js         sidebar, top bar, breadcrumbs, search palette
  js/api.js           the only place that talks to /api
  js/dom.js, ui.js    DOM helpers and shared components
  js/logo.js          the logo, drawn in the current text colour
  js/views/           one file per area: landing, auth, dashboard, admin, course, enrol, student
```

Each role sees its own navigation and pages. The administrator manages everything, a lecturer sees
the courses they teach and enters marks for them, and a student sees their own courses and grades.
Only data the API provides is shown. There are no announcements, learning materials, assignments
or notifications because the back end has no such features.

The interface follows the system theme and has a manual light and dark switch. Press `/` or
`Ctrl+K` for search. Animations are turned off for people who ask for reduced motion.

## Hosting

See [DEPLOYMENT.md](DEPLOYMENT.md) for step-by-step setup with Supabase and a Docker host.
