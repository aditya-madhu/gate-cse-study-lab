# Firebase edition — installation

The Firebase project is already configured in the code (`gate-cse-study-lab`). No npm, paid plan or new Firebase project needed. This update uses the official Firebase modular SDK via CDN (13.4.0).

## Update an existing GitHub Pages repository
1. Open the existing live website, go to Backup & settings, and export a progress JSON file if you have started studying.
2. Extract the small update ZIP. Copy its contents (index.html, css/, js/, etc.) into the existing repository folder that already contains index.html. Choose **Replace files in the destination**. Do not delete data/ or assets/ and do not create a nested repository.
3. Open GitHub Desktop, select the existing repository, review Changes, enter `Add Firebase Google login and cloud sync`, click Commit to main, then Push origin.
4. In GitHub, open Actions and verify the Pages deployment succeeded. Open your existing website and hard refresh (Ctrl+F5 on Windows).
5. Click Sign in with Google and choose the same account on both devices. If asked, confirm importing existing guest progress into your account. Guest data is kept separately. Wait for the cloud status to show synced before testing another device. If an earlier backup is needed, restore it while signed in; attempts merge, while included notes/flags/session are imported.
6. Submit a test answer, add a note and bookmark a question. Wait for synced status, then open the site on your phone and use the same account. Verify the attempt, note and bookmark. You can also check Firestore Data for users / your UID / progress.

## Console prerequisites
- Google Authentication enabled and the GitHub Pages domain `aditya-madhu.github.io` authorized.
- Firestore (default) created, with the owner-only rules in `firestore.rules` published. The screenshot showed those rules published; no need to publish again unless you changed them.
- No manual collections needed.

## Design and limits
- Each attempt is a separate Firestore document with its existing unique ID; retries are idempotent. Current result is derived from the timestamp-sorted attempt history (device clocks affect ordering).
- Notes, bookmarks and review flags are independent per-question documents. Concurrent edits to the same field use last server write wins, including after reconnect; avoid editing the same note on two devices at once.
- Session and theme synchronize as separate documents. An active practice session is not interrupted by a remote session change; on a new login/load the last synced session is available. In-progress unsent selections and elapsed timers are not synchronized.
- Signed-in progress is cached per user in localStorage, separate from guest progress. Pending writes are kept in a per-account localStorage outbox, retried when connected or on the next sign-in. Closing before a write is synced is safe only if the local storage remains intact. First-time sign-in needs internet; loading uncached questions requires internet.
- Guest reset does not delete cloud data. Signed-in backup import merges attempts rather than erasing history. Export backups regularly. Signed-out cached data remains on the device, so do not use a shared/untrusted browser for sensitive notes.
- If login fails, allow popups, check the exact authorized domain, and ensure Google is enabled. If cloud saving fails, check Firestore rules and quotas; use Sync now. No live Firebase credentials or account were used in testing; verify actual sign-in and two-device sync after deployment.
