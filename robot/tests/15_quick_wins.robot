*** Settings ***
Documentation       Quick wins from the Lighthouse audit (9 Dec 2026, docs/plans/faza-6.md):
...                 - the hero dim is 0.45 ONLY in the Pôvodná theme (header words over the sky ≥ 4.5 : 1), Tmavá and
...                   Svetlá keep 0.30 (the Svetlá light hero none);
...                 - the hero cut-outs go through next/image (WebP, no raw PNG from the storage) and a phone never
...                   asks for a 3840 px image;
...                 - the intro paragraph has no aria-label (prohibited ARIA on a <p>);
...                 - the "[čoskoro]" label on placeholder tiles has enough contrast;
...                 - no control in the header (phone included) has a background.
Test Tags           public    quickwins
Resource            ../resources/public.resource
Suite Setup         Start The Public Suite
Suite Teardown      Close Browser


*** Test Cases ***
The hero dim is stronger only in the Pôvodná theme
    [Template]    The hero dim in the ${theme} theme is ${dim} and the cut-out brightness ${bright}
    original    0.45    0.55
    dark        0.3     0.7
    light       0.3     0.7

On a phone no image of 3840 px is requested and the cut-out is not a raw file from the storage
    New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}    deviceScaleFactor=3
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    3s
    ${r}=    Evaluate JavaScript    ${None}
    ...    () => { const names = performance.getEntriesByType("resource").map((e) => e.name); const imgs = names.filter((n) => /_next\\/image/.test(n)); const widths = imgs.map((n) => Number(new URL(n).searchParams.get("w") || 0)); const raw = names.filter((n) => { const u = new URL(n); return /\\.public\\.blob\\.vercel-storage\\.com$/.test(u.hostname); }); const cut = [...document.querySelectorAll("[data-hero-cutout]")].map((i) => (i.currentSrc || i.src)).filter(Boolean); return { maxW: Math.max(0, ...widths), n: imgs.length, raw, cut }; }
    Should Be True    ${r}[n] >= 1    msg=no optimised image requested at all: ${r}
    Should Be True    ${r}[maxW] <= 2048    msg=a phone asked for an image ${r}[maxW] px wide (limit 2048)
    Should Be Empty    ${r}[raw]    msg=images fetched straight from the storage host (not through next/image): ${r}[raw]
    FOR    ${src}    IN    @{r}[cut]
        Should Contain    ${src}    /_next/image    msg=the hero cut-out is not optimised: ${src}
    END
    [Teardown]    Close Context

The intro paragraph has no aria-label
    New Context    viewport=${VIEWPORT}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    2s
    ${n}=    Evaluate JavaScript    ${None}    () => document.querySelectorAll("p[aria-label]").length
    Should Be Equal As Integers    ${n}    0    msg=a <p> has aria-label (prohibited ARIA)
    ${intro}=    Evaluate JavaScript    ${None}    () => document.querySelector("#uvod p").textContent.trim().length
    Should Be True    ${intro} > 20    msg=the intro text is missing from the DOM (a screen reader would not read it)
    [Teardown]    Close Context

The coming-soon label on placeholder tiles has enough contrast
    [Template]    The placeholder label contrast in the ${theme} theme is at least 4.5
    original
    dark
    light

No header control has a background, on a phone or a desktop
    [Template]    No header control has a background at ${width} px
    390
    1440


*** Keywords ***
The hero dim in the ${theme} theme is ${dim} and the cut-out brightness ${bright}
    New Context    viewport=${VIEWPORT}
    New Page    ${BASE_URL}/sk
    Evaluate JavaScript    ${None}    () => localStorage.setItem("bw-theme", "${theme}")
    Reload
    Wait For Load State    networkidle
    ${v}=    Evaluate JavaScript    ${None}
    ...    () => { const cs = getComputedStyle(document.querySelector("[data-hero-photo]")); const a = (cs.getPropertyValue("--hero-dim").match(/[0-9.]+/g) || []).map(Number); const raw0 = cs.getPropertyValue("--hero-dim").trim(); const hex = /^#[0-9a-f]{8}$/i.test(raw0) ? Math.round(parseInt(raw0.slice(7), 16) / 255 * 100) / 100 : null; return { alpha: hex !== null ? hex : (a.length === 4 ? a[3] : (a.length === 1 ? a[0] : null)), raw: cs.getPropertyValue("--hero-dim").trim(), bright: Number(cs.getPropertyValue("--hero-bright")), light: document.querySelector("section.hero-home").hasAttribute("data-light-hero") }; }
    # a light hero (Svetlá with a chosen light photo) deliberately has no dim at all
    IF    "${theme}" == "light" and ${v}[light]
        Should Be Equal    ${v}[raw]    transparent
    ELSE
        Should Be Equal As Numbers    ${v}[alpha]    ${dim}    msg=${theme}: hero dim is ${v}[raw]
        Should Be Equal As Numbers    ${v}[bright]    ${bright}    msg=${theme}: cut-out brightness is ${v}[bright]
    END
    [Teardown]    Close Context

The placeholder label contrast in the ${theme} theme is at least 4.5
    New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    Evaluate JavaScript    ${None}    () => localStorage.setItem("bw-theme", "${theme}")
    Reload
    Wait For Load State    networkidle
    Evaluate JavaScript    ${None}    async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); } window.scrollTo(0, 0); }
    ${r}=    Evaluate JavaScript    ${None}
    ...    () => { const cv = document.createElement("canvas"); cv.width = cv.height = 1; const cx = cv.getContext("2d", { willReadFrequently: true }); const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = "#000"; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; }; const L = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }; return [...document.querySelectorAll("[data-photo] [role=img] > span")].map((span) => { const bg = rgba(getComputedStyle(span.closest("figure").firstElementChild).backgroundColor); const f0 = rgba(getComputedStyle(span).color); const fg = [0, 1, 2].map((i) => f0[i] * f0[3] + bg[i] * (1 - f0[3])); const a = L(fg), b = L(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }); }
    Skip If    not ${r}    msg=no placeholder tile on the home page to measure
    FOR    ${ratio}    IN    @{r}
        Should Be True    ${ratio} >= 4.5    msg=${theme}: the placeholder label has contrast ${ratio}
    END
    [Teardown]    Close Context

No header control has a background at ${width} px
    IF    ${width} < 500
        New Context    viewport=${{ {"width": ${width}, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    ELSE
        New Context    viewport=${{ {"width": ${width}, "height": 900} }}
    END
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    1.5s
    ${bad}=    Evaluate JavaScript    ${None}
    ...    () => [...document.querySelectorAll("header a, header button, header label, header summary")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const cs = getComputedStyle(e); return { t: (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 20), bg: cs.backgroundColor, bi: cs.backgroundImage, b: cs.borderTopWidth, r: cs.borderRadius }; }).filter((x) => (x.bg !== "rgba(0, 0, 0, 0)" && x.bg !== "transparent") || x.bi !== "none" || x.b !== "0px" || x.r !== "0px")
    Should Be Empty    ${bad}    msg=header controls with a background, border or rounded corners at ${width} px: ${bad}
    [Teardown]    Close Context
