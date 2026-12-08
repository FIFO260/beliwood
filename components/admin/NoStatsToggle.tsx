"use client";

// ============================================================
// components/admin/NoStatsToggle.tsx — „Nepočítať toto zariadenie"
// ============================================================
// Zapíše príznak bw-no-stats do localStorage TOHTO prehliadača. Číta ho
// len components/StatsBeacon.tsx, aby neposlal zobrazenie. Príznak sa
// nikdy neposiela na server a netýka sa návštevníkov — nastavuje ho len
// admin na vlastnom zariadení (aj takom, kde nie je prihlásený).
// ============================================================

import { useSyncExternalStore } from "react";
import t from "@/dictionaries/admin.sk.json";
import { NO_STATS_KEY } from "@/components/StatsBeacon";

// Príznak žije v localStorage (externý zdroj) → useSyncExternalStore:
// na serveri a pri hydratácii je „vypnuté", v prehliadači sa prečíta
// skutočná hodnota bez setState v effecte.
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb); // zmena z inej karty
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const read = () => {
  try {
    return localStorage.getItem(NO_STATS_KEY) === "1";
  } catch {
    return false; // localStorage nie je dostupný — prepínač ostane vypnutý
  }
};

export default function NoStatsToggle() {
  const on = useSyncExternalStore(subscribe, read, () => false);

  function toggle(next: boolean) {
    try {
      if (next) localStorage.setItem(NO_STATS_KEY, "1");
      else localStorage.removeItem(NO_STATS_KEY);
    } catch {
      // zápis sa nepodaril — stav sa nezmení
    }
    listeners.forEach((cb) => cb());
  }

  return (
    <section aria-labelledby="ns-h" className="mt-10 border-t border-line pt-8">
      <h2 id="ns-h" className="font-medium">
        {t.account.noStatsTitle}
      </h2>
      <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          className="h-5 w-5 accent-current"
          checked={on}
          onChange={(e) => toggle(e.target.checked)}
        />
        <span>{t.account.noStatsLabel}</span>
      </label>
      <p className="mt-1 text-ui-sm text-muted">{t.account.noStatsHint}</p>
    </section>
  );
}
