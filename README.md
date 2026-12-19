# StudyNest

Student productivity app (Expo / React Native + Supabase).

Features: login/sign-up, dashboard, daily+weekly timetable, tasks, assignments, reminders (local notifications),
progress charts + study timer, and a notebook with typed notes (bold/italic/underline/headings), finger drawing
(pen, highlighter, eraser, colours, sizes, undo/redo), sketches inside typed notes, search and auto-save.

## Run on your phone while developing
GitHub Codespaces -> `npm install` -> `npx expo start --tunnel` -> scan the QR code with Expo Go.

## Cloud database (optional but recommended)
1. Supabase > SQL Editor: run `supabase.sql`.
2. Supabase > Authentication > Providers > Email: turn OFF "Confirm email" (easier for demos).
3. GitHub repo > Settings > Secrets and variables > Actions: add `SUPABASE_URL` and `SUPABASE_ANON_KEY`.

Without these secrets the app runs in Demo mode (accounts and data stay on the phone).

## Replace the logo
Replace `assets/logo.png` (shown on the login screen) and `assets/icon.png`, `assets/adaptive-icon.png`, `assets/splash.png`.

## Build the APK
Actions tab > "Build StudyNest APK" > Run workflow > download the `StudyNest-APK` artifact.
