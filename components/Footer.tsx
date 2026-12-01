// ============================================================
// components/Footer.tsx — päta (jeden tichý riadok)
// ============================================================
// Kontakt má na domovskej stránke vlastnú veľkú scénu („Napíš mi."),
// preto je päta len tenká lišta: rok + názov, ochrana údajov, e-mail.
// Server komponent — žiadny JavaScript v prehliadači.
//
// Rok sa počíta pri vykreslení. Názov „BELIWOOD" je len názov
// portfólia — žiadne „s.r.o." ani „všetky práva vyhradené firmou"
// (web nesmie pôsobiť ako firma, SPEC §14).
// ============================================================

import Link from "next/link";

interface FooterT {
  privacy: string;
}

export default function Footer({ t, lang }: { t: FooterT; lang: string }) {
  return (
    <footer className="border-t border-line px-gutter py-6 text-label text-muted">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <span>© {new Date().getFullYear()} BELIWOOD</span>
        <Link href={`/${lang}/ochrana-udajov`} className="text-muted transition-surface hover:text-fg">
          {t.privacy}
        </Link>
        <a href="mailto:info@beliwood.sk" className="text-muted transition-surface hover:text-fg">
          info@beliwood.sk
        </a>
      </div>
    </footer>
  );
}
