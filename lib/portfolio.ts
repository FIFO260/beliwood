import { PLACEHOLDER_IMG } from "./placeholder";
// Zástupný obrázok namiesto pôvodných Unsplash fotiek: tieto statické dáta
// sa zobrazia pri výpadku DB (fallback) a seed ich kedysi nahral aj do DB.
// Cudzie stock fotky na webe byť nesmú (SPEC §5) — pozri lib/placeholder.ts.
// Z popisov sú odstránené neoverené tvrdenia („komorovo sušené", „priamo z pily",
// „predávané…") — na web patria len pravdivé údaje od Filipa (SPEC §9).
export interface PortfolioItem {
  id: number;
  name: string;
  img: string;
  category: string;
  woodSpecies: string;
  year: number;
  description: string;
  featured?: boolean;
}

export const portfolioItems: PortfolioItem[] = [
  {
    id: 1,
    name: "Jedálenský stôl s živou hranou",
    img: PLACEHOLDER_IMG,
    category: "Stôl",
    woodSpecies: "Dub",
    year: 2024,
    description: "Masívna dubová doska s prirodzenou živou hranou, olejovaná. Stolovacia plocha pre 8 osôb, nohy z oceľových profilov.",
    featured: true,
  },
  {
    id: 2,
    name: "Floating police z orechového dreva",
    img: PLACEHOLDER_IMG,
    category: "Polica",
    woodSpecies: "Orech",
    year: 2024,
    description: "Séria troch plávajúcich políc z masívneho orechového dreva. Skryté konzoly, povrch ošetrený prírodným olejom.",
  },
  {
    id: 3,
    name: "Kuchynská pracovná plocha",
    img: PLACEHOLDER_IMG,
    category: "Kuchyňa",
    woodSpecies: "Javor",
    year: 2023,
    description: "Javorová pracovná plocha na mieru s integrovaným odkvapkávačom. Povrch ošetrený potravinársky bezpečným minerálnym olejom.",
  },
  {
    id: 4,
    name: "Záhradná lavica",
    img: PLACEHOLDER_IMG,
    category: "Lavica",
    woodSpecies: "Dub",
    year: 2024,
    description: "Exteriérová lavica z hrubého dubového dreva s kovanými nohami. Povrchová úprava lodným lakom odolným voči poveternostným vplyvom.",
  },
  {
    id: 5,
    name: "Interiérové schodisko",
    img: PLACEHOLDER_IMG,
    category: "Schodisko",
    woodSpecies: "Buk",
    year: 2023,
    description: "Bukové schodnicové schodisko s výstupnicami z masívneho dreva. Každá výstupnica ručne brúsená a olejovaná na tri vrstvy.",
  },
  {
    id: 6,
    name: "Drevená záhradná terasa",
    img: PLACEHOLDER_IMG,
    category: "Terasa",
    woodSpecies: "Borovica",
    year: 2022,
    description: "Záhradná terasa z impregnovaného borovicového dreva s plošinou 24 m². Klasická skladba dosiek s dilatačnými škárami.",
  },
];
