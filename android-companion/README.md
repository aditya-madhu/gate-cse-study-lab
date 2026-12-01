# GATE Study Lab Android companion

Native Kotlin app and sixteen home-screen widgets (four original plus twelve premium) using Android RemoteViews (not a web wrapper). Package: `com.gatestudylab.companion`, Android 8.0+ (API 26). Dashboard, daily progress ring, countdown and all 13 subject rows. Resizable; exact size depends on launcher. Original widgets follow Android system theme; premium widgets offer per-instance appearance settings. No changes to existing website.

## One-time Firebase and APK setup

1. Open https://console.firebase.google.com/ and select existing project gate-cse-study-lab. Project settings → Your apps → Add app → Android. Package name: com.gatestudylab.companion. Nickname: GATE Study Lab Android.
2. Install JDK 17 on your computer if needed. In PowerShell create a persistent personal debug signing key:
   ```powershell
   keytool -genkeypair -keystore gate-debug.keystore -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=GATE Study Lab Debug"
   keytool -list -v -keystore gate-debug.keystore -storepass android -alias androiddebugkey
   [Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path .\gate-debug.keystore))) | Set-Clipboard
   ```
   Keep the keystore private and backed up. This is a personal debug key, not a production release key. Never commit it.
3. Add the SHA-1 and SHA-256 fingerprints from keytool to the Android app in Firebase Project settings. Verify Authentication → Sign-in method → Google is enabled. Download the UPDATED google-services.json after registering fingerprints. Credential Manager uses the generated default_web_client_id.
4. GitHub repository → Settings → Secrets and variables → Actions → New repository secret. Add ANDROID_DEBUG_KEYSTORE_BASE64 (paste base64 clipboard contents). Add ANDROID_GOOGLE_SERVICES_JSON (paste full raw JSON contents, not base64). Do not use a service-account key. Do not share signing keys in chat or commit to the repository.
5. GitHub Actions → Android companion APK → Run workflow → main. Download artifact gate-study-lab-android-apk after successful run. Extract ZIP and install app-debug.apk on Android, allowing installation from your chosen source if prompted. Install only APKs you trust and retain same key for future updates.
6. Sign into app with SAME Google account as website. Tap Refresh. Long-press Android home screen → Widgets → GATE Study Lab. Add desired widget; resize subject widget to see all rows.

Without secrets, workflow attempts a setup-only APK with no Google sign-in. Do not install it if you intend to use a different persistent key for later builds; otherwise an uninstall may be required. If login fails, confirm actual APK fingerprint (signingReport), package, Google provider and updated config. Existing Firestore rules must allow authenticated UID to read its own users/{uid}/progress; no rule changes should be needed and no cloud writes are performed.

## Local development

Open android-companion in Android Studio, JDK 17, SDK 35. Alternatively use Gradle 8.11.1: gradle testDebugUnitTest assembleDebug. Put google-services.json under app/ locally (gitignored). Workflow installs Gradle directly; no wrapper jar bundled.

## Progress semantics

Bundled index contains 690 question IDs and their 13 subjects. Attempted = at least one submitted answer; remaining = never attempted; accuracy = correct latest answers divided by attempted. Daily goal counts first-ever questions attempted today in IST (retries do not advance goal). Streak counts consecutive IST days with submitted answers, including a streak ending yesterday if today has no attempt. Auto goal follows website formula using remaining bank and revision buffer; manual target is a device-local override, not written to website. Countdown uses synced examDate, or default initial target 6 Feb 2027 (not confirmed CSE slot).

Initial sync reads existing users/{uid}/progress; later syncs query updatedAt >= cursor and merge documents. Full resync available for external deletions. Cached fields: question and attempt IDs, date, correctness, exam date and revision buffer only. No answers, notes or library content cached by the companion summary. App-private cache and manual goals scoped to UID, cleared on sign-out; no Android backup. Firestore SDK may also maintain its own cache; no additional encryption is claimed. No data shown on widgets before first successful sync except countdown. Home-screen data is visible to people who can see the phone.

WorkManager requests a periodic update every 15 minutes; actual timing depends on OS/battery/network. Refresh button requests sync, app refreshes when opened. Timestamp displays last successful sync; offline data can be stale. Initial reads consume one Firestore read per progress document; incremental sync reduces reads but quotas apply. Unit tests cover deduplication, latest correctness, daily counts, IST, streak and expired target. CI runs tests and builds APK; launcher and login must be verified on actual device.

## Premium widgets (v1.1)

Twelve new entries in the Android widget picker: exam countdown, today's goal, subject mastery, study activity, syllabus progress, weekly performance, daily focus, preparation forecast, study dashboard, daily study planner, exam readiness, study calendar. Tap a chart to open its interactive detail view, select or tap chart entries, tap the gear to customize design/system/light/dark/AMOLED/translucent theme and accent, and change activity history from 30 to 90 days. Resizing adapts chart size to launcher dimensions. The original four widgets remain available.

Activity shows submitted attempts by IST day; the weekly graph counts first-time questions over the last seven days, compared with the current daily goal. Recorded practice time sums timed submitted attempts (missing timings remain unavailable); readiness shows latest-answer accuracy, not a predicted exam score. Median time uses the most recent 20 timed attempts. Suggested planner targets use remaining topics at the start of the IST day and the daily goal, and are derived on-device. Forecast uses trailing 14-day first-time pace and exam date minus revision buffer. All premium data is calculated from the same private progress collection; there are no new Firestore documents or writes. One full read on upgrade backfills timing data; subsequent refreshes remain incremental. Android background refresh timing is best-effort. Widget-specific appearance is stored locally.
