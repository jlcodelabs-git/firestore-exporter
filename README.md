# Firestore Exporter

A React app for browsing a Firestore collection and downloading its documents as CSV.

## Getting started

1. Install dependencies with `npm install`.
2. Open the gear on the sign-in screen and paste your Firebase web app configuration (the object or its fields). Settings are stored only in this browser’s local storage; saving reloads the app. Select **Clear saved settings** in the dialog to remove your saved configuration. If no bundled configuration is set, enter one again before signing in.
3. Run `npm start` and open http://localhost:3000.
4. Sign in with an existing Firebase Authentication email/password account.
5. Enter a collection path such as `users` or `teams/team-id/members`, then select **Load collection** and **Export CSV**.

Enable the Email/Password sign-in provider in Firebase Authentication and create a user in the Firebase console before signing in. Firestore security rules must permit the signed-in user to read the intended collections, or the app will show a permission error. Firebase web configuration identifies a project; access control belongs in Firestore security rules. Do not make sensitive data publicly readable just to use this tool.

The table previews the first document and reports the document count, field count, and estimated CSV size. The download includes every loaded document. The export contains the document ID and the union of top-level fields across documents. Missing or null values are empty; nested objects and arrays are serialized as JSON. Subcollections are not exported. All documents in the selected collection are fetched into the browser, so large collections can be slow or use significant memory and incur Firestore reads. CSV files opened in spreadsheet software may interpret values beginning with formula characters as formulas; only open exports from trusted data.

## Checks

- `npm test -- --watchAll=false` runs the tests.
- `npm run build` creates a production build in `build/`.
