# Publishing on Google Play

The signed build is automated. The key, the Play Console account and the forms belong to the owner. Google's rules below were read on 2 January 2027; the Play Console shows the current ones.

## 1. Create the upload key (once)

Run this on your own computer, outside the repository. `keytool` comes with any JDK, including the one inside Android Studio (`jbr/bin`).

```
keytool -genkeypair -keystore upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
```

Use one strong password, and keep the file and password in two safe places. Keep the alias `upload`, which the build expects. Never commit the file. With Play App Signing, Google holds the key that users' phones check, so a lost upload key can be reset through the Play Console.

## 2. Build the signed bundle

On GitHub: under **Settings → Secrets and variables → Actions**, add

- `ANDROID_KEYSTORE_BASE64`: the key file as base64 text. In PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("upload.jks")) | Set-Clipboard`
- `ANDROID_KEYSTORE_PASSWORD`: its password

Then run **Actions → Android release → Run workflow** on `main` and download `mental-state-release-bundle`.

On your own computer instead: set `ANDROID_KEYSTORE` (full path) and `ANDROID_KEYSTORE_PASSWORD`, then run `gradle -p android :app:bundleRelease`. Without them the bundle is built unsigned, and Google Play will not accept it.

Every upload needs a higher `versionCode` in `android/app/build.gradle`.

## 3. Before the first upload

- **Ask Google which account type this app needs, before paying for one.** Google requires an organization account for [“health apps, such as Medical apps”](https://support.google.com/googleplay/android-developer/answer/10788890), and that needs a [D-U-N-S business number](https://support.google.com/googleplay/android-developer/answer/13634885). Its pages do not say whether optional mood and sleep check-ins count.
- Test on real phones with the [phone test checklist](phone-test.md) (issue #3). An emulator does not cover fingerprint hardware or a real upgrade.
- The privacy policy is public at https://faheemkhaskheli9.github.io/Mental-State/privacy.html#android. Check that it opens.
- The Android app does not offer the Medical questions, because nobody qualified has reviewed them (issue #4). Old Medical results and backups still open. After a review, remove the `native` check beside the category list in `app.mjs`.

## 4. Play Console forms

| Form | Answer for this app |
|---|---|
| Privacy policy | The address above. The same text is in the app under Settings. |
| Data safety | No data collected and none shared. The app has no internet permission, and the journal stays on the device. |
| Health apps | Every app must fill this in. This app has optional sleep, mood, stress and fatigue check-ins, so do not choose “no health features”. Choose the closest entries under Health and fitness, and nothing under Medical. |
| Ads | No |
| App access | No login. The phone needs a screen lock, so tell the reviewer to set a PIN first. |
| Target audience | Adults. Nothing in the app is made for children. |

[Personal developer accounts created after 13 November 2023](https://support.google.com/googleplay/android-developer/answer/14151465) must first run a closed test with at least 12 testers who stay opted in for 14 days in a row.

## 5. Store listing text

**App name:** Mental State

**Short description** (at most 80 characters):

> Private thinking practice and daily check-ins. Offline, encrypted, no account.

**Full description:**

> Short practice sessions in arithmetic, patterns, deduction, memory, attention and reaction time, plus your own questions and an optional daily check-in.
>
> • Works offline. The app has no internet permission.
> • No account, ads or tracking.
> • Your journal is encrypted on your phone and opens only after your fingerprint, face or screen lock.
> • Move your journal to another phone with an encrypted backup that only your passphrase opens.
> • Progress you can read: history, trends and a goal of three days a week. A missed day resets nothing.
>
> Mental State is not a medical device. It does not diagnose, treat, cure or prevent any condition. Scores show practice on these exercises only, not health or intelligence. For health concerns, talk to a qualified professional.

**Pictures:** run `python scripts/build_offline.py` and use `dist/offline/icon-512.png` as the store icon. The Android app blocks screenshots to protect the journal, so take them from the web version at phone size, with made-up entries.

## Sources

- [Target API level](https://developer.android.com/google/play/requirements/target-sdk): new apps and updates must target Android 16 since 31 August 2026.
- [Privacy policy and Data safety](https://support.google.com/googleplay/android-developer/answer/10144311)
- [Health apps declaration](https://support.google.com/googleplay/android-developer/answer/14738291)
