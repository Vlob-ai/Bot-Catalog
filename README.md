# Vid’s characters

Original characters by Vid. Fan characters belong to their respective owners and are unofficial.

Visitors can browse profiles and collections without an account. Requests open public GitHub issues. There is no contact address on the site.

## Before the first upload

1. Open your GitHub account menu, then **Settings → Emails**.
2. Tick **Keep my email addresses private** and **Block command line pushes that expose my email**. Confirm the noreply address GitHub shows you. Do this before creating any commits.
3. After preview approval, choose a public repository name. Put the account and repository together in **repository.txt**, separated by a slash. That one value sets both the standard GitHub Pages address and the request links.
4. Create the empty repository with Issues enabled, then create the **scene request** label in **Issues → Labels**.
5. Open **Settings → Pages** in the new repository. If the source selector is available, choose **GitHub Actions** before the first push. If it is unavailable on the empty repository, return here after the push.
6. The web uploader accepts up to 100 files at a time. For the first upload, a single Git push is simpler. Open a terminal in the reviewed catalog folder. After approval, initialize Git and set the author for this repository only.

   ```sh
   git init -b main
   git config --local user.name "Vlob-ai"
   git config --local user.email "<your GitHub noreply address>"
   git var GIT_AUTHOR_IDENT
   ```

7. Check that the author uses the noreply address above before committing. Include the hidden .github directory. Leave out public, previews and review files. Commit the reviewed sources, connect the new repository and push main. Complete any GitHub sign-in prompt yourself.
8. If Pages could not be configured earlier, select **GitHub Actions** now in **Settings → Pages**. The first run may show red. Open **Actions → Character gallery**, select the failed run and choose **Re-run jobs → Re-run all jobs**. If no run started, choose **Run workflow** on main.
9. Check the published gallery, a collection and a scene request without submitting it. Verify the form, title, bot filename and label.

## Clean a picture in the browser

GitHub keeps old files in history. The build checks pictures and cleans the published copies, but it cannot undo an earlier upload.

1. Open **clean.html** locally in Chrome or Edge. After publication, you can also open clean.html next to the gallery’s index.html.
2. Choose your picture. The browser redraws it locally without sending it anywhere. Choose **Download clean picture**. Only upload the downloaded WebP. Give it a short filename such as suzie.webp.
3. This creates a still. To keep an animation, use a metadata-free WebP or run `python art.py portrait.gif` locally with the requirements installed. Rename the new clean WebP before uploading.

The site makes a 480-pixel thumbnail and a large WebP up to 1200 pixels wide. Small pictures keep their native size. The animation plays only on request. Very large animations over 160 frames or 8.5 MB after conversion use a still.

## Add or edit a character in GitHub

1. Open **bots → Add file → Upload files** and upload the cleaned picture. Then choose **Add file → Create new file**. To edit an existing file, open it and click the pencil.
2. Use a short lowercase filename like **suzie.md**. Use letters, numbers and hyphens. **Never change a bot’s filename after launch.** DreamJourney comments link to that address. Editing the display name, bio or art is fine. The site root is https://vlob-ai.github.io/Bot-Catalog/ and the path is case-sensitive. For example, bots/suzie.md always gives https://vlob-ai.github.io/Bot-Catalog/b/suzie.html. Share that .html address. The build also writes b/suzie/index.html so the same profile works at b/suzie/ and via normal directory redirection at b/suzie. Never reuse a retired filename for a different bot. Removed profiles get the site’s custom 404 page with gallery and search links.
3. Copy **copy-me.txt**. Fill in the name, public hook, DreamJourney link, picture filename and any tags you want. The tags line is optional. Separate tags with commas and reuse existing spellings. Use Scenario for a playable setting. The search line is optional too. Either /app/creation/ID or /app/create/bot/ID works. Check that the bot is public. The site always links to its public page.
4. Match picture names exactly, including capital letters. JPG, JPEG, PNG, WebP and GIF extensions work in any case. For multiple pictures, separate names with commas. The first is the cover. Leave pictures empty for a type-only cover.
5. Put a fan work’s title in source. Use more_url for an optional secure cast page. Keep unused field names with empty values. The hook can stand alone. For a bio, leave a blank line after the fields and one between paragraphs. Use public material only and skip spoilers.
6. To show scene art under the bio, add an optional scenes line above the blank line: `scenes: becky-two-mugs.webp = Two Mugs | becky-second-leg.webp = Second Leg`. Put | between scenes. Use the public scene title and a separate cleaned picture for each. Wide 16:9 pictures fit best. Up to 16 scenes.
7. Commit and check **Actions → Character gallery**. A failed run leaves the previous site in place. Open the failed build step and look for “Please fix”.

