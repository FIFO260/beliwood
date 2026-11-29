import { getDictionary } from "@/lib/i18n";
import { notFound } from "next/navigation";
import { langOrNotFound } from "@/lib/lang";
import { SALES_ENABLED } from "@/lib/features";
import OrderForm from "@/components/OrderForm";
import PageHeader from "@/components/PageHeader";

export default async function CheckoutPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts, prečo nie fallback na sk)
  const lang = langOrNotFound(rawLang);
  // Predaj je vypnutý (lib/features.ts) → stránka pre návštevníka neexistuje.
  // notFound() vráti skutočný stav 404, takže ju vyhľadávače vyradia z indexu.
  // Kód stránky ostáva, aby sa dal predaj v budúcnosti znova zapnúť.
  if (!SALES_ENABLED) notFound();
  const dict = await getDictionary(lang);
  return (
    <div className="min-h-screen bg-[#FFEDDF]">
      <PageHeader badge={dict.checkout.badge} title={dict.checkout.title} />
      <div className="max-w-[96rem] mx-auto px-6 py-14">
        <OrderForm />
      </div>
    </div>
  );
}
