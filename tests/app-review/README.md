# Reviewing the app bundle without a phone

`node tests/app-review/serve.mjs 8099` serves `out-app/` (the exact bundle that goes inside the
APK) with two things the real APK provides and a desktop browser does not:

- `window.KalimniNative`, the bridge MainActivity registers: `mediaBase()` points at
  `http://127.0.0.1:8099/media/`, `mediaReady()` is true, `mediaState()` reports 100%,
  `openExternal()` records the URL instead of leaving the app.
- `window.Capacitor.isNativePlatform() === true`, so the app takes its native code paths
  (media URLs, offline storage, the update bar).

`/media/audio/*.mp3` is served from `audio/`, `/media/pdf/*.pdf` from `public/pdf/` — the same
files the media zips carry.

Add `?old=1` to any page to simulate the owner's WebView: `Promise.withResolvers`,
`structuredClone`, `Array.prototype.at`, `String.prototype.at` and `Object.hasOwn` are deleted
before anything runs. The app's polyfills have to put them back.

## What has been checked this way

| check | how | result |
| --- | --- | --- |
| PDF opens on an old engine | `/pdfviewer/?f=<url>&t=x&old=1` | canvas drawn, no error card |
| update bar appears | TLS server on 8443 mapped to `manmdom.github.io` returning `versionCode 38` | bar + «حدّث توا» + «لاحقاً» |
| update bar stays away | same, `versionCode 37` (the app's own) | no bar |
| audio URL resolves | `curl /media/audio/<slug>.mp3` | 200, `audio/mpeg` |

Example (both servers must live inside the same shell call, they die with it):

```bash
node tests/app-review/serve.mjs 8099 & SRV=$!
PDF=$(python3 -c "import urllib.parse;print(urllib.parse.quote('http://127.0.0.1:8099/media/pdf/a0-01.pdf',safe=''))")
google-chrome --headless=new --no-sandbox --disable-gpu --virtual-time-budget=40000 \
  --dump-dom "http://127.0.0.1:8099/pdfviewer/?f=$PDF&t=test&old=1" | grep -c '<canvas'
kill $SRV
```

What this harness cannot prove: real audio decoding through the device's WebView, the native
unpack of the zips (that code path is `MainActivity.unpack`, checked by reading it), and how a
specific phone renders. Those need a device.