Review every upload for privacy, attribution and suitability. Keep explicit material, graphic violence, real-person likenesses and sexualized young-looking subjects out.

## Collections and removal

Membership lives only in **collections.json**. In the chosen collection’s order list, add the filename without .md in quotes. Separate entries with commas. A character may appear in several lists. To make a collection, copy an existing object, then change its id, name, description and order.

To remove a character, take its filename out of every list, delete its .md file and remove any unused pictures. Delete empty collections too. For related changes, press the period key on the repository page to open the GitHub web editor and commit the edits together.

## Build locally

Use Python 3.13 in this folder.

```sh
python -m pip install -r requirements.txt
python -B build.py --check
python -B build.py
```

Open **public/index.html**. The build replaces the generated public folder. To also make a single-file review copy outside the repository, run `python -B build.py --preview ../preview.html`. The offline copy uses smaller pictures and sampled animation frames. It opens local dialogs for requests and outbound links.

Anybody and Barlow are self-hosted subsets. Their SIL Open Font Licenses and copyright notices are included in **fonts**.

## Search and tags

The gallery ranks the public name, search terms, tags, collection names, fan source, hook and bio locally. No accounts, model calls or search service. Use the collection menu and tap tags to narrow results. Counts include close matches. Share the resulting gallery URL. For example, `index.html?q=wizard&tag=Fantasy&tag=Male` selects both tags. Profile URLs stay the same.

Use up to 24 tags of up to 40 characters each. Leave the line blank or omit it to skip tags. Use only public descriptions or public DreamJourney tags. The ordinary build reads the Markdown files directly. There is no index to maintain.

### Optional search words

Write a single optional `search:` line above the blank line in a bot file. Omit it or leave it blank and ordinary search still works. Try 8 to 20 comma-separated words or short phrases. The limit is 20 phrases of up to 60 characters each. For example, Amos has `search: cowboy, outlaw, retired, carpenter, woodworker, riverboat, vigilante, rainy town, Astoria, western man, frontier`.

Think of words someone might remember after forgetting the name. Include the job, who the person is to the visitor, setting, personality, type of being and familiar series names where the public description supports them. Check whose family or job it is. Keep surprises out. **These words ship in public HTML**, even though the page doesn't display them. Use no private card text.

Thirty tags have buttons in the gallery and on profiles. Other tags still match searches. Use the exact spellings in the `chip_tags` list in `build.py` for buttons. Maintain shared vocabulary and known misspellings in `search.js`. Keep a real word out of the spelling list even if it resembles a popular name. Search terms work without running any extra tool.

### Optional local suggestions

In a local environment that already has GLiClass, Transformers, PyTorch and the GLiClass v4 edge weights, run `python suggest.py PATH_TO_LOCAL_MODEL ../suggestions.csv`. It runs on CPU with network model loading disabled. Choose a new output filename each time. It reads only the name, hook and public bio from the catalog. Inspect the confidence and supporting sentence before copying individual tags to the tags line. Check who the sentence describes, jokes and negation. Scores are model estimates. Keep review files outside the repository. GitHub Actions and the site do not use them.
