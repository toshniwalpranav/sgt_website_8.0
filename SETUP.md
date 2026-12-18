# SGT website: new setup

1. Create a new empty GitHub repo and upload everything in this folder (package.json must be at the repo root).
2. In Vercel: Add New > Project > import that repo. Framework: Vite (auto-detected). Build command: npm run build.
3. In the Vercel project: Storage > Create Database > Neon (Postgres) > connect it to the project.
   This adds the DATABASE_URL environment variable. The table is created automatically on the first request.
4. Deploy (or Redeploy) the project.
5. Open https://YOUR-SITE/#/admin and sign in as "admin" (main admin password is the one stored in server/admin.js).
6. Add other admins in Admin > Admins. Each one gets the same full dashboard.
7. To show the Gallery: Admin > Pages > Gallery > untick galleryUnderMaintenance > Save and publish.

Vacancies are in Admin > Careers and appear on the Careers page (#/careers).
Removing, hiding or moving a block publishes at once. Text edits need "Save and publish".

## Send free website link by email (Gmail)

Admin > Free websites > Send by email now sends the private link straight to the email the user entered in the form.

1. Use a Gmail account for the website and turn on 2-Step Verification (myaccount.google.com > Security).
2. Open myaccount.google.com/apppasswords, create an App Password named "SGT website", copy the 16-character code.
3. Vercel > project > Settings > Environment Variables, add (for Production, Preview and Development):
   GMAIL_USER = the Gmail address
   GMAIL_APP_PASSWORD = the 16-character code
4. Deployments > latest > Redeploy.
Never put the App Password in the code or on GitHub. Gmail allows about 500 emails a day.

## Free website flow (Website Designs)

1. Site menu "Create Free Website" opens **Website Designs** (#/designs): 21 ready-made designs grouped by business type.
   Customers can only preview them. **Apply now** opens the request form with that design already chosen
   in "Choose your website design".
2. Admin > Free Website Requests shows the design each customer chose, with Preview design and Setup guide (PDF).
   **Send by email to ...** shows the email first (written from the request), then sends it with the Gmail account.
   The email has View your design and Edit your website buttons and the setup guide PDF of that design attached.
3. The customer's private link (/ui/...) opens the editor locked to the chosen design, with their business name,
   phone, email and address already filled in. Their work is kept on their device until they finish.
   Preview my website > Back to edit or Final submit > the website address (/s/business-name) is shown.
4. Admin > Free Website Requests then shows Live, Open website, Copy link and Remove access, as before.
5. Admin > Design guides lists every setup guide with Open and Download PDF.

Files: public/builder (render.js = designs, templates-data.js = sample text, forms.js = editor boxes per
business type, editor.js + index.html = the customer's editor), public/guides (one PDF per design + index.json),
src/Designs.jsx (Website Designs page). Requests made before this change have no design: their link still lets
the customer choose any design.

## Kaarya (team work portal) at /kaarya

Kaarya is part of this website: same Vercel project, same database, same Gmail account.
- Screens: kaarya/index.html + src/kaarya (built by `vite.kaarya.config.js` into dist/kaarya)
- Server: server/kaarya (routes under /api/kaarya, inside the same Express app)
- Database: tables starting with k_ in the website's DATABASE_URL. They are created by themselves on first use.

First admin: add these in Vercel > Settings > Environment Variables, then redeploy and open /kaarya:
  ADMIN_EMAIL, ADMIN_PASSWORD (8+ characters), ADMIN_NAME
The Main Admin is created the first time Kaarya starts with no users. After signing in, change the
password in My profile and delete ADMIN_PASSWORD from Vercel.

Optional (add any time, then redeploy):
  CRON_SECRET                                  daily "due tomorrow" reminder at 9:00 IST
  GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET       "Continue with Google"
                                               redirect URI: https://www.shreegajanantechnologies.com/api/kaarya/auth/google/callback
  VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY          browser push (create with: npx web-push generate-vapid-keys)
Emails (invites, password resets) use the website's GMAIL_USER and GMAIL_APP_PASSWORD.

Projects, teams and milestones: a project is split into teams; each team runs its own sprints.
Only the Main Admin, MD, Team Leads (and anyone with Admin rights) create projects and teams (menu: Projects and teams).
Updating from the first version is automatic: on first start each existing project gets one team
holding everyone, and its sprints and stories move into it. New employees join each project's first team.

Local: `npm run dev` for the website and server, plus `npm run dev:kaarya` for Kaarya at http://localhost:5174/kaarya/
(Kaarya needs DATABASE_URL in your environment, because it always uses Postgres.)
