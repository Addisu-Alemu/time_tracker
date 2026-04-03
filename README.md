# Time Tracker

A mobile-first time tracking Progressive Web App built with React, TypeScript, Firebase, and Tailwind CSS.

## Features

- One-tap activity tracking with auto-end on new start
- Categories: Sleep, Friends, Food, Chores, Project, Reading, Listening, Entertainment
- Entertainment sub-types: Watching / Playing (Football, Tennis, Other) / Social Media
- Project names with autosuggest from past entries
- Optional note on every entry
- Custom categories (add your own with any emoji)
- Quick-repeat recent activities
- Manual entry with overlap detection
- Stats: Today's pie chart, timeline, 7-day comparison, top projects, average sleep
- Firebase sync across devices (optional) + local IndexedDB cache
- Dark/light mode
- PWA / offline support via Workbox
- Export JSON & CSV, import backup

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure Firebase (optional but recommended)

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project
3. Enable **Authentication → Google** sign-in
4. Enable **Firestore Database**
5. Copy your web app config

Create `.env.local` from the example:

```bash
cp .env.example .env.local
```

Fill in your Firebase credentials in `.env.local`.

Add these Firestore security rules:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /entries/{entryId} {
      allow read, write: if request.auth != null && request.auth.uid == resource.data.userId;
      allow create: if request.auth != null && request.auth.uid == request.resource.data.userId;
    }
    match /users/{userId}/categories/{catId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

### 3. Run development server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### 4. Run tests

```bash
npm test
```

### 5. Build for production

```bash
npm run build
```

Output goes to `dist/`.

### 6. Deploy to GitHub Pages

1. Set `VITE_BASE_PATH=/your-repo-name` in `.env.local`
2. Run:

```bash
npm run deploy
```

This builds and pushes to the `gh-pages` branch automatically.

## Tech Stack

- **React 18** + **TypeScript** (strict mode)
- **Vite** — fast builds
- **Tailwind CSS** — styling with dark mode
- **Zustand** — state management
- **Zod** — runtime validation
- **Firebase Auth + Firestore** — cloud sync
- **idb** — IndexedDB offline cache
- **Recharts** — charts
- **date-fns** — date formatting
- **Workbox (vite-plugin-pwa)** — service worker / offline
