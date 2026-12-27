# Development Log

Devlog was shortened and reworded on 12-26, then ClaudeCode went through and checked.

## 2026-11-27

- Started the project from an Angular skeleton, the pages are just placeholders for now.
- Added the Supabase client but it's not connected to anything, the local environment file only has fake values.
- The Angular CLI added a file replacement that would've hidden the Supabase settings. Noticed it while going through the generated files and took it out.
- There were no tests at all so I added one that just checks if the app starts. Doesn't really test anything useful yet, need real ones later.
- Build ok. No real products, no routines, no backend.

## 2026-12-01

- Went through the professor's feedback and wrote all the requirements down in AGENTS.md so nothing gets forgotten.
- README now says what's actually done and what's only planned.
- Only docs today, no code.

## 2026-12-01 (implementation started)

- First version of the ingredient parser: reads the ingredient list and figures out the base (water/silicone/oil), actives and allergens. If the list is missing or too short it says unknown instead of guessing.
- Removing everything in brackets broke `bis(tripeptide-1) copper acetate`, because there the brackets are part of the name. Fixed.
- Another one: anything ending in -ate counted as oil, so sodium hyaluronate was an "oil". Uses a list of actual oil names now.
- Tests use real ingredient lists from the brands' websites. 19 passing, build ok.
- Not connected to any page yet.

## 2026-12-03 (previous session)

- Routine builder works now, AM and PM. Every step is optional and you can type in your own product if it's not in the catalog. Only saves in memory for now.
- First version of the compatibility engine: active combos, no SPF in the morning, step order, base mismatches, allergens, expired products. Every warning has a source link and a severity label.
- Allergen warnings used to be one big warning, but then there was no way to give each one its own source, so they got split up by category.
- Moved Eyes & Brows and Lips before Setting Spray, makes more sense for setting spray to be last.
- Added the JSON with 234 products plus an import script and a migration for it. Only did a dry run, nothing is in the database yet. Also the products have no ingredient lists yet, so the checks can't do much with them.
- 37 tests passing, build ok.

## 2026-12-03 (later session)

- Catalog has search and filters for category and price. They're saved in the URL so you can refresh or share the link.
- Products are still only in memory, no database.
- 43 tests passing, build ok.

## 2026-12-09

- Demo login, just a button that logs you in. Not real accounts yet.
- Shelf works: add, remove, write notes. It warns you if you leave without saving the notes.
- Catalog loads the 234 products from the JSON file now.
- Put it on Vercel: https://glow-logic.vercel.app. Connected to GitHub so it deploys by itself on push.
- The Vercel build failed at first because the environment file is gitignored, so it didn't exist there. Uses the placeholder file now.
- Added allergies on the profile page and the footer with "Not Medical Advice" and the data sources.
- Trending shows some skincare products from the catalog. There's no real popularity data so it doesn't pretend to have any.
- 48 tests passing, build ok.

## 2026-12-12

- Product cards now say when there's no ingredient list, so it's clear the checks are limited.
- 50 tests passing, build ok.

## 2026-12-19

- Tried to get the ingredient lists from Open Beauty Facts automatically. The first script had the wrong file path and could mix up products from the same brand, so it had to be changed quite a bit.
- Now it's npm run enrich:inci. Only takes a match if the brand and name really fit, and never overwrites what's already there.
- Only got 21 of 234 though, the rest had no good match and I didn't want guessed ingredients in there, so i had Claude collect the rest from Open Beauty Facts in batches. It returned about 200, and the rest were manually checked later on.
- 50 tests passing, build ok.

## 2026-12-22

- Added more ingredient lists, mostly from the Claude batches, 68 of 234 now. Some are only partial or for a different version of the product, so they still need checking.
- Looked for duplicate products, didn't find any.
- The tretinoin cream has two strengths in the name but the ingredients are only for 0.05%, have to fix that.
- Removed the pharmacy price tier because only one product used it, it's under drugstore now.
- Login is still the demo one and nothing gets saved, that's next.
- 52 tests passing, build ok.

