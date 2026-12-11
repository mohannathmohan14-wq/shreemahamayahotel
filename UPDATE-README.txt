SHRI MAHA MAYA — UPDATE PATCH (2026-08-31)

This is a patch archive for the existing project, not a full standalone website.
Extract/merge its paths into the existing shri-maha-maya project root.

INCLUDED
- Netlify/static site: homepage + subpage cache versions, source and built CSS/JS,
  responsive AVIF assets, and food-menu thumbnail WebP/AVIF assets.
- Render dashboard/backend: server/server.js and server/admin/admin.js.
- Apps Script: apps-script/Code.gs (upload error reporting only; no Sheet schema change).
- QA/docs: optimizer, regression tests, and owner CMS guide.

DEPLOY NOTES
- No commit, push, production deploy, or environment change was performed.
- The homepage files/assets must be merged into the existing site before the normal
  Netlify workflow; this archive alone is not a complete site deploy.
- Render needs the updated server/admin files through the normal backend workflow.
- To get detailed Drive-upload errors, paste the included apps-script/Code.gs into
  the existing Apps Script project and deploy it as a new Web App version. Keep the
  existing token and environment configuration unchanged.
- After deployment, retry the photo upload. If it still fails, the dashboard should
  show a specific reason instead of “unknown”.

VERIFICATION
The local production asset build passed. Site audit: 64/64; button audit: 45/45;
performance checks: 20/20. The Puppeteer-dependent CMS browser portion was not run
because Puppeteer/Chromium is unavailable in the sandbox. No new PSI score was measured.
