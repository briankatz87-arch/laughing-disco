# Panda Hatchery for Amazon Fire tablets

An Android app that holds an offline copy of `panda/index.html`. It asks for no permissions, not even internet access. The support link opens the tablet's own email app. It runs on Fire OS 7 (Android 9) and later.

## Build

Needs JDK 17 or later, Node, and the Android SDK (platform 36) with `ANDROID_HOME` set.

    ./gradlew assembleRelease

The APK is written to `app/build/outputs/apk/release/`. Each build copies the game afresh, so change `panda/index.html` and never the copy in `app/src/main/assets/`.

## Signing

Without a key the build makes an unsigned APK. To sign it, create `android/keystore.properties`, which git ignores:

    storeFile=/absolute/path/to/panda.jks
    storePassword=...
    keyAlias=panda
    keyPassword=...

Keep the key: a tablet only accepts an update signed with the same one. Amazon replaces the signature with its own for Appstore downloads, so a tablet with the APK installed directly must uninstall it, losing saved progress, before it can take the Appstore version.

## Release an update

1. Raise `versionCode` and `versionName` in `app/build.gradle`.
2. Build, then upload the APK in the [Amazon developer console](https://developer.amazon.com/apps-and-games).

The listing text, form answers and pictures are in `store/`. `node scripts/make-art.mjs` redraws the pictures and icon from the game.