## 2026-12-23

- Made the homepage, shows how many products, shelf items and routines there are.
- New menu, three lines button that opens on the left side instead of the dropdown.
- Took Skin Prep out of the makeup steps and split Blush and Bronzer. Each dropdown only shows products for that step now.
- Catalog can be filtered by skincare or makeup step.
- Marked 31 products where the ingredients weren't fully verified.
- Tested the warnings with real products from the catalog. Tretinoin and one type of vitamin C were missing from the parser so they got added.
- Some css, colors and fonts.

## 2026-12-23 (data normalization)

- All 234 products have ingredients now, finally.
- Cleaned up the source names so they're all written the same way: 205 Open Beauty Facts, 14 Incidecoder, 6 Skinsort, 8 added manually.
- Deleted the extra copy of the JSON that nothing was using.

## 2026-12-24

- Real login, demo login is gone. Supabase email + password, stays logged in after refresh, profile is only for logged in users.
- Set up the Supabase project and the Vercel variables. Made an account on the live site and it works, also sign out. The confirmation link works on a phone too.
- Shelf, routines and allergies now save to the account. Ran the migrations in the SQL editor, row level security is on so everyone only gets their own rows. Checked on the live site that everything is still there after a refresh.
- Got one random HTTP 400 in the console while testing the profile, no idea from what. Page worked fine, look at it if it comes back.
- Updated the ingredient data and went through the 31 products that were marked as unverified, their source is now Incidecoder.
- Compared all the makeup to the Makeup API, only the Benefit Hoola bronzer was an exact match so only that one is credited to them.
- Looked up a few ingredient names in CosIng (retinal, retinol, etc.), they match what the parser has. Didn't get through all of them.
- The migration for ingredients_source is written but NOT run on the real database yet.
- 65 tests passing (before the database part).

## 2026-12-26

