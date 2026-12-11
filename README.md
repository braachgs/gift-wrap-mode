# Gift Wrap Mode

**An idea by Emma Gagné.** Free, from a teenager's idea.

A lot of families share one Amazon account, so anyone in the house can open the order page and see what you bought them. Gift Wrap Mode covers holiday orders on Amazon.com order pages with wrapped gift boxes. You can still see that something is on its way. You just can't see what.

- Press and hold a box to unwrap it.
- "Wrap it back up" covers it again.
- Orders placed on or after Nov 1 stay wrapped until Dec 26. Change both dates from the toolbar icon.
- Older orders show normally, and next November it switches back on by itself.

Not affiliated with Amazon.

## Install

**From the Chrome Web Store (recommended):** [Gift Wrap Mode on the Chrome Web Store](https://chromewebstore.google.com/detail/gift-wrap-mode/jhhhhbeblehnhjfknjjcigjnkoolekgi). One click, and it updates itself.

**From this repository (Developer mode):**

1. Download this repository as a ZIP (green **Code** button, then **Download ZIP**) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the unzipped folder, the one with `manifest.json` in it.
4. Pin the gift icon from the puzzle-piece menu to reach the settings.

## What it covers

- Your Orders list, including its tabs and order search results
- Order details pages
- Track package pages (photo only; that page shows no order date, so every item there is wrapped while the season is on)

Amazon.com only, in desktop Chrome.

## What it doesn't cover

Order and shipping emails, the Amazon phone app, Alexa announcements, the Buy Again tab, the cart, invoices, recommendations and browsing history. It also only works in the Chrome profile it's installed in.

## When it breaks

Amazon changes its pages from time to time. If Gift Wrap Mode finds something it was hiding but no longer recognizes, it shows that item instead of leaving a blank space, and a small notice asks you to email **giftwrapmode@gmail.com**. Please do, and we'll fix it.

## Privacy

When you install it, Chrome warns that it can "read and change your data on www.amazon.com." Chrome shows that for any extension that changes how a site looks, and the warning can't be narrowed to just the order pages. Gift Wrap Mode only runs on Amazon.com order pages, and you can read every line of its code here.

Nothing leaves your browser. The extension reads the order pages it runs on only to decide what to cover, and it saves nothing but your settings. See [PRIVACY.md](PRIVACY.md).

## How it works

- `wrap.css` hides product photos and names on order pages from the first paint, so nothing flashes before the script runs.
- `wrap.js` finds each item, checks the order date, and either adds a gift box or marks the item open. A MutationObserver handles content Amazon loads later, and a periodic check shows anything it couldn't handle.
- `settings.js` holds the season dates and the support address; `popup.html` is the toolbar settings.
- Permissions: `storage` for your settings, plus access to Amazon.com order pages only.

If boxes stop appearing, the selectors in the `ADAPTERS` list near the top of `wrap.js` need updating. Pull requests are welcome.

## License

MIT. See [LICENSE](LICENSE).
