# PulsePass — Flutter client

Flutter rewrite of `apps/mobile` (Expo/React Native), consuming the same Fastify API
(`apps/api`, no backend changes). See `.claude/plans/polymorphic-hatching-mochi.md` at the
repo root for the full migration plan and phase breakdown.

## Commands

```bash
flutter pub get                 # install dependencies
dart run build_runner build --delete-conflicting-outputs   # (re)generate Riverpod providers
flutter analyze                 # static analysis
flutter test                    # widget/unit tests
flutter run --dart-define=API_URL=http://10.0.2.2:3000     # run on a connected device/emulator
flutter build apk --debug       # sanity-check Android compile
```

`API_URL` defaults to `http://10.0.2.2:3000` (Android emulator's host-loopback alias),
matching the local `apps/api` dev server. Override with `--dart-define=API_URL=...` for a
real device or a different backend.

## Structure

- `lib/core` — theme tokens, network client, secure storage, router, cross-cutting providers.
- `lib/features/<name>` — one directory per feature area (auth, home, events, wallet, ...).
- `lib/shared/widgets` — the `PP*` design-system components ported from `packages/ui`.

## Bundle/package identifiers

Kept identical to the Expo app for a clean cutover: `app.pulsepass.mobile` (Android
`applicationId` / iOS `PRODUCT_BUNDLE_IDENTIFIER`).

## Status (all 10 plan phases complete)

Functionally complete port of every screen in `apps/mobile`, consuming the same backend.
Verified in this environment: `flutter analyze` clean, widget/navigation tests pass,
**Android debug and release (R8/minification) builds both succeed**. `minSdk` is 26
(bumped from Flutter's default — required by Health Connect).

**Not verifiable here (no macOS host)**: no iOS build/run/test was possible — this needs
a Mac with Xcode before iOS can be considered validated. Do that before any cutover
decision.

### Known gaps / deliberate simplifications (see plan "Risques" for full detail)
- **Push notifications are stubbed** — no `firebase_messaging` wired (by explicit choice,
  since no Firebase project/credentials were available). Local notifications (booking
  reminders, badges, geofence alerts) work standalone.
- **Background geofencing is foreground-only** — true background tracking needs native
  manifest/entitlement work (Android foreground service, iOS "Always" location) that
  needs a real device to validate; the RN app itself only reliably supported this on
  Android.
- **OAuth (Google/Apple sign-in)** is wired end-to-end but has no real client
  IDs/entitlements configured — needs those before it will work on a device.
- A handful of confirm dialogs still use plain `AlertDialog` rather than the new
  `showAdaptiveConfirmDialog` helper (Cupertino action sheet on iOS) — only the most
  prominent destructive flows (booking cancel, activity cancel) were switched over as
  the representative pattern; sweeping the rest is a mechanical follow-up.
- Explore now opens directly on an embedded Casablanca catalogue map with clustered
  PulsePass gym markers, employee location, filters, and a list/map switch. It uses
  Google Maps when a restricted native key is enabled and automatically falls back to
  the keyless OpenStreetMap prototype. Event and carpool maps remain external links.
- One inherited-from-the-RN-app oddity was preserved rather than silently fixed: the
  tournament score-entry screen's home/away score mapping for away-side submitters
  (see code comment in `tournament_score_screen.dart`) — flagged for backend
  verification, not guessed at.

### Before cutover
1. Validate on a real Mac (iOS build) and physical Android device (not just emulator).
2. Decide on push notifications (Firebase project) and OAuth client IDs.
3. Manual QA pass through the golden paths per the plan's Phase 10 verification section.
4. Only then consider decommissioning `apps/mobile` (Expo) — that decision is explicitly
   left to you, not automated here.

## Google Maps catalogue on iPhone

Create `apps/mobile_flutter/.env.maps.local` (ignored by Git) with:

```bash
PULSEPASS_GOOGLE_MAPS_ENABLED=true
GOOGLE_MAPS_API_KEY=your_restricted_ios_key
```

Restrict the key to the iOS bundle `app.pulsepass.beta` and to the Maps SDK for iOS.
Then connect and unlock the iPhone and run `./scripts/renew-ios-free.sh` from the
repository root. The temporary key configuration is removed after signing and the key
is never written to the repository.
