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
- Checked all 234 with Claude Code, against the full Open Beauty Facts export and the Incidecoder pages. A site only gets the credit if the same product is there and at least 80% of the ingredients match.
- Only 35 lists are really from Open Beauty Facts (it was 184). 143 match Incidecoder, I mixed them up, 39 are "Manually added", 16 are from the brand's own site and 1 is from Skinsort.
- 51 of the manual ones couldn't be traced to anything at first. 9 others got their real source back from the old notes in git.
- Searched again for those 51, this time also on the brands' own sites. 13 are on the brand's site, 9 on Incidecoder and 2 on other sites. 2 have the list of a different product or version (Tretin cream and the Armani foundation). For 20 the product's page has a different list, and 5 didn't turn up anywhere.
- 3 of those 20 are just incomplete (Dr. Althea, Maybelline Lifter Gloss, Dior Lip Glow Oil). Some sites block scripts, so those weren't checked.
- 11 of the products that were marked as Incidecoder didn't match a page there, so those changed too.
- Went over the Skinsort, brand site and hand-added ones again too. 5 of the 6 Skinsort lists are also on Incidecoder, and 5 of the 7 manual ones turned up on a site.
- The list for the NARS Natural Radiant Longwear Foundation is actually from their Natural Matte one, so I renamed the product to that.
- The app also used Open Beauty Facts as the default when a product had no source, took that out. Added Incidecoder to the footer.
- Every product with its match and link is in supabase/seed/source-check.csv.

## AI usage

- Used AI for a big part of the code, so here's everything in one place instead of a line for every day.
- Copilot (November 27 to December 24): the Angular setup, first version of the parser and its tests, the routine builder and warnings, catalog filters, demo login, shelf, loading the products, Vercel setup, the import script and migrations, and saving to the account. Also docs.
- Gemini: planning the architecture, some docs, and the first version of the Open Beauty Facts script. Copilot had to change it to fit the project.
- Claude: collected most of the ingredient lists in batches. They were supposed to be from Open Beauty Facts, but most of them match Incidecoder (see 12-27).
- Claude Code (December 26 and 27): pretty much all the code from the 26th. Fixing the failed saves and the parser, editing routines, shelf warnings, expiry dates, the css and phone layout, the CosIng check and the tests. On the 27th it checked where every ingredient list came from and fixed the labels.
- What I did: decided what to build and how it should look, told the tools what to do, tried the app and asked for changes when something was off. I also added 8 of the ingredient lists by hand and ran the migrations in Supabase.
- The instructions I gave the agents are in AGENTS.md.
