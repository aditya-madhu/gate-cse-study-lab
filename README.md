<div align="center">

<img src="assets/branding/gate-cap.svg" alt="GATE Study Lab graduation cap logo" width="88">

# GATE CSE Study Lab

### Prepare. Practise. Perform.

A personal GATE CSE preparation workspace — combining curated previous-year questions, intelligent revision, daily performance analytics, study planning and native Android home-screen widgets.

[![Live website](https://img.shields.io/badge/Live%20website-Open%20Study%20Lab-175DBA?style=for-the-badge)](https://aditya-madhu.github.io/gate-cse-study-lab/)
[![Android builds](https://img.shields.io/badge/Android-APK%20builds-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://github.com/aditya-madhu/gate-cse-study-lab/actions/workflows/android-companion.yml)

![HTML](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase-DD2C00?logo=firebase&logoColor=white)
![Kotlin](https://img.shields.io/badge/Kotlin-7F52FF?logo=kotlin&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222?logo=github&logoColor=white)

| Selected PYQs | Subjects | Question images | Android widgets |
| :---: | :---: | :---: | :---: |
| **690** | **13** | **737** | **16** |

</div>

---

## Overview

GATE CSE Study Lab started as a browser-based PYQ tracker and has grown into an integrated preparation environment. Instead of switching between question PDFs, separate to-do lists, spreadsheets and revision tools, students can practise, review mistakes, plan their study schedule and monitor their progress from one workspace.

The website runs directly in the browser without a web build step. Google sign-in and Firebase synchronize supported study data between devices, while a native Android companion makes key progress metrics available on the home screen.

**[Launch GATE CSE Study Lab →](https://aditya-madhu.github.io/gate-cse-study-lab/)**

## Contents

- [Study workflow](#study-workflow)
- [Feature overview](#feature-overview)
- [Question collection](#question-collection)
- [Accuracy insights](#accuracy-insights)
- [Revision and study planning](#revision-and-study-planning)
- [Focus and examination tools](#focus-and-examination-tools)
- [Android companion](#android-companion)
- [Architecture and synchronization](#architecture-and-synchronization)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Verification and limitations](#verification-and-limitations)

## Study workflow

```mermaid
flowchart LR
    A["Plan study"] --> B["Practise PYQs"]
    B --> C["Submit & review"]
    C --> D["Track accuracy"]
    D --> E["Identify weak topics"]
    E --> F["Targeted revision"]
    F --> B
    C --> G["Notes & mistakes"]
    G --> A
```

## Feature overview

| Workspace | What it offers |
| --- | --- |
| Dashboard | Preparation coverage, latest-answer accuracy, countdown, subject milestones and daily activity |
| Practice | Subject/topic/subtopic filtering, MCQ/MSQ/NAT answer checking, feedback, stopwatch and saved sessions |
| Tasks | User-created subject-wise checklists, optional important points, editing and completion tracking |
| Accuracy insights | Historical daily trends, weighted rolling accuracy, calendar heatmap and subject comparison |
| Preparation forecast | Compare current first-time practice pace against the exam target and revision buffer |
| Revision | Historical mistakes, current incorrect questions, bookmarks, review flags and combined revision |
| Weak topics | Adaptive topic ranking using errors, repeated mistakes and elapsed time |
| Mistake notebook | Classify individual incorrect attempts and practise related questions |
| Bookmarks | Subject- and topic-based saved-question revision |
| Mock tests | Timed full and sectional simulations with separate results and official demo links |
| GATE calculator | Original TCS iON calculator access and a local scientific fallback |
| Subjects | Syllabus breakdown and subject-level progress |
| Formula & notes | Personal searchable revision notebook with formulas, tags and linked questions |
| Attempt history | Complete submission history, results and recorded practice times |
| Backup & settings | JSON export/restore, revision-buffer settings, theme and focus controls |

The interface supports both light and dark themes, responsive layouts, collapsible navigation and a consistent graduation-cap brand icon.

## Question collection

The question bank preserves the original 13 study guides, including source answer keys, diagrams and question IDs.

| Subject | Questions | Distribution |
| --- | ---: | --- |
| Theory of Computation | 50 | ▰▰▰▰▰ |
| Algorithms | 50 | ▰▰▰▰▰ |
| Compiler Design | 50 | ▰▰▰▰▰ |
| Data Structures | 50 | ▰▰▰▰▰ |
| C Programming | 50 | ▰▰▰▰▰ |
| Computer Organization & Architecture | 50 | ▰▰▰▰▰ |
| Computer Networks | 50 | ▰▰▰▰▰ |
| Database Management Systems | 50 | ▰▰▰▰▰ |
| Digital Logic | 50 | ▰▰▰▰▰ |
| Operating Systems | 50 | ▰▰▰▰▰ |
| Discrete Mathematics | 80 | ▰▰▰▰▰▰▰▰ |
| Engineering Mathematics | 60 | ▰▰▰▰▰▰ |
| General Aptitude | 50 | ▰▰▰▰▰ |
| **Total** | **690** | |

*Each block represents ten questions. Counts are derived from the repository's question index.*

### Question formats

```mermaid
pie showData
    title Question bank by format
    "MCQ — Single correct" : 356
    "NAT — Numerical answer" : 215
    "MSQ — Multiple correct" : 119
```

| Learning resource | Count |
| --- | ---: |
| Worked explanations | 210 |
| Concept-based explanations | 480 |
| GATE Overflow discussion links | 690 |
| Original question images | 737 |

Question metadata loads at startup; subject explanations and question images load as needed. GATE Overflow discussions provide access to external solutions and community explanations.

## Accuracy insights

Open **Workspace → Accuracy insights** to see whether answer accuracy is improving over time. Analytics are derived from historical submitted answers, not from manually entered scores.

### Daily and rolling accuracy

Daily accuracy measures correct submissions on a particular day:

```text
Daily accuracy (%) = Correct submissions on that day / Total submissions on that day × 100
```

The seven-day rolling measure uses the total correct submissions divided by the total submissions across the trailing seven calendar days. It is weighted by question volume rather than averaging seven percentages equally.

```mermaid
xychart-beta
    title "Illustrative daily accuracy trend"
    x-axis ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"]
    y-axis "Accuracy (%)" 0 --> 100
    line [55, 65, 75, 60, 80, 85, 85]
    line [55, 60, 65, 63.75, 67, 70, 72.14]
```

*Illustrative data only: 20 submissions per day, no earlier attempts. The first line represents daily accuracy; the second represents the trailing weighted trend. The application displays the actual user's results.*

| Analytics tool | Purpose |
| --- | --- |
| Daily line chart | Observe day-to-day performance |
| Rolling accuracy | Smooth short-term fluctuations |
| Correct/incorrect stacked bars | Compare accuracy with submission volume |
| Calendar heatmap | Spot strong, weak and inactive days |
| Subject comparison | Identify weaker subjects |
| Highest and lowest daily accuracy | Review performance extremes |
| Week-over-week comparison | Compare weighted accuracy in adjacent seven-day windows |
| Daily history | Inspect exact submissions, unique questions, correct/incorrect counts and accuracy |

### Counting methods

| Mode | Definition |
| --- | --- |
| All attempts | Every submitted answer, including retries |
| First-ever attempt | Earliest historical submission for each question |
| First attempt each day | Earliest submission for each question on each IST calendar day |

Select all subjects or one subject, and choose the last 7, 30 or 90 days, all time or a custom date range. Click chart points and heatmap cells for daily details.

Days without submissions show no accuracy, rather than an artificial 0%. Correcting an old question does not rewrite the result of a historical submission. All day boundaries use Indian Standard Time (UTC+05:30). Mock results are maintained separately from ordinary practice history.

## Revision and study planning

### Revise Super 1500 questions

Open **Question Bank**, expand **Super 1500** and select a subject. To revisit saved questions, use **Bookmarks** inside Question Bank. The main Practice bookmarks use a separate collection.

For a mixed session, select multiple subjects in the revision controls, choose the question count and enable **Shuffle all selected questions together**. The app shuffles the combined pool before taking the requested number. A short session can therefore contain more questions from one subject than another.

Check **Daily study activity** inside Question Bank for these attempts. The main dashboard tracks the Practice collection separately.

### Targeted revision

| Revision option | Questions included |
| --- | --- |
| Previously incorrect | Questions answered incorrectly at least once |
| Never attempted | Questions with no submissions |
| Bookmarks | Questions manually saved |
| Marked for review | Questions manually flagged |
| Correctly solved | Questions with a correct latest result |
| Repeatedly wrong | Questions with at least two incorrect submissions |
| Practice Until Correct | Current incorrect questions until answered correctly |
| Combined revision | Current incorrect **or** bookmarked **or** marked for review, without duplicates |

Apply the subject filter to narrow any revision scope. Full attempt history is preserved when a later answer is correct.

### Subject-wise tasks

- Start with an empty checklist — no automatically generated tasks or notes.
- View all subjects by default, or filter to a specific subject.
- Create, edit, complete, reopen and delete study tasks.
- Attach optional important points, reminders and formulas.
- Keep total, completed and pending counts; synchronize supported task data through Firebase.

### Adaptive weak topics and mistake notebook

Weak-topic ranking combines latest-answer error rate (65%), repeated errors (20%) and slow latest answers (15%), with small-sample adjustment. The app prioritizes practice candidates within weak topics instead of adding unrelated filler.

Classify mistakes into concept gaps, calculation errors, forgotten formulas, misread questions, time pressure, guesses and other reasons. Use the formula/notes library to store personalized concepts, shortcuts, plain-text formulas and linked questions.

### Exam countdown and daily goal

Choose your exam target date and set the number of days to reserve for revision. The initial countdown target is 6 February 2027, not a confirmed personal CSE examination slot.

```text
Automatic daily target = ceil(Remaining unattempted PYQs / max(1, Days left − Revision days))
```

The target becomes zero at the exam target date or when all questions have been attempted. The revision buffer defaults to 20 days. The daily goal counts first-ever attempted questions, so retries do not reduce the remaining bank.

Track four manual study milestones for each subject: Notes revise, PYQ, Test and Revise 2.

## Focus and examination tools

| Tool | Description |
| --- | --- |
| Focus Mode | Configurable departure reminders, optional notifications, local daily distraction counts |
| Strict fullscreen | Optional fullscreen during practice and local mocks, with motivational reminders on unexpected exit |
| Smart study exceptions | Intentional study links such as ChatGPT, GATE Overflow and calculator can be exempted |
| Question stopwatch | Starts with a question, pauses when leaving practice or hiding the tab, freezes on submission |
| Pacing cues | Amber after 2 minutes, red after 3 minutes; no forced time limit |
| Contextual ChatGPT help | Generates a question-specific prompt and opens ChatGPT; no API key or embedded chat |
| Local mock tests | 65-question, 180-minute full simulations and configurable sectional practice from mark-tagged PYQs |
| Official mock links | Access official CS mock demonstrations externally |
| Scientific calculator | TCS iON original calculator link and local fallback with trigonometry, logarithms, powers and memory |

Focus statistics remain browser-local. Browser restrictions can affect fullscreen and notifications; the app cannot prevent a user leaving the tab. The ChatGPT helper shares question context, not the user's personal attempt history or notes.

## Android companion

A native Kotlin application for Android 8.0 and later, using RemoteViews rather than a website wrapper. Sign in with the same Google account used on the website to display synchronized progress.

### 16 home-screen widgets

| Original widgets | Premium widgets |
| --- | --- |
| Dashboard | Exam countdown |
| Daily progress | Today's goal |
| Countdown | Subject mastery |
| Subject progress | Study activity |
| | Syllabus progress |
| | Weekly performance |
| | Daily focus |
| | Preparation forecast |
| | Study dashboard |
| | Daily study planner |
| | Exam readiness |
| | Study calendar |

Premium widgets include resizable layouts, per-widget theme and accent choices, chart detail views and configurable activity history. Background refresh is requested every 15 minutes through WorkManager; actual timing depends on Android, network and battery policies. Offline summaries may be stale.

**Get the APK:** open the [Android companion build workflow](https://github.com/aditya-madhu/gate-cse-study-lab/actions/workflows/android-companion.yml), choose an appropriate successful run, and download its `gate-study-lab-android-apk` artifact if available. Extract the APK and install only a trusted build.

A configured build requires the correct Firebase Android client, signing fingerprints and persistent signing key. A build without these secrets may be setup-only. The app reads the existing progress collection; it does not write study progress back to Firestore. This companion focuses on progress monitoring, not the full web practice interface.

See the [Android companion guide](android-companion/README.md) for Firebase setup, APK installation, widget customization and local development.

## Architecture and synchronization

```mermaid
flowchart TB
    subgraph WEB["Web application — GitHub Pages"]
        UI["HTML / CSS / JavaScript"]
        Bank["JSON question bank + WebP images"]
        Analytics["Revision, planning & analytics"]
        Local["LocalStorage + pending outbox"]
        UI --> Bank
        UI --> Analytics
        Analytics --> Local
    end
    Auth["Google authentication"]
    Cloud[("Cloud Firestore\nusers / UID / progress")]
    Android["Native Android companion"]
    Widgets["16 home-screen widgets"]
    UI --> Auth
    Auth --> Cloud
    Local <-->|"Account-scoped sync"| Cloud
    Android --> Auth
    Cloud -->|"Read-only summaries"| Android
    Android --> Widgets
```

### Technology stack

| Layer | Technology |
| --- | --- |
| Web frontend | HTML5, CSS3, vanilla JavaScript |
| Visualization | Local SVG charts, progress indicators, calendar heatmaps |
| Content | JSON question metadata, subject resources, WebP images |
| Browser persistence | LocalStorage and JSON backups |
| Authentication | Firebase Authentication, Google sign-in |
| Cloud database | Cloud Firestore |
| Hosting | GitHub Pages |
| Android | Kotlin, Android RemoteViews, Credential Manager |
| Background refresh | Android WorkManager |
| Android build | Gradle, JDK 17, Android SDK 35, GitHub Actions |

### Data and privacy

- Guest data remains separate from signed-in account data. Import guest progress explicitly when prompted.
- Firestore rules restrict progress access to the authenticated owner's UID.
- Each historical attempt has its own ID. Notes, flags, tasks and other supported records synchronize independently.
- Pending writes remain locally queued when offline and retry when connectivity returns, provided local storage is intact.
- Analytics are calculated from existing attempt data; no extra cloud analytics collection is required.
- Export regular JSON backups. In guest mode restore replaces local data; signed-in restore merges historical attempts and supported records. Do not commit personal backups, signing keys or private credentials.
- Concurrent edits can conflict. Browser-local focus preferences and statistics are not synchronized.

See [Firebase setup](FIREBASE_SETUP.md) and [Firestore security rules](firestore.rules).

## Getting started

### Use online

1. Open the [live Study Lab](https://aditya-madhu.github.io/gate-cse-study-lab/).
2. Sign in with Google if you want supported data synchronized across devices, or continue as a guest.
3. Select **Practice** to start a subject-wise session.
4. Use **Tasks**, **Revision** and **Accuracy insights** to plan and evaluate your progress.
5. Export a JSON backup from **Backup & settings** periodically.

### Run locally

Clone the repository:

```bash
git clone https://github.com/aditya-madhu/gate-cse-study-lab.git
cd gate-cse-study-lab
python -m http.server 8000
```

Open [http://localhost:8000/](http://localhost:8000/). On Windows, use `py -m http.server 8000` if needed. No npm installation or web compilation is required.

Do not open `index.html` directly as a local file: the application fetches separate JSON resources. For cloud sign-in from a new origin, configure authorized domains and the appropriate Firebase project.

### Deploy a fork

Enable GitHub Pages in **Settings → Pages**, select your deployment branch and root directory, and configure Firebase Authentication and Firestore for the intended project/domain. The repository uses relative resource paths and includes `.nojekyll`.

After updating the site, check the Pages workflow and hard-refresh the browser (Ctrl+Shift+R on Windows) if old assets appear. Do not clear local storage just to refresh the interface.

## Project structure

```text
gate-cse-study-lab/
├── index.html
├── manifest.webmanifest
├── firestore.rules
├── FIREBASE_SETUP.md
├── css/
│   ├── style.css
│   └── accuracy.css
├── js/
│   ├── app.js                # Ordered application bootstrap
│   ├── data-loader.js        # Question index and lazy subject data
│   ├── storage.js            # State, validation, statistics
│   ├── dashboard.js          # Main workspace and navigation routing
│   ├── quiz.js               # Practice, answer checking, revision
│   ├── tasks.js              # Subject-wise checklists
│   ├── accuracy-math.js      # Historical analytics calculations
│   ├── accuracy-charts.js    # Local SVG charts and calendar
│   ├── accuracy.js           # Accuracy insights interface
│   ├── daily-activity.js     # Activity and daily goal
│   ├── weak-topics.js        # Adaptive revision
│   ├── advanced-study.js     # Forecast, notes and mistakes
│   ├── study-plan.js         # Exam countdown and milestones
│   ├── focus-mode.js         # Focus reminders and fullscreen
│   ├── mock-tests.js         # Timed simulations
│   ├── calculator.js         # Calculator access and fallback
│   ├── study-tools.js        # Study interface and ChatGPT helper
│   ├── history-settings.js   # History, backup and preferences
│   ├── cloud-sync.js         # Authentication and synchronization
│   └── navigation.js
├── data/                     # Index and 13 subject JSON files
├── assets/
│   ├── branding/             # Graduation-cap SVG
│   └── questions/            # 737 original WebP question images
├── android-companion/        # Native Android source and tests
└── .github/workflows/
    └── android-companion.yml  # APK build and validation
```

## Verification and limitations

- Repository counts: 690 question records, 737 unique image references, 13 subjects, 690 discussion URLs and 16 Android widgets.
- Accuracy calculations have been checked for IST day boundaries, duplicate submissions, chronological first attempts, filtering, weighted rolling windows, invalid ranges and inactive days.
- The Android workflow runs unit tests and builds a debug APK; real-device Google sign-in, widgets and background refresh should be verified on the intended device.
- The original source answer keys and explanations are retained; they have not all been independently re-solved or verified. Discussion links were matched to source annotations, not individually live-tested.
- The web version needs a connection for uncached content, external resources and first-time sign-in. It is not a fully offline service-worker application.
- The calculator fallback is a practice simulator, not a guaranteed exact replica of the official exam calculator.
- Question data and answers are client-side. Mock tests are self-study simulations, not a secure or proctored exam system.
- SVG browser and shortcut icon support varies by platform. This is an independent study project, not an official GATE examination service.

## Acknowledgements

The learning collection preserves the original study-guide materials and links to [GATE Overflow](https://gateoverflow.in/) for community discussion. Official exam information and mock demonstrations are linked through the [GATE 2027 website](https://gate2027.iitm.ac.in/).

Respect the rights and redistribution terms of all source question materials before redistributing or publishing a copy.

---

<div align="center">

**Make every study session count.**

[Open Study Lab](https://aditya-madhu.github.io/gate-cse-study-lab/) · [Android companion](android-companion/README.md) · [Report an issue](https://github.com/aditya-madhu/gate-cse-study-lab/issues)

</div>
