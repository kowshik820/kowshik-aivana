# Aivana

**Aivana** is a multilingual, voice-first medication reminder companion designed for adults aged 60 and above. It is a working React prototype: reminders, medicine management, spoken commands, confirmations, missed-dose detection, family previews, appointments and daily activities all use one persistent application state.

Aivana supports a person's existing care routine. It **does not recommend medicines or dosages, change prescriptions, replace doctors or caregivers, or contact emergency services**.

## Highlights

- **Today dashboard:** live local date/time, today's schedule, next reminder, completed/pending/missed counts, and a prominent voice companion.
- **Real browser voice interaction:** Web Speech API recognition and synthesis, visible listening/processing/speaking states, interim/final transcripts, and typed command fallback.
- **Local intent engine:** no AI API. Add a reminder, list today's medicines, confirm intake, ask for the next reminder, ask the time, or request help in English, Hindi, or Telugu.
- **Medication management:** add, edit, pause, resume, delete and confirm medicines using large 12-hour time controls with AM/PM.
- **Open-app reminders:** a 15-second scheduler, spoken reminders, optional browser notifications, persistent per-dose alert keys to prevent duplicates, and an accessible confirmation dialog.
- **History:** saved confirmation date/time, pending reminders, detected missed reminders, and late confirmation. Deleting a medicine does not erase its history.
- **Family support:** emergency/family contacts, live on-device status, telephone-app links, and explicitly labelled **SIMULATED** update previews. No SMS or WhatsApp message is sent.
- **Everyday assistance:** doctor appointment CRUD, daily activity CRUD, and per-day activity completion.
- **Accessibility:** large typography and targets, keyboard focus, modal focus trapping, reduced-motion support, text-size controls, high contrast and mobile bottom navigation.
- **Privacy and backup:** data stays in this browser's LocalStorage. JSON backup export/import is implemented in Preferences.
- **Keyless deployment:** no `.env`, account, external API, or secret is required.

## Technology

