# Kaarya

**Plan. Approve. Deliver.** The work portal of Shree Gajanan Technologies Pvt Ltd.

Managers set the main stories. Each employee adds and moves their own tasks. A Manager, MD or Main Admin approves every task before it can be closed.

Stack: Next.js 15, TypeScript, Tailwind CSS, Drizzle ORM, Neon Postgres, Auth.js. It runs on Vercel and Neon.

## What's inside

| Area | What it does |
| --- | --- |
| Sign-in | Email and password, optional Google, "Forgot password?" email link, invite links (7 days) |
| Roles | Designations: Main Admin, MD, Manager, Team Lead, Developer, Designer, Tester, Intern. Each comes with default permissions you can change: create stories, view performance, manage employees |
| Sprint board | One row per story. The main story is fixed in the first column. Tasks are dragged between In Progress, In Review and Closed |
| Approvals | Only a Manager, MD or Main Admin approves a task in In Review (or sends it back with a note), and the approver's name is recorded. Only approved tasks can be closed |
| Stories | Full-page "New story" form: title, "As a… I want… so that…", description, several assignees, points, priority, due date, sprint, files (up to 4 MB) and GitHub links |
| Story page | The main story is view and download only for employees. Each assigned person has their own section for tasks, with files, links and comments. Managers can edit everything |
| All stories | Plan sprints, start and complete them, and move stories between sprints and the backlog |
| Team performance | Points and tasks closed per person, trend over the last sprints, status, and saved reviews. Only people with that permission can open it |
| Admin portal | Add employees (invite), change designation, responsibility and permissions, grant or remove access, send a password reset link, resend invites, create projects. Rank rules stop anyone changing someone senior |
| My profile | Photo, phone, change password, "Sign out of all devices", your access and your work |
| Calendar and notifications | Month view with sprints, due dates and meetings. In-app bell, optional email and browser push, and a daily "due tomorrow" reminder |

Removing someone's access, changing a password or using a reset link signs that person out everywhere straight away.

## 1. Run it on your computer

You need Node.js 20 or newer and a free [Neon](https://neon.tech) database.

```bash
cd kaarya
npm install
cp .env.example .env        # then fill in DATABASE_URL, AUTH_SECRET and the ADMIN_ lines
npm run db:push             # creates the tables in Neon
npm run seed                # creates the Main Admin and the SGT project (safe to run again)
npm run dev
```

Open http://localhost:3000/kaarya and sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

## 2. Put it online with Vercel

Kaarya lives in the `kaarya/` folder of the website repository, so it is a **second Vercel project** that uses the same GitHub repo.

1. In Vercel, click **Add New → Project** and import the same GitHub repository.
2. Set **Root Directory** to `kaarya`. Vercel detects Next.js by itself.
3. Under **Environment Variables**, add:

   | Key | Type | Value |
   | --- | --- | --- |
   | `DATABASE_URL` | Secret | Your Neon connection string |
   | `AUTH_SECRET` | Secret | The same random text as in `.env` |
   | `AUTH_URL` | Config | `https://www.shreegajanantechnologies.com/kaarya/api/auth` |
   | `APP_URL` | Config | `https://www.shreegajanantechnologies.com/kaarya` |
   | `NEXT_PUBLIC_WEBSITE_URL` | Config | Your website address. This shows the Home button on the sign-in page |
   | `CRON_SECRET` | Secret | Any long random text, for the daily reminder |

4. Click **Deploy**.
5. Create the admin once. Run `npm run db:push` and `npm run seed` on your computer, with `.env` using the same `DATABASE_URL` as Vercel. Never put `ADMIN_PASSWORD` in Vercel.
6. Kaarya is served on the website's own domain at **/kaarya**. The website's `vercel.json` forwards `/kaarya` to this project: replace `KAARYA-PROJECT.vercel.app` there with this project's Vercel address (Settings → Domains). `kaaryaUrl` in the website's `src/data.js` is already `/kaarya`.

Vercel's free Hobby plan is for personal, non-commercial use. For company use, use Vercel Pro, or deploy the `kaarya` folder to another Next.js host.

### Optional extras (add later, no code change)

| Feature | Keys |
| --- | --- |
| Continue with Google | `AUTH_GOOGLE_ID` (Config), `AUTH_GOOGLE_SECRET` (Secret). Redirect URI: `https://www.shreegajanantechnologies.com/kaarya/api/auth/callback/google` |
| Emails (invites, resets, notifications) | `GMAIL_USER` (Config) and `GMAIL_APP_PASSWORD` (Secret): the same Gmail account and App Password the website already uses |
| Browser push | Run `npm run vapid`, then add `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (Config), `VAPID_PRIVATE_KEY` (Secret), `VAPID_SUBJECT` (Config) |

Without email, the Admin portal shows invite and reset links for you to copy and send yourself.

## 3. Everyday use

1. **Admin portal → Add employee.** Pick the designation, and permissions fill in by themselves. Send them the invite link.
2. **All stories → Plan a new sprint**, then **Start sprint**.
3. **+ New story.** Assign one or more people. They get a notification.
4. Each person opens the story and adds their own tasks, then drags a task to **In Review** when it's ready.
5. A Manager, MD or Main Admin uses **Review decision → Approve** (or Request changes) on the card.
6. The employee drags the approved task to **Closed**.
7. **Team performance** shows progress per person and lets managers save a review.

## Limits worth knowing

- Files are stored in the database, up to 4 MB per upload. Neon's free plan has limited storage, so add big files (videos, large designs) as a Google Drive or GitHub link.
- The board refreshes every 15 seconds while the tab is open.
