# Phone test checklist

For issue #3, and the screen reader part of #5. Do this before the first Google Play upload. It takes about 45 minutes.

**Use a phone with no personal Mental State journal on it.** Step 1 removes the app and everything saved in it.

## What you need

- A phone with Android 11 or newer. If you can, repeat parts A to C on one with Android 8, 9 or 10, which use a different unlock screen.
- A screen lock (PIN, pattern or password) and, if the phone has a sensor, a fingerprint.
- Two app files, `mental-state-old.apk` and `mental-state-new.apk`. Both must be signed with the same key; see [Making the two files](#making-the-two-files).

Mark each box when it passes. If something fails, stop that part, and write down the step and the exact words on the screen.

## A. Upgrade from the old version

1. If Mental State is already on the phone, uninstall it.
2. Copy both files to the phone, for example with a USB cable, into **Download**.
3. On the phone, open the **Files** app, tap `mental-state-old.apk` and install it. Android asks you to allow installs from this app. Play Protect may also warn you, because the file is not from the store.
4. Open the app and unlock it. Then add some made-up records:
   - one finished session in **Logic** and one in **Medical**
   - one custom question
   - one daily check-in
5. Tap `mental-state-new.apk` and choose **Update**. Do not uninstall the old one first.

- [ ] Android offers **Update** and it finishes without an error.
- [ ] The new version opens, and both sessions, the question and the check-in are still there.
- [ ] **Medical** is not in the Category list on the Practice tab, but the old Medical session is in the history on the Progress tab.

## B. Lock

- [ ] Opening the app asks for the fingerprint, face or screen lock before showing anything.
- [ ] Cancelling that prompt keeps the journal closed.
- [ ] A finger that is not registered does not open it.
- [ ] **Lock journal** closes it at once.
- [ ] Going to the home screen and back asks to unlock again.
- [ ] In the recent apps view, no journal text can be read.
- [ ] Taking a screenshot of the open journal is refused or gives a blank picture.
- [ ] Turn off the phone's screen lock in Android settings. The app now refuses to open and asks for a PIN, pattern or password. Turn the screen lock back on: the journal opens with all its records. You may need to register the fingerprint again.

## C. Everyday use

- [ ] Start a session and turn the phone sideways. The same question is still there.
- [ ] Foldable phone only: start a session, type an answer, then fold and unfold the phone. The same question and answer are still there.
- [ ] Start a session and leave the phone alone. The screen turns off by itself, at the latest about two minutes after your phone's usual time.
- [ ] Finish a session, then force the app to stop: Android **Settings → Apps → Mental State → Force stop**. Open it again: it asks to unlock, and the session is in the history.
- [ ] Turn on airplane mode and restart the phone. The app still opens, and a session can be saved.
- [ ] Nothing is hidden behind the status bar, the navigation bar or the keyboard.

## D. Backup and restore

1. Go to **Settings → Encrypted local backup**. Type a test passphrase of at least 12 characters twice, and tap **Create encrypted backup**.
2. Tap **Save encrypted file**, then leave the file screen with the Back button.
   - [ ] The app says **Backup not saved**, and is locked.
3. Unlock, create the backup again, and this time save the file in **Download**.
   - [ ] The app says **Backup saved**.
4. Uninstall the app, then install `mental-state-new.apk` again.
   - [ ] The journal is empty. This is expected: uninstalling deletes it.
5. Unlock, go to **Settings → Encrypted local backup**, tap **Open encrypted backup file**, choose the file and unlock again.
6. Type a wrong passphrase and tap **Restore backup**.
   - [ ] It is refused and nothing changes.
7. Type the right passphrase, tap **Restore backup** and confirm.
   - [ ] All records are back, including the Medical session.

## E. Screen reader (TalkBack)

TalkBack reads the screen aloud. Turn it on under Android **Settings → Accessibility → TalkBack**; some phones use slightly different names. A tutorial opens the first time.

While it is on: **swipe right** for the next item, **swipe left** for the previous one, and **double-tap** to press the item you heard. To stop, go back to the same setting and switch it off. Google lists [all gestures here](https://support.google.com/accessibility/android/answer/6151827).

**First opening after installing.** In tests on virtual phones, Android sometimes left the tab buttons out of what it tells screen readers when a newly installed app was opened for the first time. So check this before anything else:

1. Finish part D first. Then uninstall the app and install `mental-state-new.apk` again, but do not open it yet. This deletes the test records, which you no longer need.
2. Turn TalkBack on. Only then open the app and unlock it.
3. Swipe right from the top of the page.
   - [ ] You hear all five tabs: **Practice**, **Check-in**, **Progress**, **Questions** and **Settings**.
4. Press **Lock journal**, unlock again and swipe right from the top once more.
   - [ ] You hear all five tabs again.

If a tab is missing, write down which ones, and whether it was the first or the second opening. Then touch the place where the tab should be and write down what you hear.

**Everything else.** Try not to look at the screen:

- [ ] Every tab, button and field says what it is. Nothing is only "button" or "unlabelled".
- [ ] The chosen tab and the chosen difficulty are announced as selected or pressed.
- [ ] In a Logic session you can hear the question and every answer, choose one and submit it.
- [ ] After the last question you hear the score first, and can then move through the review one answer at a time.
- [ ] In the Check-in tab you can save an entry and hear that it was saved.

## Results

Copy this into a comment on [issue #3](https://github.com/faheemkhaskheli9/Mental-State/issues/3). Do not include your passphrase or any personal record.

```
Phone and Android version:
App version: (old) 0.2.0 → (new)
A Upgrade: pass / fail
B Lock: pass / fail
C Everyday use: pass / fail
D Backup: pass / fail
E TalkBack: pass / fail / not done
Problems (step and exact words on the screen):
```

Uninstall the test app afterwards. Android will not install the Google Play version over it, because the two are signed with different keys.

**Not covered here:** a lost Android Keystore key cannot be caused on a normal phone. The emulator tests check that the app then refuses to open the journal and does not erase it.

## Making the two files

GitHub signs each test build with a new temporary key, and Android only updates an app when both versions have the same key. So download two builds and sign both again with one test key.

1. Open [Actions → Android](https://github.com/faheemkhaskheli9/Mental-State/actions/workflows/android.yml) and download `mental-state-debug-apk` from two runs:
   - **Old:** commit `2849f8e`, 9 December 2026. It is the last version that stored the journal unencrypted. GitHub deletes builds after about 90 days, so keep a copy.
   - **New:** the latest run on `main`.
2. Sign each one with `apksigner`, from the Android SDK `build-tools` folder, and the debug key that Android Studio creates:

```
apksigner sign --ks <your user folder>/.android/debug.keystore --ks-pass pass:android --out mental-state-old.apk app-debug.apk
```

These files are for testing only. Never share them or upload them to Google Play.
