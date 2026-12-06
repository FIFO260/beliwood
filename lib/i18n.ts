import type { Locale } from './i18n-config';
import { SALES_ENABLED } from './features';

const dictionaries = {
  sk: () => import('../dictionaries/sk.json').then(m => m.default),
  en: () => import('../dictionaries/en.json').then(m => m.default),
  de: () => import('../dictionaries/de.json').then(m => m.default),
  pl: () => import('../dictionaries/pl.json').then(m => m.default),
};

// ── Texty, ktoré patria len k predaju ───────────────────────────
// PREČO toto vôbec treba, keď sa košík/ceny nevykresľujú:
// Klientske komponenty ("use client") dostávajú props zo servera
// a Next.js ich celé zapíše do HTML stránky (tzv. RSC payload),
// aby ich prehliadač mohol „oživiť". Keby klientsky komponent dostal
// CELÝ slovník (tak to robila pôvodná domovská stránka), texty „Do košíka", „Skladom", „Objednať teraz"… by boli
// v zdrojovom kóde stránky — aj keď ich návštevník nevidí.
// Videl by ich Google aj kontrola (SPEC §12: žiadne ceny/košík v HTML).
//
// Od fázy 1 sú tieto texty prázdne už priamo v dictionaries/*.json
// (Filip nemá živnosť — predajné a „služobné" texty nesmú byť ani
// v zdrojákoch). Vyprázdnenie tu ostáva ako POISTKA: keby niekto
// omylom vrátil text do JSON, do HTML sa aj tak nedostane.
// Kľúče v JSON ostávajú, aby sa nemenil typ slovníka.
const SALES_ONLY: Record<string, readonly string[] | '*'> = {
  nav: ['cartLabel'],
  products: ['addToCart'],
  wood: [
    'inStockOnly', 'filterAvailability', 'inStock', 'onOrder',
    'filterPrice', 'priceFrom', 'priceTo',
    'availAll', 'availInStock', 'availOnOrder',
    'perPiece', 'addToCart', 'inquire',
  ],
  detail: ['addToCart', 'orderNow', 'delivery'],
  footer: ['order'],
  cart: '*',     // '*' = celá sekcia
  checkout: '*',
  success: '*',
};

/** Vyprázdni reťazce (aj vnorené) — tvar objektu ostane rovnaký. */
function blank(value: unknown): unknown {
  if (typeof value === 'string') return '';
  if (Array.isArray(value)) return value.map(blank);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, blank(v)]));
  }
  return value;
}

function stripSalesText<T extends Record<string, unknown>>(dict: T): T {
  // structuredClone: importovaný JSON je jeden zdieľaný objekt pre celý
  // server — keby sme ho menili priamo, zmena by „presiakla" všade.
  const copy = structuredClone(dict) as Record<string, Record<string, unknown>>;
  for (const [section, keys] of Object.entries(SALES_ONLY)) {
    if (!copy[section]) continue;
    if (keys === '*') {
      copy[section] = blank(copy[section]) as Record<string, unknown>;
    } else {
      for (const k of keys) if (k in copy[section]) copy[section][k] = '';
    }
  }
  return copy as T;
}

export async function getDictionary(locale: Locale) {
  const dict = await dictionaries[locale]();
  return SALES_ENABLED ? dict : stripSalesText(dict);
}

export type Dictionary = Awaited<ReturnType<typeof getDictionary>>;
