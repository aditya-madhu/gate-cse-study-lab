# GATE CSE Study Lab

An interactive, dependency-free static practice website containing the same 690 selected PYQs from the 13 existing study guides. No additional questions or newly written solutions are included in this migration.

## Features

- MCQ, MSQ and numerical answer checking with instant feedback and explanations.
- Subject, topic, subtopic and status filters, practice sessions, revision and Practice Until Correct.
- Separate latest result and full historical attempt log, including marks and approximate elapsed time.
- Bookmarks, review flags, notes, dark/light theme, and JSON backup/restore.
- LocalStorage progress with the original storage key, stable question IDs and original backup format.
- Small question index at startup; subject explanations and individual question images load when needed.

## Run locally

This version uses separate JSON files and therefore needs an HTTP origin. Do not open `index.html` by double-clicking it. From the project folder, run:

```sh
python -m http.server 8000
```

On Windows, use `py -m http.server 8000` if that is how Python is installed. Visit <http://localhost:8000/>. No package installation or build step is required. Keep the original standalone HTML for fully offline, double-click use.

## Deploy on GitHub Pages

1. Create an empty repository named `gate-cse-study-lab` on GitHub. Use a public repository if your plan requires it for Pages, and only publish material you have permission to redistribute.
2. Extract the ZIP and open a terminal inside the folder containing `index.html` (not its parent).
3. Run the commands below, replacing `YOUR_USERNAME` with your GitHub username. If Git prompts for credentials, authenticate through GitHub or Git Credential Manager.

```sh
git init
git add .
git commit -m "Deploy GATE CSE Study Lab"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/gate-cse-study-lab.git
git push -u origin main
```

4. In the repository, go to **Settings → Pages**. Select **Deploy from a branch**, branch **main**, folder **/ (root)**, and save.
5. After the deployment succeeds, open `https://YOUR_USERNAME.github.io/gate-cse-study-lab/` (or the URL shown in Pages settings).

Use Git or GitHub Desktop rather than individually uploading the hundreds of question images through the website. The `.nojekyll` file enables direct static serving. All runtime resource paths are relative, so a repository subpath works without configuration.

## Migrate existing progress

1. Open the original standalone Study Lab in the browser where you have solved questions.
2. Go to **Backup & settings → Export progress JSON**.
3. Open the hosted Study Lab, then choose **Restore progress JSON** and select the exported file.
4. Confirm that attempts, notes, bookmarks and review flags are present.

LocalStorage is scoped to the website origin and browser profile; existing local-file progress will not migrate automatically. Restoring replaces current progress, so back up the hosted record first if it already has attempts. No cloud sync or login is implemented. Do not commit personal backup JSON files to the repository.

## Project structure

```text
gate-cse-study-lab/
├── index.html
├── .nojekyll
├── .gitignore
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── app.js                 # bootstrap
│   ├── data-loader.js         # index + lazy subject data
│   ├── storage.js             # progress, history, scoring statistics
│   ├── dashboard.js           # dashboard and subject breakdown
│   ├── quiz.js                # filters, quiz, feedback, revision
│   ├── history-settings.js    # history and backup/restore
│   └── navigation.js          # event handlers and startup
├── data/
│   ├── index.json             # question metadata, answer keys, image paths
│   └── [13 subject JSON files] # explanations and theory keyed by stable ID
└── assets/questions/
    └── [13 subject folders]   # 737 original WebP images
```

The data index contains all question metadata for global progress and filtering. Subject explanations load the first time a question from that subject is opened, and images are requested as the question is displayed. The hosted version needs network access to retrieve uncached files; it is not a service-worker offline app.

## Verification and content limitations

All 690 reconstructed data records and 737 image byte streams were compared to the original standalone HTML. They match exactly. JavaScript syntax was checked. Browser tests with simulated HTTP asset delivery and LocalStorage passed lazy loading, all subject data loads, answer-key self-checks, repeat attempts, flags and notes, Practice Until Correct, history preservation and JSON export/restore. The sandbox blocked direct HTTP browser navigation, so a live GitHub Pages deployment and real-origin persistence were not tested here.

This project preserves the original collection: 210 worked PYQ explanations and 480 concept-based explanations with discussion links where available. Source answer keys were retained and not independently mathematically reverified. The question data and answers are downloadable client-side; this is a self-study tool, not a secure exam platform. Check the rights and redistribution terms for the original source material before making the repository public.

## GATE Overflow discussion links update

All 690 question records now contain a direct discussion URL verified against the hyperlink in the corresponding source PDF question header. The 150 missing URLs in TOC, Algorithms and Compiler Design were recovered; the other 540 were retained. Each question shows an **Open solution on GATE Overflow** link before answering and in the feedback section, opening a separate browser tab. Internet is required for external discussions. Links were matched to the source annotations, not live-tested against the external website. IDs, answers, solutions, question images and progress storage remain unchanged.

