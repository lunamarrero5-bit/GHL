# The Wardrobe Edit

**Fresh looks from the clothes you already own.** The Wardrobe Edit helps people who own plenty of clothes but repeat the same outfits rediscover combinations in their existing wardrobe. This class project uses HTML, CSS and JavaScript.

## See it in action

Open `index.html` in a modern browser, or serve this folder with `python3 -m http.server 8000 --bind 127.0.0.1` and visit `http://127.0.0.1:8000`. Use the same hostname and port to keep accessing the same browser storage.

The first visit opens **Demo dressing room**, with a cherry tee, black trousers and white sneakers already on the model. **Your Saved Outfits** holds looks you choose to save. Find demo looks with the Dressing Room filters and open them in **Build a Look**.

Choose **Use my own wardrobe** to manage your clothing. My Wardrobe starts with the fitted demo pieces, labeled **From demo**. Build a Look uses this same collection alongside the pieces you add. The personal Dressing Room offers fitted looks when their pieces are available, plus combinations from your wardrobe. You can remove starter pieces and bring them back with **Add demo pieces**. Personal and demo outfits, plans and wear histories are stored separately in each browser.

## Main features

- **Fit Studio:** one standard standing model is used throughout The Wardrobe Edit. Demo outfits use complete generated photographs. Personal wardrobe combinations use a labeled 2D placement preview.
- **Build a Look:** add or remove pieces one at a time on the model. Demo selections switch from 2D placement to the full photograph when they match one of the four complete outfits. Demo outfits can be saved once they match a photograph. A new item replaces an existing item in the same category; a dress replaces top and bottoms. Layers and shoes can be added. Saved looks can be tried on again, and saving leaves the current look on the model.
- **Adjust photo:** outline a garment by dragging numbered handles or moving them with arrow keys. Add/remove points, use the whole photo, and adjust position, width, length and rotation. Placement is saved with that garment and survives backups. Changing the garment photo or category clears the old placement.
- **My wardrobe:** upload a garment photo or paste a product link. Matched links can show a retailer photo and a fitted model preview, including the graphite-grey lululemon Align 28″ leggings. Uploaded JPG, PNG and WebP photos are resized to 600 px before browser storage.
- **Style me:** suggestions use the current wardrobe, occasion, conditions, optional temperature and logged wear. Rainy results include a rain jacket. My Wardrobe shows a standard black rain jacket as a suggestion when no suitable layer is available.
- **Saved looks, planner and insights:** save combinations, plan dates, log actual wear, correct logs, inspect usage and download/restore JSON backups. Saving and planning do not record wear. Undo is available for the most recent successful change until reload.

## What the visual preview does

One intact base PNG plus transparent garment PNG layers, in base/bottoms/tops/outerwear/shoes order (a dress replaces separates). The pose canvas is 320 x 520 units; base and prepared garment PNGs share 984 x 1599 pixels. The standard model’s shoulders, waist, hips and ankles are fixed in `human-model.js`.

`studio-layers.js` prepares full-canvas PNGs from the existing transparent demo cutouts or outlined uploads, keeping garment adjustment and saved outfits available. For real clothes, clean front-facing transparent cutouts give the best results. This is 2D outfit styling, not fabric simulation or size prediction. See [the rendering and asset guide](docs/fit-studio.md) and [generation prompts](assets/studio/PROMPTS.md).

## Storage and privacy

- `fitcheck-v1`: personal clothing, outfits, plans and wear history.
- `fitcheck-demo-v1`: demo clothing, placements, outfits, plans and wear history.
- `fitcheck-mode`: remembered demo/personal workspace selection.
- `fitcheck-display-name`: optional first name for the closet greeting on this browser.
- `fitcheck-avatar-v1`: legacy browser storage from earlier versions. The current website does not read or update this record.

Uploaded photos stay in this browser. There is no account, cloud sync, shopping integration, live weather or analytics upload. Demo images ship with the website.

Storage quotas/private browsing/clearing browser data can affect persistence. Save failures retain the previous state and report an error. Demo backups are labeled and cannot be restored into the personal workspace. Reset demo applies only to demo data.

Earlier retailer/illustrated examples are retained only for backup compatibility, marked unconfirmed and excluded from personal styling and previews. Their external image URLs are never fetched. Review them in My wardrobe to upload a photo of an actual owned piece or remove the earlier example. Existing uploaded photos, IDs, outfit references and wear dates are preserved.

## Files and checks

- `index.html`, `style.css`, `atelier.css`: structure, forms, layout and visual design.
- `script.js`, `experience.js`: wardrobe, outfits, storage, recommendations, planner and backups.
- `core.js`: validation, ownership, dates and suggestion rules.
- `temperature.js`: optional-temperature validation and condition-conflict checks.
- `human-model.js`, `assets/studio`: standard model imagery and fixed garment anchors. Older `assets/human` files are unused by the renderer.
- `atelier.js`: initializes the standing model previews. `avatar-core.js` retains the historical model profile helpers for tests.
- `tryon-core.js`, `studio-layers.js`, `tryon.js`: garment selection, anchor-based placement, same-canvas PNG preparation, layering and the placement editor.
- `demo.js`, `assets/demo`: isolated demonstration wardrobe and original generated images.
- `tests`: regression checks. Run `node --test tests/*.test.js` with Node 18+.

Rendering tests cover single-base rendering, PNG dimensions, fixed anchors and same-canvas garment preparation. See [the Fit Studio guide](docs/fit-studio.md).

Temperature is optional. Unrealistic values show an inline error. When a valid temperature conflicts with the selected conditions, choose Switch conditions or Continue anyway; conditions are never silently replaced. Conditions offer Cold, Mild and Hot. Rain expected is a separate checkbox, so cold and rainy requests include a layer plus a reminder to check rain protection. Fahrenheit/Celsius buttons convert the entered reading. Formal is available when adding clothing, saving outfits and filtering; formal suggestions require pieces, shoes and any required layer explicitly tagged Formal. Unit changes preserve the original entered reading for validation and condition classification.

See `docs/temperature-scenarios.md` for the temperature story and its verification records.

## Outfit agent test harness

Story (draft): As Khushi, I want outfit recommendations from clothes I own, suited to my occasion and entered conditions, so I can rediscover my wardrobe without buying more clothes.

The separate local [FitCheck agent harness](fitcheck-agent-harness/README.md) provides manual role-play with fictional wardrobe data, a draft rubric and six labeled draft Given-When-Then cases. Review its [agent brief](fitcheck-agent-harness/my-agent.md) before treating those drafts as team acceptance criteria. It does not connect to personal browser data. A private GitHub repository for the harness has not yet been created.

## Publishing

The [live demo](https://lunamarrero5-bit.github.io/GHL/) publishes from `gh-pages` at `/ (root)`. Include all app scripts, styles and assets when updating that branch, and preserve the Class 14 handout at `class-14.html` and `class-14.pdf`. Verify the live site after the branch deploys.
