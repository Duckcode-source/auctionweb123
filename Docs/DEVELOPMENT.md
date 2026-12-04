# Development Guide

## Requirements

- Node.js supported by the installed Vite 8 toolchain.
- npm.

## Install and run

Run commands from the `client` directory:

```sh
npm install
npm run dev
```

The Vite development server prints the local URL when ready.

## Build and lint

```sh
npm run build
npm run lint
npm run preview
```

`build` creates the production site in `client/dist`. `preview` serves that production build locally.

## Application structure

- `client/src/main.jsx` mounts React and wraps the app in `BrowserRouter`.
- `client/src/App.jsx` contains the marketplace, product route, authentication modal, demo state, and shared layout.
- `client/src/i18n.js` contains supported locales, interface messages, translated lot metadata, and translated product descriptions/specifications.
- `client/src/App.css` contains marketplace, product, account, and responsive styles.
- `client/src/index.css` imports Tailwind CSS and sets global typography, colors, and focus styles.
- `client/vite.config.js` configures React and the Tailwind Vite plugin.
- `client/index.html` contains the initial document metadata; page title and description are updated when the selected language changes.

## Routes

| Route | Screen |
|---|---|
| `/` | Marketplace landing page and auction grid |
| `/product/:id` | Product detail page for a lot ID from the local data set |
| `/login` | Sign-in modal over the route that opened it |
| `/signup` | Sign-up modal over the route that opened it |

Product routes use client-side data. Configure the production host to serve `index.html` for app routes so direct links work after deployment.

For a future server/API handoff, see the [backend integration guide](./BACKEND-INTEGRATION.md). It documents suggested API contracts and frontend integration steps; it does not add a backend to this repository.

## State and data

- Auction lots and product specifications are static arrays/objects in `App.jsx`.
- Countdown, bids, bid counts, favorites, demo identity, created lots, and verification records are managed in React state.
- Demo data is persisted to `localStorage` under `found-language`, `found-saved-lots`, `found-demo-auction-state`, `found-created-lots`, and `found-verifications`.
- No backend API or server integration is currently configured. Browser storage is not an authentication or data-integrity boundary.

## Adding a product

1. Add the lot to the `lots` array in `client/src/App.jsx`, using a unique numeric `id`.
2. Add matching detailed copy and image data to `productDetails`.
3. Add translated title and condition entries for the ID to each locale in `client/src/i18n.js`.
4. Add localized product copy/specifications for the ID in `localizedProductDetails` for Vietnamese, Chinese, and Japanese.
5. Run the build and lint commands and verify the `/product/:id` route directly.
