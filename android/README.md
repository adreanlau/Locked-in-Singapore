# Locked In: Singapore, Android app

A small full-screen shell (Trusted Web Activity) that opens https://lockedinsg.com, so every website update reaches the app too.
What differs inside the app lives in `../src/android.js`: Google Play payment instead of Stripe, no ads, the Back button.

- The version comes from `../package.json`: 3.49.0 becomes build 34900.
- Build: Android SDK 36, Java 21, Gradle 8.14: `LIS_KEY=/path/to/key.properties gradle bundleRelease`
- `key.properties` holds `file`, `password` and `alias`. The key is never kept in this repository.
- `node art/icon.mjs` draws all icons again. `store/` holds the pictures and words for the store page.
- `../.well-known/assetlinks.json` proves the app and the website belong together: upload key, plus Google's app signing key once the app is in Play Console.