- React 19 + Vite (JavaScript/JSX)
- Plain CSS with responsive layouts and reduced-motion handling
- Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition` and `speechSynthesis`)
- Browser Notification API (optional enhancement)
- LocalStorage
- Docker multi-stage build + nginx
- Docker Compose with bridge networking and host port mapping

## Run locally

Requirements: Node.js 22 or a compatible current Node.js LTS release and npm.

```bash
npm install
npm run dev -- --host 0.0.0.0 --port 3000
```

Open **http://localhost:3000**. A `.env` file is not needed.

Production build and preview:

```bash
npm run build
npm run preview -- --host 0.0.0.0 --port 3000
```

## Run with Docker Compose (one command)

Requirements: Docker with the Compose plugin.

```bash
docker compose up --build
```

Open **http://localhost:3000**. The container listens on port `3000`; Compose maps host port `3000` to it. Stop with `Ctrl+C`, then remove the service with:

```bash
docker compose down
```

To run detached:

```bash
docker compose up --build -d
```

`AIVANA_PORT` can optionally change the **host** port in a `.env` file. This is not required and no application secret exists. See `.env.example`.

## Project structure

```text
aivana/
├── src/
│   ├── components/
│   │   ├── Layout.jsx             # Minimal desktop/mobile navigation and safety footer
│   │   ├── MedicationCard.jsx     # Shared live medicine/status card
│   │   ├── MedicationForm.jsx     # Add/edit form with 12-hour AM/PM controls
│   │   ├── Modal.jsx              # Accessible enter/exit dialog and focus handling
│   │   ├── Preferences.jsx        # Voice, motion, type, notifications and backup
│   │   ├── ReminderDialog.jsx     # Due reminder and intake confirmation
│   │   ├── Reveal.jsx             # IntersectionObserver section scenes
│   │   ├── Toast.jsx              # Persistent-action feedback
│   │   └── VoiceAssistant.jsx     # Recognition, transcript, response and text fallback
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── Medicines.jsx
│   │   ├── History.jsx
│   │   ├── Family.jsx
│   │   └── Daily.jsx
│   ├── services/
│   │   ├── AivanaContext.jsx      # Shared persistent state and all CRUD actions
│   │   ├── commands.js            # Execute parsed intents against live state
│   │   ├── intents.js             # Local multilingual intent/time parsing
│   │   ├── speech.js              # Browser speech adapters and voice matching
│   │   ├── storage.js             # Safe LocalStorage and backup validation
│   │   └── translations.js        # English, Hindi and Telugu UI/response strings
│   ├── utils/
│   │   ├── date.js                # Locale/date/time helpers
│   │   └── schedule.js            # Dose states, next reminder and history selectors
│   ├── App.jsx                    # Navigation, scheduler and reminder orchestration
│   ├── App.css                    # Complete responsive visual system
│   ├── index.css                  # Foundation and focus styles
│   └── main.jsx
├── Dockerfile
├── docker-compose.yml
├── nginx.conf
├── .dockerignore
├── .env.example
└── README.md
```

## Voice commands

English examples:

- “Remind me to take my medicine at 8 PM.”
- “Remind me to take my morning prescription at 8:30 AM.”
- “What medicines do I have today?”
- “I have taken my medicine.”
- “What is my next reminder?”
- “What time is it?”

Hindi and Telugu examples are provided on the voice screen after selecting that language. Recognition and voice synthesis depend on installed browser voices and browser implementation. Chrome/Edge generally provide the broadest recognition support; Firefox users can use the fully functional typed command interface. Some recognition implementations use a browser vendor service and require internet access. Typed commands and all non-speech features work without an API key.

If a matching Hindi/Telugu synthesis voice is unavailable, Aivana shows the written response and an explicit voice-availability notice; it does not claim that speech succeeded.

## Reminder and history rules

1. The scheduler checks every 15 seconds and immediately after startup/returning to the tab.
2. A dose is alertable from its scheduled local time through a 60-minute confirmation window.
3. `medicineId:localDate` alert keys are persisted, so reloads do not replay an already fired alert.
4. A dose unresolved after 60 minutes is recorded as missed when detectable. The scheduler examines the current and previous six days, but never creates events for calendar dates before the medicine was added. A same-day time entered in the past is evaluated immediately.
5. Confirming a missed dose converts it to taken and preserves `wasLate` plus the actual confirmation timestamp.
6. Dismissing a reminder leaves it pending and does not fire a duplicate alert.
7. Paused medicines do not alert or appear as upcoming. Past history is retained after pause or deletion.

**Important:** browser reminders only run while Aivana is open. Device sleep, battery saver, browser throttling, notification settings and installed voices can affect alerts. Aivana is not a substitute for a pharmacy alarm, clinical service, doctor or caregiver.

## Data and privacy

LocalStorage key: `aivana.companion.v1`.

The first visit includes two clearly labelled starter examples so the interface is demonstrable immediately. Edit or delete them to match an existing prescription. Resetting data produces an empty schedule. No analytics, remote database, SMS provider, WhatsApp integration or emergency-service integration is present.

The family preview button creates a local, simulated event. “Open phone app” uses a normal `tel:` link and requires the user to complete any call themselves.

## Verification and manual test script

Production compilation can be checked with `npm run build`. For a hackathon demonstration, verify the complete workflow in a browser:

1. **Persistence:** reload; confirm language, text size, medicines and settings remain.
2. **Add/edit/delete:** add “Morning prescription” at 8:30 AM; reload; edit to 8:45 AM; pause/resume; delete; confirm its prior history remains.
3. **Voice/typed parity:** type each command above, then try the same commands with the microphone where supported. Deny microphone permission and verify the typed fallback remains usable.
4. **Confirmation:** use “I have taken my medicine”; verify the exact name and actual time appear in History and family status.
5. **Due reminder:** add a uniquely named test medicine one minute in the future. Keep the app open. Verify one on-screen reminder, one spoken response where a matching voice exists, and optional system notification. Dismiss and confirm no duplicate fires.
6. **Missed/late confirmation:** set a test reminder in the past only if it was previously scheduled; otherwise allow the confirmation window to elapse. Verify missed detection, then late-confirm it and inspect `wasLate` in an exported backup.
7. **History filters:** switch All, Completed, Pending and Missed; verify counts and timestamps update after every confirmation.
8. **Family simulation:** add a contact, create/copy a simulated update, and verify no UI claims a message was sent. Use the phone link only on a device with a telephone app.
9. **Daily assistance:** add/edit/delete an appointment and activity; mark the activity done, reload, and verify today's completion persists.
10. **Backup:** export JSON, change data, import the backup and verify restoration. Invalid JSON must produce an error and leave current data intact.
11. **Responsive/navigation:** test mobile bottom navigation, desktop navigation, browser Back/Forward hash navigation, keyboard focus, reduced motion, and all three text sizes.
12. **Docker:** run `docker compose up --build`, open port 3000, and inspect the health check with `docker compose ps`.

## GitHub upload

From the project directory:

```bash
git init
git add .
git commit -m "Build Aivana multilingual voice companion"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/aivana.git
git push -u origin main
```

Create an empty public repository named `aivana` on GitHub first, or use GitHub's repository creation flow. Do not commit `.env`, `node_modules`, `dist`, or personal medical data/backups.

## Known limitations

- Web Speech recognition is not standardized consistently across browsers and may require network access.
- Available spoken voices depend on the operating system/browser; language selection cannot install a voice.
- There is no background service worker, push server or remote family synchronization. Alerts require the app to be open.
- Intent detection is deliberately rule-based and handles common phrasing, not open-ended medical conversation.
- Simulated family events are local previews only. No remote notification is sent.
