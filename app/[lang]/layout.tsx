import { getDictionary } from "@/lib/i18n";
import { locales } from "@/lib/i18n-config";
import { langOrNotFound } from "@/lib/lang";
import { SALES_ENABLED } from "@/lib/features";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CartPanel from "@/components/Cart";
import LangSetter from "@/components/LangSetter";
import SmoothScroll from "@/components/fx/SmoothScroll";
import Preloader from "@/components/fx/Preloader";
import Cursor from "@/components/fx/Cursor";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts, prečo nie fallback na sk)
  const lang = langOrNotFound(rawLang);
  const dict = await getDictionary(lang);

  return (
    <>
      <LangSetter lang={lang} />
      <Preloader />
      <Cursor />
      <div className="fx-grain" aria-hidden />
      <Navbar t={dict.nav} lang={lang} />
      {/* Košík sa vôbec nevykreslí, kým je predaj vypnutý (lib/features.ts).
          Nestačí ho skryť cez CSS — jeho texty by ostali v HTML a videli
          by ich vyhľadávače aj čítačky obrazovky. */}
      {SALES_ENABLED && <CartPanel t={dict.cart} lang={lang} />}
      <SmoothScroll>
        <main className="flex-1">{children}</main>
        <Footer t={dict.footer} lang={lang} />
      </SmoothScroll>
    </>
  );
}
