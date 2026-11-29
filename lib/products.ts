import { PLACEHOLDER_IMG } from "./placeholder";
// Zástupný obrázok namiesto pôvodných Unsplash fotiek: tieto statické dáta
// sa zobrazia pri výpadku DB (fallback) a seed ich kedysi nahral aj do DB.
// Cudzie stock fotky na webe byť nesmú (SPEC §5) — pozri lib/placeholder.ts.
// Z popisov sú odstránené neoverené tvrdenia („komorovo sušené", „priamo z pily",
// „predávané…") — na web patria len pravdivé údaje od Filipa (SPEC §9).
export type Category = "nábytok" | "doplnky" | "kuchyňa";

export interface Product {
  id: number;
  sku: string;
  name: string;
  price: number;
  category: Category;
  img: string;
  description: string;
  material: string;
  dimensions: string;
}

export const products: Product[] = [
  { id: 1, sku: "BW001DTB", name: "Dubový jedálenský stôl", price: 890, category: "nábytok", img: PLACEHOLDER_IMG, description: "Masívny jedálenský stôl z dubového dreva s prírodným olejovým náterom. Každý kus je ručne spracovaný a nesie charakter prírodného dreva. Ideálny pre 6–8 osôb.", material: "Masívny dub, prírodný olej", dimensions: "200 × 90 × 75 cm" },
  { id: 2, sku: "BW002BSK", name: "Bukové stoličky (2 ks)", price: 340, category: "nábytok", img: PLACEHOLDER_IMG, description: "Elegantné jedálenské stoličky z bukového dreva s čalúneným sedákom. Trvácna konštrukcia, príjemné sedenie. Sada dvoch kusov.", material: "Masívny buk, tkanina", dimensions: "45 × 50 × 90 cm (1 ks)" },
  { id: 3, sku: "BW003NPL", name: "Nástenná polica", price: 185, category: "doplnky", img: PLACEHOLDER_IMG, description: "Plávajúca nástenná polica z masívneho dreva. Minimalistický dizajn vhodný do každého interiéru. Montáž na skrytých konzolách.", material: "Masívna borovica, biely vosk", dimensions: "80 × 20 × 4 cm" },
  { id: 4, sku: "BW004OMS", name: "Orechová miska", price: 65, category: "doplnky", img: PLACEHOLDER_IMG, description: "Ručne sústružená miska z orechového dreva. Jemná textúra a teplé odtiene orechového dreva robia z každého kusu unikátnu dekoráciu.", material: "Masívny orech, potravinárský olej", dimensions: "⌀ 25 × 8 cm" },
  { id: 5, sku: "BW005NCN", name: "Nočný stolík", price: 210, category: "nábytok", img: PLACEHOLDER_IMG, description: "Kompaktný nočný stolík s jednou zásuvkou. Tichý sklz, dovetail spoje. Vyrobený z masívneho dreva s matným lakom.", material: "Masívna bučina, matný lak", dimensions: "45 × 40 × 55 cm" },
  { id: 6, sku: "BW006JLP", name: "Javorový lopár", price: 48, category: "kuchyňa", img: PLACEHOLDER_IMG, description: "Ručne vyrobený kuchynský lopár z javorového dreva. Odolný voči vlhkosti, bezpečný pre potraviny. Prirodzená antibakteriálna povrchová úprava.", material: "Masívny javor, minerálny olej", dimensions: "38 × 28 × 2 cm" },
];

export function getProduct(id: number): Product | undefined {
  return products.find((p) => p.id === id);
}
