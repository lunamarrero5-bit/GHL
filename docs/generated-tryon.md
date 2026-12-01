# Whole-outfit generated previews

The previous local fallback pasted scaled cutouts over the body. It could preserve rectangular image proportions but could not understand garment fit, body pose, collars, sleeve occlusion, the crotch of trousers, or how a jacket overlaps a shirt. It is no longer the automatic fallback for unsupported sample outfits.

The active provider returns one of Luna's twelve prepared photographs for exact original sample combinations. Other outfits go through a server-side image-editing adapter that supplies the base model FIRST and every selected garment as a separate reference in ONE edit request. All five categories are supported by the request contract: Tops, Bottoms, Dresses, Layers and Shoes. A dress and separates are mutually exclusive. The prompt requests unchanged model identity, body proportions, head/feet framing, pose, coherent layering and garment detail. Generation is a visual illustration; output can still contain errors and is not a physical fit or clothing-size guarantee.

## Local setup

1. Create an API key in your OpenAI project: https://platform.openai.com/api-keys. Ensure the project has image-model access and available API usage. Do not paste keys into chat or browser JavaScript.
2. Set `OPENAI_API_KEY` in the server process environment using your terminal or secret manager. `.env.example` lists the settings; the server does **not** automatically load a `.env` file. Never commit credentials.
3. Stop the old `python3 -m http.server` preview and run `python3 server.py --port 8000` from the repository root. No Python packages or Node installation are required for the server. Keep using `http://127.0.0.1:8000/` to retain the same browser wardrobe.
4. Select a model and outfit. For generated previews, explicitly check the disclosure that the selected model and garment images will be sent to OpenAI and may incur API charges, then click **See it on my model**.

The default model is `gpt-image-2.5-sunburst`; `OPENAI_IMAGE_MODEL` can override it for an appropriately supported image-editing model. The adapter uses the Images API JSON edit endpoint with multiple `images` data URLs, requests one medium-quality PNG at 1024 × 1664, and rejects responses with a different canvas. This keeps the existing 8:13 model aspect ratio without stretching returned pixels. The API key is used only by `server.py`.

If no key is configured, the status API reports `enabled: false`. No paid request is made, no allowance is consumed, and the collage, wardrobe, saved outfits and prepared sample photographs remain usable. Generated previews stay disabled with an explicit not-connected message; the application does not invent a fitted image or silently return the cutout approximation.

## Limits, cache and storage

- The local server starts with 50 generated attempts per browser identity per UTC day and a global ceiling of 100 attempts per day. Override these with positive whole numbers using `python3 server.py --daily-limit 50 --global-limit 100`. Failed upstream attempts count; missing configuration and validation errors do not.
- SQLite atomically reserves attempts before the API call. Counts survive restarts. Signed HttpOnly/SameSite cookies prevent editing a browser's ID without invalidating the signature; the global ceiling also limits attempts from newly created browser identities.
- Twenty generated results are cached in server memory, scoped by browser identity and keyed by model, sorted garment references/categories, image contents, prompt version and provider model. Identical concurrent requests share one upstream call. Cached results and prepared samples use no attempts. Generated images and uploaded garment sources are not stored in the SQLite allowance ledger.
- `.fitcheck/usage.sqlite3` contains the daily ledger and cookie signing secret, is readable only by the local account, and is excluded from Git. The static handler denies hidden/private paths and directory listings. API requests require JSON, a loopback Host and same-origin browser access.
- This server deliberately binds to 127.0.0.1. It is a local development integration, not a public authenticated service. Production hosting needs authentication, real per-user identities, managed secrets, durable limits, appropriate retention settings and a backend host. GitHub Pages alone cannot run this backend.

## Verification

Run `node --test tests/*.test.js` and `python3 -m unittest discover -s tests -p 'test_*.py' -v`.

128 JavaScript tests and 15 Python tests pass. The backend tests use injected offline transport responses: no real credentials or paid requests. Coverage includes all five categories, a complete shirt/trousers/jacket/shoes edit, validation, consent, response framing, cache invalidation, deduplication, persistent/global limits, missing credentials, private-file protection and cross-origin rejection. Browser verification checks the unconfigured state and continued availability of prepared sample looks. Generated clothing accuracy has **not** been verified against the real API because no API key is configured.

Official API contract: https://developers.openai.com/api/reference/resources/images/methods/edit
