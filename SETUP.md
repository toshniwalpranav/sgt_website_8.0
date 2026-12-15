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
