<div align="center">

<img src="assets/branding/gate-cap.svg" width="68" alt="GATE Study Lab">

# GATE CSE Study Lab

**Practise GATE questions, spot weak topics and turn mistakes into a revision plan.**

**[Open the live Study Lab ↗](https://aditya-madhu.github.io/gate-cse-study-lab/)** · [Run locally](#run-locally) · [Android widgets](#android-companion) · [Architecture](#architecture-and-synchronization)

**690 previous-year questions** across 13 subjects · **535 Super 1500 questions** across 5 subjects · **130 AIMT questions**

</div>

[![Study Lab’s DBMS session builder with Relational algebra selected, seven matches and five questions to practise in shuffled order](docs/screenshots/dbms-session.jpg)](https://aditya-madhu.github.io/gate-cse-study-lab/)

## Study workflow

**Try a five-question DBMS session.** Start as a guest or sign in with Google to sync progress across devices.

1. Open **Question Bank → Super 1500** and select **Practice** beside **DBMS**.
2. Choose **03 · Relational algebra**, keep **All questions** and set **Order** to **Shuffle**.
3. Enter **5** under **Questions to practise**. The app finds seven matches. Select **Start practice · 5** to draw five of them.
4. Check your answers and bookmark anything worth revisiting. Return to **Question Bank → Bookmarks** to practise those questions again.

> [!TIP]
> For past GATE questions, start in **Practice**. Each collection keeps its own session, bookmarks, attempt history, mistake notebook, notes and daily activity. You can switch collections without replacing the other session.

## Question collection

| | Practice | Question Bank → Super 1500 |
| --- | --- | --- |
| Coverage | 690 selected GATE PYQs | 535 questions from five subject sets |
| Find questions by | Subject, topic, subtopic, year or ID | Subject, lecture, status, ID or question text |
| Answer formats | 356 MCQ · 119 MSQ · 215 NAT | 209 MCQ · 26 MSQ · 192 NAT · 58 self-check |
| Review | Question images, explanations and GATE Overflow links | Worked solutions and downloadable practice PDFs |
| Track activity | **Dashboard → Daily study activity** | **Question Bank → Daily study activity** |

### Question formats

Single-choice questions (MCQ) submit on selection. For multiple-select questions (MSQ), select all correct options before submitting. Numerical answers (NAT) support accepted ranges. For **Self-check**, enter your working, compare it with the reference solution and mark your own result.

<details>
<summary><strong>Browse the subject breakdown and source data</strong></summary>

| Practice subjects | Questions |
| --- | ---: |
| Theory of Computation, Algorithms, Compiler Design, Data Structures, C Programming | 50 each |
| Computer Organization & Architecture, Computer Networks, Database Management Systems, Digital Logic, Operating Systems, General Aptitude | 50 each |
| Discrete Mathematics | 80 |
| Engineering Mathematics | 60 |

The [Practice index](data/index.json) references 737 distinct question images and 690 discussion links. It labels 667 questions as having detailed worked solutions and 23 as having concept-based guidance.

| Super 1500 set | Questions |
| --- | ---: |
| [Computer Organization & Architecture](question-bank/super-1500/COA.json) | 175 |
| [Operating System](question-bank/super-1500/OS.json) | 117 |
| [Digital Electronics](question-bank/super-1500/DE.json) | 137 |
| [Database Management Systems](question-bank/super-1500/DBMS.json) | 87 |
| [Algorithms](question-bank/super-1500/ALG.json) | 19 |

**Super 1500** is the collection name. The [current folder](question-bank/super-1500/) contains the five sets above. **AIMT** includes GO Test 1 and GO Test 2, each with 65 questions and a 100-mark answer key. Use **Import GO test responses** in AIMT to record prior attempts. Omit unanswered questions. Imported results stay in the active progress store and sync when signed in.

</details>

## Revision and study planning

### Targeted revision

Choose **Revision** for Practice or use **Question Bank revision** inside the bank. Pick one or more subjects, set the session size and optionally select **Shuffle all selected questions together**. The app shuffles the combined pool before taking your requested number, so the subject split can vary.

```mermaid
flowchart TD
    A["Answer in Practice Until Correct"] --> B["Save the attempt and time"]
    B --> C{"Latest result"}
    C -->|Incorrect| D["Keep in the queue"]
    D -->|Retry| A
    C -->|Correct| E["Leave the retry queue"]
    B --> F["Keep the full attempt history"]
```

**Previously incorrect** keeps questions you have ever missed, even after a successful retry. **Practice Until Correct** cycles through current mistakes. **Combined revision** brings current mistakes, bookmarks and review flags together, with each question included once.

### Feature overview

| If you want to… | Open | What to do |
| --- | --- | --- |
| Decide what to revise | **Weak topics** | Rank Practice topics by recent results, repeat errors and slow answers. |
| Understand a mistake | **Mistake notebook** | Tag an incorrect attempt with a reason such as a concept gap, misread question or time pressure. |
| Keep a short reference | **Formula & notes** | Save searchable formulas, concepts and shortcuts linked to questions. |
| Plan the week | **Tasks** and **Dashboard** | Create subject checklists and track four manual milestones per subject. |
| Check your pace | **Preparation forecast** | Compare your recent rate of new PYQs with the pace needed before your revision break. |

#### Adaptive weak topics and mistake notebook

The [weak-topic ranking](js/weak-topics.js) weights the latest-answer error rate at **65%**, repeated errors at **20%** and slow timed answers at **15%**. It reduces the influence of small samples and marks topics with fewer than three attempted questions with **Early signal**. In the mistake notebook, record why you missed a question so you can review similar errors together.

### Accuracy insights

**Why can the dashboard say 100% while Accuracy insights says 50%?** Suppose you try one new PYQ twice on the same day. You miss it in two minutes, then solve it in 90 seconds.

| View | What you see | Why |
| --- | --- | --- |
| Dashboard accuracy | **100%** | Your latest answer is correct. |
| Accuracy insights · All attempts | **50%** | One of two submissions was correct. |
| Accuracy insights · First-ever attempt | **0%** | Your original answer was incorrect. |
| Time insights · All attempts | **1 min 45 s** | Both recorded times contribute to the mean. |
| Daily goal | **1 new question** | The retry adds no extra coverage. |

Accuracy and time charts use Practice submissions and Indian Standard Time (UTC+05:30). Filter by subject, date range and counting method, including the first attempt per question each day. Seven-day accuracy divides total correct answers by total submissions across the window. Days without attempts have no daily accuracy. Missing stopwatch values are excluded from time averages.

### Exam countdown and daily goal

Set the exam date in **Exam date & settings** and the revision buffer in **Backup & settings**. The defaults are 6 February 2027 and 20 revision days. Confirm your own exam slot. Each collection calculates its daily goal from the questions still unattempted at the start of the day and the remaining practice days.

## Focus and examination tools

![Full-length mock and configurable sectional test controls in Study Lab](docs/screenshots/mock-tests.jpg)

- **Mock tests** generate a 65-question, 100-mark, 180-minute paper or a shorter sectional test from PYQs with known marks. The full test includes 10 General Aptitude questions worth 15 marks. The timer continues if you leave. Mock scores stay separate from practice attempts.
- **Practice stopwatch** pauses when the question is hidden and stops on submission. Colour changes at two and three minutes are pacing cues. Focus reminders and fullscreen are optional.
- **GATE calculator** links to the external calculator and offers a local scientific fallback. **Ask ChatGPT** prepares question context for an external chat. Practice can prefill the prompt in a URL. Question Bank lets you copy the question manually.

## Getting started

### Use online

[Launch Study Lab](https://aditya-madhu.github.io/gate-cse-study-lab/) in a modern browser. Choose **Practice** for PYQs or **Question Bank** for the Super 1500 sets. Use **Account** to check sync status or export a backup.

### Run locally

Use Git, Python 3 and a modern browser. The web app needs no npm installation or compilation.

```sh
git clone https://github.com/aditya-madhu/gate-cse-study-lab.git
cd gate-cse-study-lab
python3 -m http.server 8000 --bind 127.0.0.1
```

On Windows PowerShell, use `py -3 -m http.server 8000 --bind 127.0.0.1` for the last command.

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). The dashboard should show **690 selected PYQs**. Try the [DBMS walkthrough](#study-workflow) to check the second collection. Opening `index.html` directly fails because the app fetches JSON over HTTP.

### Deploy a fork

Serve the repository root through **Settings → Pages**. For independent cloud sync, configure your own Firebase web client in [cloud-sync.js](js/cloud-sync.js), enable Google sign-in, authorize your host and deploy the [Firestore rules](firestore.rules) to your project. The [Firebase guide](FIREBASE_SETUP.md) describes the original deployment and cross-device checks.

## Architecture and synchronization

```mermaid
flowchart TD
    P["GitHub Pages or local server"] -->|Web app and question files| W["Browser workspace"]
    W <-->|Save and resume| L["Browser storage"]
    W <-->|Optional sync| S["Web sync and pending writes"]
    A["Firebase Authentication"] -->|Google sign-in| S
    S <-->|Per-user records| F["Cloud Firestore"]
    F -->|Read progress| K["Android companion"]
    K --> H["Home-screen widgets"]
```

The browser loads the Practice index at startup and fetches subject explanations or Super 1500 sets when needed. It calculates charts from saved attempts. Both collections share storage, but bank questions have their own IDs and a separate session record.

### Technology stack

| Layer | Technology and role |
| --- | --- |
| Web | HTML, CSS and vanilla JavaScript render the workspace, SVG charts and calendar heatmaps. |
| Content | JSON indexes, WebP images and PDF sets support on-demand practice and printable review. |
| Persistence | Browser `localStorage` saves progress. JSON backups support manual transfer and recovery. |
| Optional sync | Firebase Authentication and Cloud Firestore synchronize attempts, flags, notes, tasks and session positions. |
| Android | Kotlin, RemoteViews and WorkManager display progress and schedule widget updates. |

### Data and privacy

- Guest progress belongs to the current browser and site address. Import it explicitly when prompted after sign-in. Focus preferences and distraction counts stay local.
- Pending changes can retry when connectivity returns. Wait for **Cloud synced** before switching devices. Concurrent edits can conflict.
- Export progress from **Backup & settings** before clearing site data. Guest restore replaces local progress. Signed-in restore merges attempts and can replace notes, flags and session positions.
- Keep progress exports, personal notes, signing keys and service credentials out of commits, screenshots and issue reports.

## Android companion

The [Android 8.0+ companion](android-companion/README.md) provides a read-only view of synced Practice progress for **16 home-screen widgets**, including countdown, daily goal, subject mastery and study activity. Sign in with the same Google account. Widget refresh is requested every 15 minutes and can be delayed by Android or network conditions.

For a trusted build, open the [Android workflow](https://github.com/aditya-madhu/gate-cse-study-lab/actions/workflows/android-companion.yml) and look for the `gate-study-lab-android-apk` artifact on a successful run. A build without Firebase and signing configuration may only show setup instructions.

For local development, follow the companion guide with JDK 17, Android SDK 35 and Gradle 8.11.1. From the repository root, run the same tests and debug build as CI.

```sh
cd android-companion
gradle --no-daemon testDebugUnitTest assembleDebug
```

## Project structure

| Start here | Responsibility |
| --- | --- |
| [Entry page](index.html) · [Bootstrap](js/app.js) · [Data loader](js/data-loader.js) | Load the interface, validate the index and fetch explanations. |
| [Storage](js/storage.js) · [Quiz](js/quiz.js) · [Mocks](js/mock-tests.js) | Register question IDs, build sessions, check answers and score mocks. |
| [Daily activity](js/daily-activity.js) · [Accuracy](js/accuracy-math.js) · [Time](js/time-math.js) | Aggregate submissions by collection, date and counting method. |
| [Study tools](js/advanced-study.js) · [Tasks](js/tasks.js) | Manage forecasts, mistakes, notes and checklists. |
| [Sync](js/cloud-sync.js) · [Backup](js/history-settings.js) | Queue changes, merge records and restore exports. |
| [Android source](android-companion/) · [Build workflow](.github/workflows/android-companion.yml) | Build and test the companion APK. |

## Development checks

The deployed web app still runs directly from static files. Development checks use Node 22 or newer, Python 3.11 or newer and Chromium. Run these commands in the project root.

```sh
npm ci
python3 -m pip install playwright
python3 -m playwright install chromium
npm run verify
```

Set `CHROMIUM` to use an existing browser executable. Set `SCREENSHOT_DIR` to a directory outside the repository to retain the rendered pages. The browser tests use isolated storage, synthetic submissions and a local HTTP server. Firestore synchronization uses two simulated clients. These checks do not sign into a live account.

- `npm run build` checks the static entry point, question images, diagrams, data and Android resources.
- `npm run lint` checks each script and the shared browser scope. `npm run typecheck` checks JavaScript with TypeScript and applies strict checking to the validation module.
- `npm test` runs the Node regression and sync suites. `npm run test:browser` checks interaction regressions, layouts and automated WCAG A/AA rules.
- The Android build and JVM unit tests run in the companion workflow described above.

## Verification and limitations

- Source answer keys, explanations and discussion links have not all been independently verified. Include the collection and question ID when [reporting an issue](https://github.com/aditya-madhu/gate-cse-study-lab/issues).
- Uncached material, sign-in and external tools need a connection. Browser settings can limit notifications and fullscreen.
- Study Lab is an independent practice tool. Answers are available client-side, and mock results depend on question selection and familiarity. The calculator fallback and local tests may differ from the official interface.

## Acknowledgements

The Practice collection preserves study-guide materials and links to [GATE Overflow](https://gateoverflow.in/) for community discussions. Consult the [GATE 2027 website](https://gate2027.iitm.ac.in/) for official information. Check source permissions and redistribution terms before publishing copies of question materials.