## Firebase cloud synchronization

See [FIREBASE_SETUP.md](FIREBASE_SETUP.md) for setup, migration, testing, and limitations. The Firebase edition retains all original question data and links.

## Study workspace improvements

Use **Hide sidebar** in the header and **Hide navigator** during practice for a wider question view. These layout preferences are saved on the device. The **Bookmarks** page groups existing saved questions by subject and supports topic filtering and starting a practice session. The small **ChatGPT** button opens a contextual help panel. It prepares the public question image URLs, GATE Overflow URL, answer key and available solution/theory; it does not send personal notes, account details or attempts. Open ChatGPT launches a separate window/tab with best-effort prompt prefill and clipboard fallback; an embedded live chat would require a secure backend and separate integration. Image links may require manual attachment if ChatGPT cannot retrieve them. No API key or paid API is used.

## GATE 2027 preparation plan

The countdown below cloud status initially targets 6 February 2027 (the earliest announced GATE examination date, not a confirmed CS date), at midnight IST. Select your own date from the six announced examination days when known. The four manual subject milestones (Notes revise, PYQ, Test, Revise 2) and selected exam date are saved locally, included in JSON backups, and synced individually to the signed-in account. Older backups lacking milestone fields do not overwrite existing cloud milestones. No question IDs or answer data are changed.

## Focus Mode

Focus Mode defaults to on; switch it off in the header or Focus settings. When the page becomes hidden for at least two seconds and is then visible again, it displays a dismissible motivational reminder with the current exam countdown, time away and daily departure count. Daily counts reset at midnight IST and stay local to this browser; only completed absences are counted. Intentional ChatGPT, GATE Overflow, question image and Google sign-in exits have a one-use exemption for a visibility change within 12 seconds. This cannot identify the destination tab or detect subsequent tab changes while the study page remains hidden. Optional notification permission is requested only by explicit user action; after five seconds away, a notification is attempted on supporting desktop browsers. Mobile browsers and OS restrictions may prevent background notifications. No service worker, tracking service, extra Firebase permissions or cloud records are used for focus statistics. The popup does not block switching tabs, and can always be disabled or dismissed. Preview and reset counters from Focus settings.

## Question stopwatch

The sticky practice toolbar shows an automatic stopwatch for each new question. It begins at 00:00 when the question is rendered, keeps running through bookmark/review edits, pauses when the tab is hidden or another Study Lab view is opened, and freezes on answer submission. Each new question, navigator jump to a different question, and retry resets it. Amber after 2 minutes and red after 3 minutes are non-blocking pacing cues. Submitted attempt times use the same whole-second stopwatch value and retain the existing Firebase/backup schema. Unsubmitted elapsed time is session-local and resets on full reload or account change.

## Split workspace dashboard

The dashboard prioritizes practice and the complete 13-subject checklist on the left, with the live exam countdown, accuracy and focus tools on the right. Account, sign-in/out, sync and export controls are available from the Account dropdown. Exam date controls are in the countdown card's expandable settings. Detailed performance expands to show the original aggregate statistics, historical performance and complete subject metrics. On narrower screens the rail becomes a responsive row above study actions; non-dashboard pages keep compact exam and focus tools below the main content. No progress schema, Firebase rules, question data or stopwatch logic changed.

## Daily question activity

The dashboard includes a daily goal ring, chronological bar chart and period metrics based on the existing saved attempt history, grouped by Indian Standard Time. Choose Today, last 7/30/90 days or all time, filter by subject and switch between daily unique questions (last result per day) and all submitted attempts. The automatic daily goal is ceil(unattempted questions / (whole days left − x)), based on the selected exam date and all subjects. Revision days (x) default to 20 and can be adjusted from 0–365 in Backup & settings → Daily target settings. The formula preview is shown only in settings; the dashboard retains the goal ring and activity chart. The revision-days preference is included in backups and synchronized through the existing Firebase progress collection; older backups without the preference do not overwrite it. When the revision window is reached and questions remain, the denominator is clamped to one for a catch-up target; after the exam target date, the goal is zero. The ring counts questions first attempted today, not retries, independent of the chart filters. The goal is derived from existing synchronized records and exam date; legacy manual goals are ignored, not deleted. No separate activity records or new rules are required. Zero-activity days are included in period averages. Study streak counts consecutive active dates through today or yesterday if today has no activity. Existing history remains unchanged.

## Weak topic identification