- Change request from the professor, two parts: tell the user when saving the shelf fails, and make the tests run on a fresh copy.
- Part 1, failed saves were silent. The shelf and routines save through one shared service now. If something doesn't save, it undoes the change and shows a message, so the app always matches what's really in the account. Later did the same for loading, because a shelf that failed to load just looked empty. It has a "Try again" button now.
- Found out a failed load could also delete stuff (clicking one allergy would overwrite the whole saved list), so that's blocked until everything is loaded.
- Part 2, the tests needed an environment file that only the build creates. They have their own config in angular.json now that doesn't need it.
- The parser didn't understand Aqua/Water, so only 6 of 234 products counted as water based and 147 were unknown. Fixed, now it's 117 water, 51 silicone, 45 oil, 21 unknown.
- Coconut oil was "unknown" because lists under 3 ingredients count as incomplete. One pure oil now counts as oil based, which is a small exception to the rule in AGENTS.md.
- 6 more allergy groups (parabens, sulfates, bee products, dyes, metals, propylene glycol). Ran the migration for it.
- Finished the CosIng check from 12-24, this time for every ingredient in the catalog (1316 names). 1209 match exactly, the rest are mostly stuff like Aqua/Water or color names. A few I still couldn't confirm.
- It did find some things: 4 UV filters and a silicone the parser didn't know, 3 typos in the product data, and a lot of fragrance allergens the EU added in 2023 (menthol, vanillin, linalyl acetate...). All added, 2 products get a fragrance warning now that didn't before.
- Left benzyl alcohol out of the fragrance group even though it's on the EU list, because it's mostly there as a preservative.
- Allergy warnings show on the shelf too now, not only in routines.
- Saved routines can be edited and deleted.
- Expiry warnings actually work. The check was there the whole time but you couldn't enter an opened date anywhere. Now it's the day you add the product and you can change it.
- Sign up asks for a name, it shows in the side menu. Sign out moved to profile.
- Took the "Not Medical Advice" card off profile and routines since it's already in the footer on every page.
- Front end/css changes: all pages match Home now, fixed the phone layout, base color dots on product cards, rounded corners, button and warning colors. Catalog shows 24 products at a time because it was way too long on a phone.
- Went over the 500 kB limit while doing the css, moved the Home styles out of the global file and it's just under again (499 kB).
- Asked the professor about removing Trending, he said to keep it since it already works. So only the products changed: it was just the first 12 skincare ones, now it's one popular product for each routine step (15).
- Picked those with Claude Code from what we could find online: mostly Amazon US sales estimates from ASINSIGHT (July and August 2026). Foundation, blush, bronzer and lips are based on brand or Sephora numbers instead, because the Amazon lists didn't really cover ours. It's a fixed list, so it won't update by itself.
- Catalog has the two filters from the proposal that were still missing: base, and hiding products with ingredients I avoid. Both are in the URL (?base= and ?allergySafe=true).
- Products with something you avoid get a red High Risk box in the catalog and on Trending, it opens to show the exact ingredients and the source.
- The hide filter also hides products with no ingredient list, because nothing was checked there so it can't be called safe. If your allergies didn't load it says so instead of pretending it filtered.
- Dropped the skin type setting from my proposal. None of the checks use it, they only look at the ingredients and what was marked as avoided, so it would just be a field that does nothing. Making it useful would need new rules with sources for each skin type, and there's no need to do that properly.
- Catalog has a "Try again" button now too if the products don't load.
- After logging in (or confirming a new account) you land on Profile instead of Home, so you can pick your allergies right away. The proposal had it going back to the page you came from, but this is simpler and more useful for a new account.
- Skipped page numbers in the catalog link (?page=1 in the proposal), the "Show more" button already does that job.
- Did the first nice to have, safe alternatives. When a routine has a warning it suggests up to 3 products from the catalog for that step, with a button to swap them in. It puts each product into the routine and runs the normal checks again, so there's no second set of rules.
- Eyes, lips and bronzer steps mix different things, so it only suggests the same kind of product there (a mascara for a mascara, not a brow gel).
- It was slow on a full routine because it kept reading the same ingredient lists over and over, so it remembers them now.
- Second nice to have, saved routines have a Print button. It prints a checklist with only the steps you use, no menu or forms, and you can save it as a PDF to send to someone. With all 15 steps the last line went to a second page, so I made the spacing smaller.
- Clicking "Use this" in the alternatives made the page jump up to the warnings. Now it stays where you were.
- Checked accessibility. Grey text and the focus outline were a bit too light so I made them slightly darker, every page has its own tab title now, and with the menu open Tab stays inside it. Also fixed the names screen readers get for the "Use this" buttons. Automatic check (axe) finds nothing now.
- 152 tests passing, build ok. Also clicked through in a test browser with a fake server, not the real database.

## 2026-12-27

