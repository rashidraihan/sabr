# Sending a message to the app

Edit `announcements.json` on GitHub (branch `main`) and commit. No APK build is needed.
The app reads it when opened with internet, and each person sees a message once.
GitHub can take about 5 minutes to serve the change.

```json
[
  {
    "id": "update-2027-01",
    "emoji": "🎉",
    "title": "New update",
    "message": "Open Profile to update Sabr.",
    "from": "2027-01-05",
    "until": "2027-01-12"
  }
]
```

- `id`: must be new for every message, or people who saw it won't see it again.
- `id`, `title`, `message` are required. `emoji`, `from`, `until`, `link` are optional.
- `link`: `{ "label": "Read more", "url": "https://..." }` (https only).
- Empty the list (`[]`) to stop showing messages.
- A comma or quote out of place means nothing shows, so check the file after editing.