The dashboard ranks topics within each subject using latest-answer error rate (65%), the share of distinct attempted questions with two or more incorrect attempts (20%), and the share of latest timed answers taking at least 180 seconds (15%). Scores are multiplied by n/(n+2) to temper small samples, where n is distinct attempted questions. Fewer than three questions is labeled an early signal; topics with no attempts remain unassessed. Missing times do not count as slow. The five highest-ranked topics are shown with accuracy, attempt coverage, repeated mistakes and mean latest recorded time. Filter by subject and select 5, 10, 15, 20 or 30 questions (default 15). Practice weakest topics starts an ordinary saved practice session of up to the chosen size, prioritizing currently incorrect, then unattempted, then slow/repeatedly missed or review-marked correct questions within those topics. No duplicate questions or unrelated filler are added. The existing replacement confirmation protects active sessions. Analysis is derived from synchronized attempt records; no new cloud collection or permission is required. No existing history is changed.

## Extended study workspace

Categorized sidebar pages separate forecast, weak topics, formula/notes, mistake notebook, mock tests and calculator from the dashboard. The forecast uses first-ever question attempts over a 7/14/30-day window and the existing exam date/revision buffer. Notes support titles, subject/topic, types, tags, favourites, plain-text formulas/LaTeX source, explanation, editing, deletion and linked questions; formula source is preserved as text (no rich equation renderer or image upload in this initial version). Mistake categories are attached to individual incorrect attempts, and filtered practice uses the existing session system. Notebook records, mistake classifications and mock drafts/results use individual records in the existing private Firebase progress collection and are included in JSON backups. Note deletion uses a tombstone; conflict resolution uses the latest client update timestamp. Full simulations use 65 source-mark-tagged PYQs (30 one-mark and 35 two-mark, including 15 GA marks), 180 minutes and existing MCQ/MSQ/NAT scoring. Sectional mocks select 10/20/30 tagged questions, subject to availability. Mock results remain separate from normal progress, countdowns use wall-clock time, and solutions are shown only after submission in the UI; the client-side bank is not a secure proctored exam. The scientific calculator supports expression parsing without eval, degrees/radians, trig, logs, powers, roots, factorials and memory; it is a practice simulator, not an exact official calculator replica. No new Firestore rules or paid service are required under the existing per-user progress rules.

## Original TCS iON calculator and official GATE 2027 mock links

The GATE calculator sidebar page and existing calculator buttons in practice and timed mock sessions offer the original TCS iON scientific calculator at https://www.tcsion.com/OnlineAssessment/ScientificCalculator/Calculator.html. It opens in a compact popup (browser-dependent) with a direct new-tab link and the local scientific calculator as a fallback. Third-party iframe permissions could not be verified, so no embedding or copying of the TCS implementation is attempted. The built-in calculator works without network access once Study Lab is loaded. The Focus Mode smart exceptions recognize intentional openings of the exact calculator URL and official mock directory, without inspecting other tabs. The Mock Tests page links to the CS-1 and CS-2 rows on https://gate2027.iitm.ac.in/mock_test_links using browser text fragments; choose the corresponding Click here link on that page. Individual destination URLs could not be retrieved and have not been guessed. Official demos are external and unscored; existing local simulations and Firebase progress are unchanged.

## Strict fullscreen Focus Mode

By default, starting or resuming a regular practice session or local timed mock requests native browser fullscreen on the initiating click. Returning to setup, navigating away, finishing a session or disabling Focus Mode exits app-owned fullscreen quietly. Esc or unexpected fullscreen exits during active study show the existing motivational countdown dialog; fullscreen and visibility events are coalesced into one reminder. After an intentional external study link, the user may click Enter fullscreen to resume; browsers cannot be forced to re-enter automatically. ChatGPT, GATE Overflow and TCS calculator exceptions are separately configurable under Focus settings, in addition to the master smart exceptions, tab reminder, fullscreen exit reminder, automatic practice/mock fullscreen and notifications. Exceptions are best-effort, one intentional departure with a short event-order grace window, not monitoring other tabs. Focus settings/counters stay device-local; practice attempts and mock timers retain their existing behaviour and Firebase schema. Unsupported or declined fullscreen leaves practice usable. No keyboard trapping or prevention of browser exit is attempted.

## Subject-wise Tasks

Open **Workspace → Tasks**. No tasks or important points are preloaded. The default view shows all manually added tasks grouped by subject; filter to one of the 13 subjects and add a task with optional important points. Check off completed tasks, edit them or delete them. Tasks are saved locally and synchronize under the signed-in account's existing `users/{uid}/progress/tasks_<id>` documents (kind `tasks`, document ID prefix `tasks_`). Deleted tasks retain a small timestamped tombstone so old backups do not resurrect them. JSON backups include tasks; signed-in restore merges them by ID and most recent edit timestamp, while guest restore replaces local data. Older backups without tasks are supported. No existing question data, Firebase rules or Android files are changed.
