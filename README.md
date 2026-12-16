# Sabrmark

Build a minimalist daily habit and productivity app inspired by Google Tasks' clean simplicity, designed as an installable mobile-friendly Progressive Web App (PWA).
Key Requirements:
1. Clean Tasks & Habits Dashboard
- Minimalist task list with quick inline creation, checkboxes, and habit categories.
- Daily goal completion progress bar showing percentage of completed items.
- Top streak counter bar tracking consecutive daily check-ins.
2. Rich Task Details & Tools
- Integrated stopwatch and countdown timer inside each task to log working hours directly to that task.
- AI voice notes: a microphone button that records short voice memos and uses AI transcription to save them as task notes.
- Scheduled reminders and browser push notification support.
3. GitHub-Style Streak Board
- An interactive contribution heat map grid (like GitHub's activity board) displaying daily task completion density over the year.
4. Profile & Time Analytics
- Working hours chart tracking logged timer/stopwatch hours per day.
- Granular date filters: Day, Week, Month, and Year views.
- Overall personal stats: longest streak, total hours focused, and completion rates.
5. Design & Infrastructure
- Lightweight, distraction-free UI with dark and light mode.
- Lovable Cloud backend for persistent user accounts, task data, and audio handling.
- Mobile PWA configuration (manifest and icons) so users can install it on their home screens.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/748bf730-2e7c-4afd-9796-8cf59c8850f2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