- Professor's feedback: a lot of the products labelled Open Beauty Facts can't be found there. The label was already on every product before there were any ingredient lists, and my cleanup on 12-23 turned some notes with the real source into plain "Open Beauty Facts".
- **The ingredient lists are finally accurate.** 229 of the 234 match the product's page by at least 80%, and 153 of those match completely. The other 5 are the coconut oil (just one ingredient) and 4 lists from my earlier notes.
- Checked all 234 lists with Claude Code against Open Beauty Facts and Incidecoder, and the ones that weren't there against the brands' own sites and a few others. Some sites block scripts, so not everything could be checked there. A site only gets the credit if the same product is there and at least 80% of the ingredients match.
- Where they're really from: 165 Incidecoder, 35 Open Beauty Facts (it was 184, I mixed them up), 18 the brand's own site, 1 Skinsort and 15 "Manually added". 14 of those have the real source in the note, the last one is just coconut oil.
- Replaced 25 lists that were incomplete or didn't match the product's page. That changed some warnings too, for example Maybelline Lifter Gloss has fragrance now.
- Renamed 3 products to the one their list really belongs to: the NARS foundation is Natural Matte, the Armani one is the newer Natural Glow Blurring, and the Tretin cream is actually A-Ret Tretinoin Gel.
- Checked the last 5 by hand and found 4. The KIKO lip gloss got a new list. The Garnier toner and the KIKO lip pencil had the wrong name, and the Catrice blush was discontinued so it's the Marbled Blush now. The Malena lip liner isn't anywhere online, so I switched it with the Catrice Plumping Lip Liner.
- Suggested alternatives go by product name, so "lip pencil" counts as a lip liner now too (for the renamed KIKO one).
- The app doesn't fall back to Open Beauty Facts anymore when a product has no source, and Incidecoder is in the footer.
- The result for every product is in supabase/seed/source-check.csv, with a link to the page for all except 5.
- The products table was never created in Supabase, only the ones for accounts. The app reads the catalog from the JSON file anyway, so I left it like that.
- Checked the new ingredient names from these lists in CosIng too. It's 1327 names now and 1218 match exactly. That found 2 misspelled ones (Tocopheryl Acetate and Caprylic/Capric Triglyceride), fixed both.
- Signed in again with an existing account on the live site too, that was the last login check left.
- Professor also said the templates should be in their own HTML files, so I moved all 16 out of the components, a few at a time. Nothing changed in how the app looks or works, I compared the build before and after each group.
- Split the routine page into smaller components: saved routines, the warnings with the alternatives, and one step (it was written out twice, for skincare and makeup). The page keeps the routine itself and the parts tell it what was clicked. It was 795 lines with the template inside, now it's 330 plus a 132-line template. Compared it with the old version in the browser on desktop and phone width and it looks and works the same.
- "Add a custom product" was stretching the other steps in its row. Fixing the stretch still left a big empty space next to it, so now it opens as a small panel over the page and nothing moves. It closes after the product is used or when you go to another field.
- 154 tests passing, build ok.

## 2026-12-27 (later session)

- Fixed printing a saved routine. On my phone, turning the preview to landscape showed the normal page instead of the checklist, and it didn't come back. The page removed the checklist as soon as the browser said printing was over, and it looks like phones say that every time the preview is redrawn. Now it stays until you touch the page or press a key.
- A full routine went to a second page in landscape, so skincare and makeup are next to each other there.
- Tried it on real phones after the push. Turning the preview works on both now, but the iPhone still had one long column on 2 pages in landscape, and Android printed an empty second page.
- iPhone: Safari decides what's landscape from the screen and not the paper. The checklist goes by how wide the paper is now, and the text is a bit smaller.
- Empty page: the app was always at least one full screen tall, also on paper. Firefox on the computer did the same thing. Took that out for printing.
- My first check used the wrong font because the test browser had no internet, so that one didn't count for much. Did it again with the real fonts in Chromium, Firefox and WebKit (what Safari uses), with all 15 steps and the longest names on A4 and Letter. Always one page. Still have to try the second fix on the phones.
- Removed a few css lines that did nothing, to stay under the 500 kB limit.
- 155 tests passing, build ok.

## AI usage

- Used AI for a big part of the code, so here's everything in one place instead of a line for every day.
- Copilot (November 27 to December 24): the Angular setup, first version of the parser and its tests, the routine builder and warnings, catalog filters, demo login, shelf, loading the products, Vercel setup, the import script and migrations, and saving to the account. Also docs.
- Gemini: planning the architecture, some docs, and the first version of the Open Beauty Facts script. Copilot had to change it to fit the project.
- Claude: collected most of the ingredient lists in batches. They were supposed to be from Open Beauty Facts, but most of them match Incidecoder (see 12-27).
- Claude Code: pretty much all the code from the 26th. Fixing the failed saves and the parser, editing routines, shelf warnings, expiry dates, the css and phone layout, the CosIng check and the tests. On the 27th it checked where every ingredient list came from, fixed the labels, replaced 25 of the lists, made the lip pencil fix, moved the templates into HTML files, split the routine page and fixed the printing.
- What I did: decided what to build and how it should look, told the tools what to do, tried the app and asked for changes when something was off. I also added 8 of the ingredient lists by hand, looked up 5 more on the 27th, and ran the account migrations in Supabase.
- The instructions I gave the agents are in AGENTS.md.
