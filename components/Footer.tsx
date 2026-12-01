"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap, setupGsap } from "@/components/fx/gsap";
import { wireReveals } from "@/components/fx/reveal";
import Magnetic from "@/components/fx/Magnetic";
import { SALES_ENABLED } from "@/lib/features";

interface FooterT {
  tagline: string;
  navTitle: string;
  home: string;
  products: string;
  about: string;
  order: string;
  contactTitle: string;
  rights: string;
  bottomTag: string;
  privacy: string;
}

export default function Footer({ t, lang }: { t: FooterT; lang: string }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    setupGsap();
    const ctx = gsap.context(() => {
      wireReveals(ref.current!);
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <footer
      ref={ref}
      className="bg-canvas px-6 pb-10 pt-24 text-muted"
    >
      <div className="mx-auto max-w-[96rem]">
        {/* Veľké CTA */}
        <div className="mb-20 border-b border-line pb-16">
          <p
            className="mb-6 text-[10px] uppercase tracking-[0.3em] text-accent-text"
            data-reveal="fade"
          >
            {t.contactTitle}
          </p>
          <Magnetic strength={0.12} className="block w-fit max-w-full">
            <a
              href="mailto:info@beliwood.sk"
              className="group block w-fit max-w-full"
              data-reveal="lines"
            >
              <span className="text-3xl font-bold leading-tight text-fg transition-colors duration-300 group-hover:text-accent-text sm:text-5xl md:text-7xl break-all sm:break-normal">
                info<em className="italic text-accent-text">@</em>
                beliwood.sk
              </span>
              <span className="mt-4 block h-px w-full origin-left scale-x-0 bg-accent transition-transform duration-500 [transition-timing-function:cubic-bezier(0.76,0,0.24,1)] group-hover:scale-x-100" />
            </a>
          </Magnetic>
        </div>

        <div
          className="mb-16 grid grid-cols-1 gap-12 md:grid-cols-3"
          data-reveal="fade"
          data-children
          data-stagger="0.1"
        >
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.svg"
              alt="BeliWood"
              style={{ height: 28, width: 99 }}
              className="mb-4"
            />
            <p className="max-w-xs text-sm leading-relaxed">{t.tagline}</p>
          </div>

          <div>
            <h3 className="mb-5 text-sm font-semibold uppercase tracking-widest text-fg">
              {t.navTitle}
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  href={`/${lang}/`}
                  className="link-line transition-colors hover:text-accent-text"
                >
                  {t.home}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${lang}/portfolio`}
                  className="link-line transition-colors hover:text-accent-text"
                >
                  {t.products}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${lang}/o-mne`}
                  className="link-line transition-colors hover:text-accent-text"
                >
                  {t.about}
                </Link>
              </li>
              {/* Odkaz na objednávku len pri zapnutom predaji (lib/features.ts). */}
              {SALES_ENABLED && (
                <li>
                  <Link
                    href={`/${lang}/checkout`}
                    className="link-line transition-colors hover:text-accent-text"
                  >
                    {t.order}
                  </Link>
                </li>
              )}
              <li>
                <Link
                  href={`/${lang}/ochrana-udajov`}
                  className="link-line transition-colors hover:text-accent-text"
                >
                  {t.privacy}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-5 text-sm font-semibold uppercase tracking-widest text-fg">
              {t.contactTitle}
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <a
                  href="mailto:info@beliwood.sk"
                  className="link-line transition-colors hover:text-accent-text"
                >
                  info@beliwood.sk
                </a>
              </li>
              {/* Telefón zámerne nie je zverejnený: Filip je fyzická osoba
                  a web indexuje Google — čím menej osobných údajov online,
                  tým lepšie (rozhodnutie 2026-11-29). Kontakt je len e-mail. */}
              <li>Slovenská republika</li>
            </ul>
          </div>
        </div>

        <div
          className="flex flex-col items-center justify-between gap-4 border-t border-line pt-8 text-xs md:flex-row"
          data-reveal="fade"
        >
          <p>
            © {new Date().getFullYear()} BeliWood. {t.rights}
          </p>
          <div className="flex items-center gap-6">
            <Link
              href={`/${lang}/ochrana-udajov`}
              className="transition-colors hover:text-accent-text"
            >
              {t.privacy}
            </Link>
            <p className="text-[10px] uppercase tracking-[0.2em]">
              {t.bottomTag}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
