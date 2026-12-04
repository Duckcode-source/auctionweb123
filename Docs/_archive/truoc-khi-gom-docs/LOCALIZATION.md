# Localization Guide

## Supported languages

| Code | Language | Native label | Formatting locale |
|---|---|---|---|
| `en` | English | English | `en-US` |
| `vi` | Vietnamese | Tiếng Việt | `vi-VN` |
| `zh` | Chinese (Simplified) | 中文 | `zh-CN` |
| `ja` | Japanese | 日本語 | `ja-JP` |

English is the default. The language selector is in the site header. The selected code is stored in browser local storage using the key `found-language`.

## Translation architecture

Translations live in `client/src/i18n.js`:

- `supportedLanguages` defines the language code, selector label, and formatting locale.
- `translations` maps interface message keys to localized strings or message functions.
- `localizedLots` maps each lot ID to localized display titles and condition labels.
- `localizedProductDetails` maps each lot ID to localized product descriptions, provenance/story text, and specifications.

Auction categories keep their canonical English identifiers in the data model so filtering and routing do not depend on the selected language. `translations[language].categoryNames` provides the displayed category labels.

`App.jsx` reads the saved language, provides its translation catalog to child screens, sets `document.documentElement.lang`, updates the page title and meta description, and formats USD prices with the locale associated with the selected language. The actual currency remains USD; locale formatting does not perform currency conversion.

## Adding or editing translations

1. Keep the same message keys in all four entries of `translations`.
2. Use a function for messages that include runtime data, such as a product title, name, or bid count.
3. Keep the canonical lot category unchanged; translate its display value in `categoryNames`.
4. Add translated product titles and condition text to `localizedLots` for every supported non-English locale.
5. Add all six product copy fields in the documented order for every non-English locale:
   `description`, `story`, `material`, `dimensions`, `origin`, `includes`.
6. Preserve proper names and product identifiers when translating.
7. Check short and long strings at desktop and mobile widths, and verify that changing languages updates marketplace, product, account, page metadata, and price formatting.

Missing translated lot/product data falls back to the English source content. Core interface messages should always be present in all supported language catalogs.

## Current scope

This is client-side localization. There is no server-side locale negotiation, translation-management service, translated legal pages, or language-specific route prefix. Authentication providers, transactional emails, and backend error messages are not connected.
