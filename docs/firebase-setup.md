# Firebase setup

Helping Teachers uses Firebase for optional teacher accounts. The site itself
stays on GitHub Pages.

- Project: `helpingteachers-io` (free Spark plan), separate from any other project.
- Sign-in: Google and email/password. Email accounts must confirm their address.
- Database: Cloud Firestore, `nam5` (United States).
- Public web configuration: `js/auth-config.js`.
- Access rules: `firestore.rules`.

## Data layout

| Path | Content |
| --- | --- |
| `users/{uid}` | `title`, `name`, `language`, `updatedAt` |
| `users/{uid}/settings/{toolKey}__{settingKey}` | `payload` (JSON text), `updatedAt` |

Each teacher can only read, change and delete documents under their own `uid`.

## Change the rules

Edit `firestore.rules`, then publish from the project folder:

```bash
firebase deploy --only firestore:rules --project helpingteachers-io
```

## Test locally

Serve the folder and open it as `http://localhost:8000`. Google sign-in only
accepts the authorized domains: `localhost` and `helpingteachers.io`.

```bash
python -m http.server 8000
```
