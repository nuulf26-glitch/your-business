# Complete website journey checks

The screenshots show the isolated synthetic fashion storefront used by the browser test. Product names, prices and stock are test fixtures. No production merchant or payment provider was contacted.

## Evidence

- [Desktop catalog](shop-desktop.png)
- [Mobile catalog](shop-mobile.png)
- [Product detail](product-desktop.png)

## Reproduce

Build the backend and frontend, then run the disposable local test.

```sh
npm --prefix backend run build
npm run build
CYB_SPRINT_CATALOG_ONLY=1 bash scripts/launch-sprint-local-e2e.sh
```

The tests use a local PostgreSQL database, mock AI and mock billing. The storefront test checks preview-only examples, blocked publishing without inventory, merchant product editing, stale edit rejection, search, option selection, cart and cash-on-delivery checkout. The technology test checks merchant-managed pricing and integration pages and blocks publishing until the required records exist.

## Limits

These screenshots demonstrate the catalog journey. They do not establish a 9.5/10 design score or human accessibility acceptance. Real product photography, prices, inventory, menus, plans and project descriptions must come from the merchant. The editor can display clearly labeled illustrative product examples before a catalog is configured.

Product changes update inventory after confirmation and use a revision check. Option edits require a named existing option and explicit values for price or stock. Website undo and redo apply to website drafts. Inventory changes are managed separately in Products.
