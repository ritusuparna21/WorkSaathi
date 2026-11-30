# WorkSaathi — Working Prototype

WorkSaathi is a voice-first prototype for informal and daily-wage workers and employers. It helps record work agreements, attendance and wage payments in one simple interface.

## Features in this prototype

- Worker and employer view switcher.
- Create work agreements with worker, employer, work type, start date, duration and daily wage.
- Automatically calculate estimated total wages.
- Confirm or dispute agreements, attendance entries and payment entries.
- Record full-day or half-day attendance.
- Record payments by cash, UPI, bank transfer or another method.
- View summary cards and an activity timeline.
- Download records as a CSV report.
- Browser speech input with English, Kannada, Hindi, Telugu and Tamil language selection (recognition depends on browser/device support).
- Responsive layout for phones, tablets and laptops.

## Run locally without Docker

Requirements: Node.js 18 or newer.

```bash
node server.js
```

Open <http://localhost:3000> in your browser.

## Run with Docker (recommended for the Scaler submission)

Requirements: Docker Desktop with Docker Compose.

From the project folder, run:

```bash
docker compose up --build
```

Open <http://localhost:3000>. To stop the app, press `Ctrl+C` in the terminal and run:

```bash
docker compose down
```

The Docker setup publishes port `3000` from the container to port `3000` on your computer. The main screen is served directly by the app, not a default web-server page.

## Environment variables

The app uses `PORT` (default `3000`) and does not require any API keys. `.env.example` is included as a placeholder. The app must start without a `.env` file.

## GitHub upload steps

1. Create a new GitHub repository named `worksaathi-prototype`.
2. Set the repository visibility to **Public**.
3. Upload the contents of this folder (not the ZIP file itself) to the repository, or use Git from this folder:

```bash
git init
git add .
git commit -m "Build WorkSaathi prototype"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/worksaathi-prototype.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your GitHub username. Do not upload private keys, passwords or a real `.env` file.

## Important prototype limitations

- Records are saved in the browser's `localStorage`. They are not synced between different phones, browsers or users. The worker/employer switch is a demonstration of two views on the same browser, not a real account/login system.
- Voice entry uses the browser's built-in Speech Recognition API. It may require microphone permission and may not work in every browser. On many mobile browsers it requires a secure HTTPS page; `localhost` is normally treated as secure for development.
- Language selection changes the speech-recognition language. The rest of this prototype's interface is currently in English.
- The CSV report is a basic record export, not a legally certified document.
- Confirmation buttons are prototype interactions. They do not send notifications to another person.
- No AI/API key, database, payment gateway, identity verification or real authentication is included.

## Project structure

```text
worksaathi-prototype/
├── public/
│   ├── index.html       # App screens and forms
│   ├── styles.css       # Responsive design
│   └── app.js           # App logic, voice input and local records
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── package.json
├── server.js            # Small Node.js static-file server
└── README.md
```
