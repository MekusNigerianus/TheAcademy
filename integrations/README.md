# Optional weekly parent summary

This integration sends only the previous and current week's aggregate counts. It never sends the child's name, PIN, routine labels, tasks, location, drawings, or screen activity. Leave disabled unless the family explicitly opts in. The browser makes at most one submission attempt per day, including manual Send now. A successful no-cors request cannot confirm that the Sheet received the data.

## Google setup (parent only)

1. Create a private Google Sheet. Keep its sharing restricted to the parent(s).
2. In Extensions > Apps Script, paste the contents of Weekly.gs into a new script and save.
3. In Project Settings > Script Properties, add SPREADSHEET_ID (the Sheet's ID from its URL) and SUMMARY_TOKEN (a privately generated random secret of at least 20 characters; a password manager can generate one).
4. Deploy > New deployment > Web app. Execute as Me. Who has access: Anyone. Approve the permissions when prompted. Availability of this access option depends on the Google account's policies.
5. Copy the deployment HTTPS URL ending in /exec. In the Academy parent Link configuration, the parent will enter this URL and the same private token, then opt in. Open the parent area by holding the Academy wordmark for about 1.8 seconds and entering the parent PIN.
6. After a submission, open the Weekly tab to confirm rows appear. Each Monday week key is prefixed with an apostrophe in the write so Google Sheets treats it as text.
7. Disable the Academy integration and revoke the web app deployment if no longer needed.

Never commit the Sheet ID, deployment URL, token or family setup to GitHub. The web app may be accessible to anyone with its URL, but it requires the separate token; the URL alone does not grant access to submit rows. This is not a read endpoint. Keep the Sheet private.
