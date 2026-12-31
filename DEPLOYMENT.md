# Setup and hosting guide

This app is one Spring Boot service. It serves the website and the API from the same address, and it keeps its data in a PostgreSQL database (Supabase). You need a place to run the service and four secrets.

Platform menus change often, so treat the button names below as a guide. The settings themselves (environment variables, port, build and start commands) are the same everywhere.

## 1. What you need

| Setting | What it is |
| --- | --- |
| `DB_URL` | `jdbc:postgresql://HOST:PORT/DATABASE?sslmode=require` |
| `DB_USERNAME` | Database user |
| `DB_PASSWORD` | Database password |
| `JWT_SECRET` | A long random value that signs login tokens. Generate one with `openssl rand -base64 48` |
| `ADMIN_PASSWORD` | Password for the first administrator, at least 12 characters |
| `ADMIN_EMAIL` | Optional. Email for that administrator |
| `BREVO_API_KEY` | API key from Brevo, used to email application decisions |
| `MAIL_FROM` | Sender address you have confirmed in Brevo |
| `MAIL_FROM_NAME` | Optional. Sender name. Default is Student Administration |
| `JWT_EXPIRATION` | Optional. Token lifetime in milliseconds. Default is one hour |

Keep these out of Git. Set them in the hosting platform, not in files.

## 2. Supabase connection details

1. In Supabase open your project and choose **Connect**.
2. Copy the connection details for the **Session pooler** (port 5432). It works on hosts that only have IPv4, which most free hosts are.
3. Turn them into `DB_URL`. If Supabase shows host `aws-0-xx.pooler.supabase.com`, database `postgres`, port `5432`:

   `DB_URL=jdbc:postgresql://aws-0-xx.pooler.supabase.com:5432/postgres?sslmode=require`

4. With the pooler, the username is `postgres.<your-project-ref>`, not just `postgres`. Use that for `DB_USERNAME`.
5. If you use the **transaction pooler** (port 6543) instead, add `&prepareThreshold=0` to the end of `DB_URL`.

The tables are created automatically the first time the app starts.

## 3. Test it on your own computer first

```bash
cp .env.example .env      # fill in your values
set -a; source .env; set +a
./mvnw spring-boot:run
```

Open http://localhost:8080 and sign in as `admin` with your `ADMIN_PASSWORD`.

## 4. Host it (Docker route, works on Render, Railway, Fly.io and similar)

The repository contains a `Dockerfile`. The platform builds it and runs the result.

1. Push the repository to GitHub.
2. Create a new **Web Service** on your platform and connect the repository.
3. Choose **Docker** as the runtime. Leave build and start commands empty.
4. Add the environment variables from section 1.
5. Deploy. The first build takes several minutes.
6. Open the address the platform gives you and sign in as `admin`.

The app reads the `PORT` variable that the platform sets, so you do not configure a port.

Free tiers often put the service to sleep when idle. The first visit after a pause can take up to a minute while it starts.

## Keeping it fast

Every database query is a network round trip. Supabase has no African region (see [its region list](https://supabase.com/docs/guides/platform/regions)), so from South Africa each round trip to the database costs well over 100 ms.

- **Run the app in the same region as the database.** If the project is in Frankfurt, deploy the service in Frankfurt. Then queries take a millisecond or two and only the browser's single trip to the app is long. Running the app on your own computer against a database in Europe is the slowest setup, because every query crosses the ocean.
- **Keep the number of queries per request small.** Lists load their related records in one query rather than one per row. If a page is slow, set `SHOW_SQL=true`, load it once and count the statements in the log. It should be a handful, not one per row.
- **Free hosts sleep.** The first visit after a pause is slow for that reason, not because of the database.

## 5. After the first sign-in

1. Sign in as `admin` with `ADMIN_PASSWORD`.
2. Add a **department**, a **programme** and some **courses**.
3. Add **lecturers** and **students**. The app shows each new person's username and a temporary password once. Copy it and pass it on. They choose their own password at first sign-in.
4. Assign courses to lecturers, then enrol students.

## 6. Security checklist

- Change the old `admin123` password anywhere you ever used it. It was a default in earlier versions.
- Use a fresh `JWT_SECRET`. Changing it signs everyone out.
- Never commit `.env` or paste secrets into issues.
- Reset a password from the person's page in the app if they forget it.
