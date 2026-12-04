# Product and Feature Guide

## Marketplace

- Landing page with an auction introduction, marketplace trust points, and featured lots.
- Responsive product grid with category filters, text search, and sort options for ending time or bid count.
- Favorites can be toggled from a card or product page, filtered from the header, and persisted in browser local storage.
- Auction cards show the current price, bid count, condition, lot category, and a high-contrast hours:minutes:seconds countdown.
- Search checks the title, category, seller, condition, and translated product title/condition.
- Layout adapts to mobile screens, including a collapsible navigation menu and horizontally scrollable category filters.

## Product pages

Each lot has a shareable `/product/:id` route. The page includes:

- Product image gallery with selectable thumbnails.
- Localized product name, category, condition, and descriptive copy.
- Curator/seller information and a verified indicator.
- Live demo countdown, current bid, bid count, and next suggested bid.
- Custom whole-dollar bid entry with a $25 minimum increment.
- Bid history for bids placed in this browser, including bidder and localized timestamp.
- Prominent seconds-level auction timer with an urgent visual treatment during the last hour.
- Auction facts panel with the opening bid, minimum increment, bid count, current high bidder, and localized closing time.
- Shipping panel with the demo's free insured shipping, dispatch, delivery estimate, and tracking notice.
- Product story and structured specifications: material, dimensions, origin/era, and included items.
- Save-to-favorites action and links back to explore.

Unknown numeric product IDs show a localized not-found state.

## Accounts and bidding

- `/login` opens the sign-in dialog; `/signup` opens the account creation dialog.
- Both views share a modal form and allow switching between sign-in and sign-up.
- Form fields use browser validation, including email format and a minimum eight-character password.
- Guests who try to bid are sent to sign-in; successful demo submission returns them to the previous route.
- Demo users can sign out from the header.
- `/profile` shows editable demo display name, saved finds, this-session bids, and the user's listings.
- `/create-auction` provides a validated listing form; a created listing appears in the marketplace and has its own product route.
- Bid actions accept the entered amount when it is at least $25 above the current bid.
- Demo bids, bid counts, current prices, bid history, saved finds, and created listings persist in local storage.

These are demonstrations only. Form submission does not validate credentials or create a server account. Local bid history does not represent other bidders or synchronize with a live auction. Created auctions do not have backend moderation, payment, or fulfillment.

Shipping details are static frontend copy for preview purposes. They do not calculate a real delivery promise, create a shipment, or provide shipment tracking.

## Language and formatting

The header language selector offers:

- English (`en`)
- Vietnamese (`vi`)
- Chinese (`zh`)
- Japanese (`ja`)

The selection applies across marketplace, product, account, empty-state, and auction labels. It updates the document language, page title, meta description, and currency formatting, and is saved as `found-language` in local storage.

## Accessibility

- Buttons and links have accessible names; icon-only controls use labels.
- Forms use native labels and input validation.
- The authentication dialog uses dialog semantics and can be dismissed by its close button or clicking the backdrop.
- Interactive elements have visible keyboard focus styles.
- Reduced-motion preferences are respected in the stylesheet.

## External assets

Product and hero photographs are served from Unsplash URLs. The UI loads DM Sans and DM Serif Display from Google Fonts.
