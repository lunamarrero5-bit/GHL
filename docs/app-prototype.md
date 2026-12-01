# FitCheck app prototype

This is an installable Progressive Web App built from the existing HTML, CSS, and JavaScript application. It is a working web-app prototype, not an App Store or Google Play release.

## Try it

Run `python3 server.py --port 8000`, open `http://127.0.0.1:8000/`, and use **Install FitCheck**. Browsers supporting `beforeinstallprompt` expose an explicit native install button. Other browsers receive manual installation instructions. Installation is optional; the website remains usable online without service-worker support.

Phone installation requires a publicly hosted HTTPS URL. A phone's localhost points to the phone, not this computer. This change does not create a hosted deployment or expose the development server to a network.

At widths of 700 px and below, a fixed three-button bar opens Build a Look, Saved, and Calendar. The same three screens appear in the desktop navigation. Clothing uploads and selection live inside Build a Look, and the model is fixed to the balanced preset. Touch targets and safe-area padding accommodate home indicators and display cutouts.

## Data and preview behavior

All existing wardrobe keys, validation, saved outfit IDs, demo/personal separation, and backup formats remain unchanged. No credential entry or cloud synchronization is introduced. Storage may be separate in installed apps on some platforms, so download a backup from Your data in the footer before installation and restore it if needed. Backups also remain important if device/browser storage is cleared.

The service worker atomically downloads the interface, icons, fixed balanced model, and four prepared balanced-model looks at installation. Once activated, it saves same-origin public model, demo, and prepared-photo images as they are used. It also warms local images already present in the document after the first online load. The image cache holds at most 100 responses; unvisited images are not promised offline. Uploaded garment images already in the validated wardrobe remain in that existing browser storage.

Offline navigation falls back to the cached interface. Prepared previews work offline if their image has been downloaded. New generated try-ons require an online, configured provider; installation does not enable generation or make API usage free.

The worker does not intercept POSTs, `/api/` traffic, external origins, hidden/private files, backups, or audit PDFs. It only serves cached interface files and specifically allowed public image directories. A failed offline setup does not block ordinary online use or alter wardrobe data.

## Updates

Bump `VERSION` in `sw.js` for each deployed app release. When script or stylesheet URLs change in `index.html`, update the shell list in `sw.js`; the regression test checks these lists agree. Publish the manifest, worker, app scripts/styles, and icons with the rest of the static assets. The Python preview serves the manifest with its manifest MIME type and serves `sw.js` with `Cache-Control: no-cache`.

A new worker waits while an older app is open. The app offers **Update app · save your work first**; activation and reload happen only after the user selects it, or after all old app windows close naturally. Activation deletes only older caches belonging to this exact FitCheck scope. It never deletes localStorage or caches from other apps or repository paths.

## Verification

Run `node --test tests/*.test.js` and `python3 -m unittest discover -s tests -p 'test_*.py'`.

The app tests check installation metadata/icons, all declared interface assets, repository-subpath hosting, offline root/index/launch navigation, image-cache bounds, cache isolation, exclusions for API/private traffic, consent to installation, manual-install fallback, phone navigation, and explicit updates. HTTP tests verify manifest/worker serving and continued protection of private files.

Browser checks should confirm that Install FitCheck opens, the phone navigation tracks the active screen, a reload works with the local server stopped after caching, and the fixed balanced model and existing clothing and saved outfits remain present. Restart the local server after the offline check. Real iOS/Android installation and app-store distribution are separate acceptance checks.

### Local prototype verification on November 30 2026

141 JavaScript tests and 18 Python tests passed. In the browser, 375 px and 390 px phone layouts had no document-level horizontal overflow; bottom navigation opened the existing builder and Saved outfits views and tracked the active view. The saved 176 cm photographic model preference was retained after reload. Installation help opened successfully; this in-app browser used the manual-install fallback rather than exposing a native install prompt. A waiting worker displayed the update action, and choosing it activated the new release and reloaded successfully.

After initial caching, the local server was deliberately stopped. The browser still reloaded the app, loaded the existing model image, and displayed the original selected garment collage. The server was then restarted at the same address. This verifies a server-unavailable reload, not real airplane mode or installed-app behavior on physical phones. Physical iPhone/Android installation, standalone display, and public HTTPS hosting remain unverified. No paid preview API calls were made.

### Simplified studio verification on December 1 2026

150 JavaScript checks and 18 Python checks passed. A focused rerun of the 17 app/studio checks passed after the calendar navigation adjustment. Browser verification confirmed the fixed balanced model, prepared sample selection, a saved sample surviving reload, month navigation across the year boundary, and the integrated clothing editor. At 375 px and 390 px there was no document-level horizontal overflow; the calendar contained 42 day cells and the phone navigation opened the new screens. Selecting non-prepared jeans returned to the fixed base model while retaining the clothing collage. No paid preview request was made.
