# Arcana

Arcana is a private, offline-capable tarot table built with React, TypeScript, and Vite. Draw from the 78-card Crystal Geometry tarot or 50-card Midnight Oracle deck, paste questions from ChatGPT, or choose a built-in layout. Arcana shows short upright and reversed meaning guides and calculates descriptive statistics. It leaves the interpretation to you.

[Open Arcana on GitHub Pages](https://mikenightengale.github.io/arcana/) · [Run locally](#run-locally) · [Reading statistics](#reading-statistics)

## Prepare a reading

| What you want to do | How to start |
| --- | --- |
| Draw cards without questions | In **Your Reading**, leave **Your spread** blank. Choose **10**, **20**, **40**, **60**, or any count from 1 to the number of cards remaining. |
| Use your own spread | Paste numbered or bulleted questions into **Your spread**. Open **Spread preview** to check the questions and draw count. |
| Answer questions manually | Choose **Yes / No** under **Question type**. Select **Answer questions** to skip shuffling. |
| Use a built-in layout | Open **Spread Library**, choose a preset, edit its questions, and select **Begin this spread**. |

To compare related readings, check **Retain statistics across readings** before the first draw. It starts unchecked.

### Use Midnight Oracle

Choose **Midnight Oracle** under **Reading deck**. It supports blank draws, pasted spreads, and five layouts in **Spread Library**: Shadow Journey, Gothic Mirror, Cathedral, Blood Moon, and Eternal Path. Revealed cards show a short meaning for their drawn orientation and a reflection prompt. Interpretations and prompts are paraphrased from the deck reference; the site uses 50 original ink-and-silver SVG illustrations, not scans of the deck. Choose **Midnight Oracle** in setup and open **Explore deck images** to browse the full illustrated deck.

The two decks keep separate remaining cards and retained statistics. Switch back to **Crystal Geometry** to resume its deck. Midnight Oracle has no tarot suits or Major/Minor Arcana, so its statistics omit those groups.

### Paste a custom or mixed spread

**Auto-detect** treats an unheaded list as manual questions when every question has yes/no phrasing. Choose **Tarot** to draw cards for those questions instead. For a mixed reading, use explicit section headings. Numbering can restart in each section.

```md
## Tarot Spread — “Current Direction”

1. **Current Energy**
   What is the dominant energy surrounding this situation?
2. **Support** — What support is available to me?

## Yes/No Questions — “Next Steps”

1. Do I have the information I need?
2. Is there a decision I can make today?
```

This example draws two cards and gives you two questions to answer with **Yes**, **No**, or **Other**. You can change your answers while the reading is active. Arcana ignores pasted card results and previous answers.

Plain questions, fully bold questions, and escaped numbering such as `1\.` or `1\)` also work. If the preview looks wrong, check that each position contains a question and that the tarot positions fit the remaining deck.

### Explore the Spread Library

The 12 presets cover Traditional, Relationships, Investigative, Guidance & Decisions, and Spiritual & Energetic spreads. Each includes suggested uses, a layout preview, and editable questions. Your selection and edits survive reloads.

For larger layouts such as the Celtic Cross, scroll horizontally on narrow screens or use the numbered position buttons below the layout to inspect each question and result.

## Shuffle, draw, and copy

1. **Shuffle the deck** randomizes the order and orientation of the remaining cards.
2. Press **Hold to shuffle** to cycle cards from the top to the bottom. Release to set the deck. Keyboard users can hold and release **Space** or **Enter**. Select **Shuffle again** to repeat. With one card left, the deck is already set.
3. Select **Draw cards** to reveal one card per tarot position. Only this step consumes cards. Answer any manual questions alongside the results.
4. Use **Copy reading** for the questions, card names, reversed labels, and manual answers in order. Unanswered questions appear as **Unanswered**. Preset exports also include the spread title, category, and position labels. For an open draw, you get a numbered card list.
5. Choose **Prepare another reading** to continue with the remaining cards. **Reset the Deck** restores every card in the selected deck. From the results screen, it also clears the current reading and returns you to setup.

**Copy statistics** gives you a separate text summary to paste into ChatGPT. Neither copy action includes the card meaning guides. If clipboard access fails, Arcana opens a dialog for manual copying.

## Reading statistics

Expand **Reading statistics** above the cards after a draw. Colored icons identify each row, and bars show the percentages. Manual answers are excluded. A reading with only manual questions has no statistics panel.

| Category | What Arcana counts | Percentage based on |
| --- | --- | --- |
| Orientation | Upright and reversed cards | All cards drawn |
| Arcana | Major and Minor Arcana | All cards drawn |
| Suits | Wands (amber), Cups (cyan), Swords (silver), Pentacles (emerald) | Minor Arcana drawn |
| Court | Pages, Knights, Queens, and Kings combined | All cards drawn |

For example, if a 10-card reading has six Minor Arcana and three of those are Cups, Cups account for **50%** of the suits. If all cards are Major Arcana, suit counts are zero and suit percentages are omitted.

### Compare related readings

**Retain statistics across readings** is off by default. When enabled in setup, Arcana counts subsequent draws together and includes two additional results in the panel and copied statistics.

- **Returning cards** lists cards in the current draw that appeared in earlier readings, with their total appearances including this draw. Upright and reversed appearances count as the same card.
- **Most frequent** lists every card tied for the highest session count, even if it was absent from the current draw. If no cards have repeated, Arcana reports the tie.

Drawn cards stay out of the deck until you reset it. To look for repeats, **reset the deck between readings and leave retention checked**. Reloading the page or resetting the deck preserves the counts. Unchecking the box clears them immediately and leaves the deck and setup unchanged.

## Deck gallery

Select **Crystal Geometry** (labeled **Explore deck images** for screen readers) to browse by Major Arcana or suit. Toggle motion, orientation, or front/back views. Select a card to enlarge it, press **Escape** to close it, and choose **Return to the table** to resume.

## Privacy and offline use

Arcana saves the deck, current spread, reading, manual answers, and retention preference in this browser's IndexedDB. With retention enabled, it also saves a reading count and per-card totals. It keeps no archive of past questions or readings. There are no accounts, analytics, server-side reading storage, or automatic transfers to ChatGPT.

Saved state belongs to the browser profile and site address. Local development and GitHub Pages have separate saves. Restarting Vite preserves the deck. Clearing site data removes the save.

Load Arcana online once and let the service worker cache the app and deck artwork. You can then use the table offline and install it as a standalone app where supported. Select **Update** when a new version is available.

## Run locally

Use Node.js 22.12 or newer and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite (usually `http://localhost:5173`). The development server includes the PWA service worker. Stop it with **Ctrl+C**.

### Test and build

```sh
npm test
npm run build
npm run preview
```

The build type-checks TypeScript and writes the production site to `dist/`. Open the preview URL under `/arcana/`.

### Customize the table

- [Spread definitions](src/tarot/spreads.ts) contain preset metadata, questions, meanings, and layout coordinates for 112 × 180 cards. Stable position IDs keep results aligned when draw and display order differ. [SpreadLayout](src/tarot/SpreadLayout.tsx) renders previews and results.
- [Reading statistics](src/tarot/statistics.ts) calculates the distributions, session counts, and statistics export. [Reading formatter](src/tarot/formatter.ts) handles the separate reading export.
- [Deck manifest](public/decks/cathedral/deck.json) defines card identities and visual metadata. [Meaning guides](src/tarot/meanings.ts) are maintained separately.

### Deploy to GitHub Pages

Set the repository's Pages source to **GitHub Actions**. Pushes to `main` trigger the [Pages workflow](.github/workflows/deploy-pages.yml), which installs dependencies, runs tests, builds, and deploys the site.

[Vite configuration](vite.config.ts) sets the production base path and PWA scope to `/arcana/` and creates a `404.html` fallback for direct gallery links. If you self-host at a different path, change `pagesBase` before building.

### Copy Reading options

Open **Copy reading options** on a completed card reading to choose names and
orientations only, the drawn orientation's meaning, or both meanings. You can
include spread guidance and, on Midnight Oracle, reflection questions separately.
Arcana remembers your choices per deck in this browser. Midnight Oracle defaults
to the drawn orientation's built-in meaning and any predefined spread guidance,
without reflections. Traditional Tarot's default copy format is unchanged.

#### Private Midnight Oracle guidebook

In a Midnight Oracle reading, open **Copy reading options → Private
Guidebook** and choose **Import private guidebook**. Select your original UTF-8
`.txt` reference with all 50 numbered cards (Upright, Reversed, Reflection)
followed by the **CARD SPREADS:** section and all five named spreads. An invalid
file does not replace a previously imported one.

The imported text stays in this browser's IndexedDB and is used in readings
and in the Copy Reading modes you select. It survives reloads, deck resets and
updates on the same site. Import again on another device or browser, or after
clearing site data. Use **Replace imported guidebook** to change the data or
**Remove imported guidebook** to return to the built-in summaries. Copying
places the selected text on your clipboard; Arcana does not upload the file.
