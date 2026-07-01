# Graph Report - /Users/filipkocis/Desktop/BELIWOOD  (2026-07-01)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 333 nodes · 716 edges · 23 communities (11 shown, 12 thin omitted)
- Extraction: 98% EXTRACTED · 1% INFERRED · 1% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1f8dce37`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]

## God Nodes (most connected - your core abstractions)
1. `isAdminAuthenticated()` - 30 edges
2. `getDictionary()` - 21 edges
3. `setupGsap()` - 18 edges
4. `prefersReducedMotion()` - 17 edges
5. `compilerOptions` - 16 edges
6. `Product` - 15 edges
7. `useCartStore` - 15 edges
8. `README — BeliWood E-shop Documentation` - 15 edges
9. `getProducts()` - 14 edges
10. `getWoodProducts()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `README — BeliWood E-shop Documentation` --references--> `Checkout Order Form Page`  [EXTRACTED]
  README.md → app/checkout/page.tsx
- `README — BeliWood E-shop Documentation` --references--> `Homepage — Hero, Products, About, Statistics Sections`  [EXTRACTED]
  README.md → app/page.tsx
- `README — BeliWood E-shop Documentation` --references--> `Product Detail Page`  [EXTRACTED]
  README.md → app/products/[id]/page.tsx
- `README — BeliWood E-shop Documentation` --references--> `Order Success / Thank You Page`  [EXTRACTED]
  README.md → app/success/page.tsx
- `WoodDetailClient()` --calls--> `useCartStore`  [EXTRACTED]
  app/[lang]/drevo/[id]/WoodDetailClient.tsx → store/cartStore.ts

## Import Cycles
- 1-file cycle: `components/fx/gsap.ts -> components/fx/gsap.ts`

## Hyperedges (group relationships)
- **BeliWood App Router Page Routes** — app_page, app_products_page, app_products_id_page, app_checkout_page, app_success_page [EXTRACTED 1.00]
- **Order and Checkout Flow** — components_orderform, app_checkout_page, app_api_order_route, app_success_page [INFERRED 0.90]
- **GSAP-Animated UI Components** — components_navbar, components_hero, components_cart, components_productgrid [EXTRACTED 0.95]

## Communities (23 total, 12 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.11
Nodes (39): GET(), PUT(), DELETE(), PATCH(), GET(), DELETE(), PUT(), GET() (+31 more)

### Community 1 - "Community 1"
Cohesion: 0.09
Nodes (19): KolekciaT, LangLayout(), Homepage — Hero, Products, About, Statistics Sections, FooterT, Cursor(), prefersReducedMotion(), setupGsap(), onSiteReady() (+11 more)

### Community 2 - "Community 2"
Cohesion: 0.08
Nodes (34): Checkout Order Form Page, DetailT, ProductDetailClient(), ProductsClient(), ProductsT, Product Detail Page, Products Listing Page with Filter, Order Success / Thank You Page (+26 more)

### Community 3 - "Community 3"
Cohesion: 0.08
Nodes (14): AdminPage(), emptyAbout, emptyPortfolio(), emptyProduct(), emptyWood(), STAT_LABELS, STAT_SUFFIXES, STATUS_COLORS (+6 more)

### Community 4 - "Community 4"
Cohesion: 0.19
Nodes (18): CheckoutPage(), WoodDetailPage(), DrevoPage(), GdprPage(), KolekciaPage(), HomePage(), ProductDetailPage(), ProductsPage() (+10 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (27): dependencies, gsap, next, react, react-dom, resend, three, @vercel/blob (+19 more)

### Community 6 - "Community 6"
Cohesion: 0.17
Nodes (17): Availability, defaultFilters, Filters, StateFilter, WoodT, allCategories, allSpecies, allStates (+9 more)

### Community 7 - "Community 7"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 8 - "Community 8"
Cohesion: 0.27
Nodes (13): isEmail(), POST(), validateItems(), addOrder(), Order, adminEmail(), customerEmail(), esc() (+5 more)

### Community 9 - "Community 9"
Cohesion: 0.18
Nodes (10): DetailT, Labels, WoodDetailClient(), WoodT, Props, stateColors, WoodCard(), WoodCardT (+2 more)

### Community 10 - "Community 10"
Cohesion: 0.43
Nodes (5): attempts, checkRateLimit(), getClientIp(), POST(), safeEqual()

## Ambiguous Edges - Review These
- `products.ts` → `Upload — Yellow Porsche 911 GT3 RS Sports Car Photo`  [AMBIGUOUS]
  public/uploads/1780687198734-v7t0jomyde.jpg · relation: references
- `products.ts` → `Upload — Abstract Colorful Squares / Mosaic Art Texture Photo`  [AMBIGUOUS]
  public/uploads/1781251968921-km585soory.jpg · relation: references
- `products.ts` → `Upload — Lumberjack Man with Axe in Wood Yard Photo`  [AMBIGUOUS]
  public/uploads/1781349574157-uwi0aptpfdn.jpg · relation: references
- `products.ts` → `Upload — Lumberjack Man with Axe in Wood Yard Photo (Duplicate)`  [AMBIGUOUS]
  public/uploads/1781349610877-8275vzq3khl.jpg · relation: references
- `products.ts` → `Upload — Three Figures in Traditional Dress with Rifles Photo`  [AMBIGUOUS]
  public/uploads/1781349647230-hj1u3itmis8.jpg · relation: references

## Knowledge Gaps
- **98 isolated node(s):** `WoodT`, `StateFilter`, `Availability`, `defaultFilters`, `WoodT` (+93 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `products.ts` and `Upload — Yellow Porsche 911 GT3 RS Sports Car Photo`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `products.ts` and `Upload — Abstract Colorful Squares / Mosaic Art Texture Photo`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `products.ts` and `Upload — Lumberjack Man with Axe in Wood Yard Photo`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `products.ts` and `Upload — Lumberjack Man with Axe in Wood Yard Photo (Duplicate)`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `products.ts` and `Upload — Three Figures in Traditional Dress with Rifles Photo`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **Why does `gsap` connect `Community 5` to `Community 1`?**
  _High betweenness centrality (0.127) - this node is a cross-community bridge._
- **What connects `WoodT`, `StateFilter`, `Availability` to the rest of the system?**
  _98 weakly-connected nodes found - possible documentation gaps or missing edges._