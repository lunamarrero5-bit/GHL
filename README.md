# FitCheck

Build combinations from clothing you own, save favorites, and plan them on a calendar. No personal photo or measurements are required.

## Run

Run `python3 server.py --port 8000`, then open `http://127.0.0.1:8000`. Use the same hostname and port to retain access to this browser’s saved data. Prepared samples work without an API key. Generated custom previews require a server-side `OPENAI_API_KEY`; see [Generated preview setup](docs/generated-tryon.md). A static server supports the interface and prepared samples without generated images.

## The simplified studio

The website and installable app share three screens:

- **Build a Look:** switch between My pieces and Sample pieces, search or filter categories, add and edit clothing photos, and choose an outfit. Casual, Formal, and Workout replace the weather and temperature flow. A dress replaces separates; a new piece replaces the selection in its category.
- **Saved Outfits:** keep and reuse existing outfits, plus explore four prepared sample looks photographed on the fixed balanced model. Trying a sample uses the sample collection and never adds references to personal clothing.
- **Calendar:** browse months, select a date, and add a saved outfit. Existing plans remain associated with their original saved outfit IDs. Duplicate plans are rejected.

The separate Wardrobe, Personalize, Insights, and Backup screens are absent. There is no silhouette selector, measurement form, reveal step, or adjustable height or body shape. The small **Your data** disclosure in the footer retains download and restore for recovery without adding another navigation tab.

## Fixed model and honest previews

`studio-core.js` fixes the model to `assets/models/studio-balanced.png`. All four prepared previews use the balanced preset. The image uses `object-fit: contain`; there is no stretching, body stacking, or scaling based on stored preferences.

Exact prepared sample combinations display their styled photograph immediately. Other selections keep an instant collage beside the same fixed base model. We do not paste rectangular clothing images over the model or pretend custom uploads have been fitted. Arbitrary clothing needs a configured image-generation service, and generated results remain styling illustrations rather than physical sizing guarantees.

The provider contract remains `renderOutfit({ modelImage, garments }) => Promise<imageUrl>`. A configured service exposes a consent checkbox and **Create model preview** button for custom combinations. Requests use the fixed model and complete selected outfit. Loading, failure and retry retain the collage. Cache identity includes the model and order-independent garment IDs; the backend retains its configured allowances. Keys stay on the server. See [Generated preview setup](docs/generated-tryon.md).

## Saved data compatibility

The active interface still uses `FitCheck.validate` in `core.js` and the existing `fitcheck-v1`, `fitcheck-demo-v1`, and `fitcheck-mode` storage keys. Personal and sample collections stay separate. Existing items, outfit IDs, plans, wear records, fitting metadata, and optional model preferences survive validation and backup; model preferences no longer control the visible body. Legacy Work and Going out labels display as Formal without rewriting existing records. Newly saved items and outfits use Casual, Formal, or Workout.

Writes validate the complete next state and check for changes from another tab. A failed write leaves the previous saved state intact. Invalid saved data is not silently overwritten; the footer download retains the original data for recovery. Imports validate before replacing a collection. Uploads support JPEG, PNG, and WebP, preserve transparency, and resize images to keep browser storage manageable.

## Installable app prototype

The PWA includes a manifest, app icons, service worker, install help, and three-button phone navigation. Open **Install FitCheck** for instructions. Installed apps can have a separate storage context, so download your data before switching contexts. The shell and four prepared balanced-model looks are cached after successful setup. Generated requests still require an online backend and consent. API calls, credentials, backups, and private server files are excluded from caching. Updates wait for the user to choose **Update app**.

## Files and verification

`index.html`, `studio.css`, `studio.js`, and `studio-core.js` implement the active three-screen experience. `app.js`, `app.css`, `manifest.webmanifest`, and `sw.js` provide installation and offline behavior. `core.js` retains storage validation and suggestions; `tryon-core.js` retains selection rules; `render-core.js`, `tryon-provider.js`, and `server.py` provide generated previews. Older personalization and placement controllers remain for compatibility checks but are not loaded by the page.

Run `node --test tests/*.test.js` and `python3 -m unittest discover -s tests -p 'test_*.py'`. The suite includes fixed-model behavior, preserved preferences, all four sample lookups, repeated sample reuse without duplicate pieces, new and legacy occasion validation, storage failures and stale writes, month boundaries, selection conflicts, render failure and caching, plus backend privacy and allowances.

## Publishing

Publish the complete static folder, including scripts and `assets/`. Custom generated previews additionally need the hosted backend described in [Generated preview setup](docs/generated-tryon.md). Local changes are not live until committed, pushed and deployed by the host.
