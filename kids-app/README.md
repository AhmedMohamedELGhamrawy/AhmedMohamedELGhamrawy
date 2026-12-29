# أبطال الإجازة

Offline Android app that calls children by name, out loud, to do their daily tasks. Parents approve tasks behind a PIN and children spend stars on rewards. Telegram messages to the parent are optional.

- `Planner.java`: when to call and what to say. `CallService.java`: plays the call. `assets/index.html`: the whole interface.
- Test: `gradle testReleaseUnitTest`
- Build: set `ANDROID_HOME`, `ABTAL_KEYSTORE` and `ABTAL_KEYSTORE_PASS`, then `gradle assembleRelease`. Updates must use the same key as the installed app.
