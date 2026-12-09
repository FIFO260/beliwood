*** Settings ***
Documentation       The home hero on a phone (9 Dec 2026, iPhone 390 px): the pen cut-out covered "I" and "W", so
...                 BELIWOOD read "BEL  VOOD". On a phone the title now splits around the pen — BELI on one side,
...                 WOOD on the other, the pen in the gap — worked out from the opaque area of the cut-out at the
...                 title's height, so it holds for every photo and theme. If the pen can't fit in a gap, the title
...                 goes in front of the pen instead. Desktop is unchanged.
...                 "Covered" is measured on the real cut-out pixels: the PNG is drawn on a canvas at the size it has
...                 on screen, and the share of opaque pixels under each letter's box is counted.
Test Tags           public    hero
Resource            ../resources/public.resource
Suite Setup         Start The Public Suite
Suite Teardown      Close Browser


*** Test Cases ***
No letter of BELIWOOD is covered by the pen on a phone
    [Template]    The title is clear of the pen at ${width} × ${height} px in the ${theme} theme
    360    740    original
    390    844    original
    390    844    dark
    390    844    light
    430    932    original

On a desktop the hero title is not touched
    New Context    viewport=${{ {"width": 1440, "height": 900} }}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    2s
    ${s}=    The hero title state
    Should Not Be True    ${s}[split]    msg=the phone split is on at 1440 px
    Should Not Be True    ${s}[front]    msg=the front-of-pen fallback is on at 1440 px
    Should Be Empty    ${s}[inline]    msg=inline hero variables on a desktop frame: ${s}[inline]
    [Teardown]    Close Context

The fallback only works on phones
    [Documentation]    The front-of-pen rule is limited to < 768 px: forcing the attribute on a desktop changes nothing,
    ...                on a phone it puts the title above the cut-out.
    New Context    viewport=${{ {"width": 1440, "height": 900} }}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    ${z}=    Evaluate JavaScript    ${None}
    ...    () => { document.querySelector("[data-hero-photo]").closest("section").setAttribute("data-hero-front", ""); return getComputedStyle(document.querySelector("h1")).zIndex; }
    Should Be Equal    ${z}    auto    msg=the front-of-pen rule applies on a desktop
    Close Context
    New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    ${z}=    Evaluate JavaScript    ${None}
    ...    () => { document.querySelector("[data-hero-photo]").closest("section").setAttribute("data-hero-front", ""); return getComputedStyle(document.querySelector("h1")).zIndex; }
    Should Be Equal    ${z}    10    msg=on a phone the title is not above the cut-out in front mode
    [Teardown]    Close Context

Resizing a phone to a desktop width puts the title back
    New Context    viewport=${{ {"width": 390, "height": 844} }}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    2s
    ${phone}=    The hero title state
    Should Be True    ${phone}[split] or ${phone}[front] or not ${phone}[hasCutout]    msg=no pen handling on a phone: ${phone}
    Set Viewport Size    1440    900
    Sleep    1s
    ${desk}=    The hero title state
    Should Not Be True    ${desk}[split]
    Should Not Be True    ${desk}[front]
    Should Be Empty    ${desk}[inline]    msg=inline variables left after resizing to a desktop: ${desk}[inline]
    [Teardown]    Close Context


*** Keywords ***
The hero title state
    ${s}=    Evaluate JavaScript    ${None}
    ...    () => { const frame = document.querySelector("[data-hero-photo]"); const root = frame.closest("section"); return { split: root.hasAttribute("data-hero-split"), front: root.hasAttribute("data-hero-front"), hasCutout: !!document.querySelector("[data-hero-cutout]"), inline: ["--hero-size", "--text-hero", "--split-left", "--split-gap", "--split-right"].filter((v) => frame.style.getPropertyValue(v)).join(",") }; }
    RETURN    ${s}

The title is clear of the pen at ${width} × ${height} px in the ${theme} theme
    New Context    viewport=${{ {"width": ${width}, "height": ${height}} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    Evaluate JavaScript    ${None}    () => localStorage.setItem("bw-theme", "${theme}")
    Reload
    Wait For Load State    networkidle
    Sleep    4.5s    # the letters finish assembling
    ${r}=    Evaluate JavaScript    ${None}
    ...    async () => { const frame = document.querySelector("[data-hero-photo]"); const root = frame.closest("section"); const mode = root.hasAttribute("data-hero-split") ? "split" : root.hasAttribute("data-hero-front") ? "front" : "none"; const img = [...document.querySelectorAll("[data-hero-cutout]")].find((e) => getComputedStyle(e.closest("[data-hero-for]")).display !== "none"); const fr = frame.getBoundingClientRect(); const chars = [...document.querySelectorAll("h1 .ch")].map((c) => { const b = c.getBoundingClientRect(); return { t: c.textContent, l: b.left, r: b.right, tp: b.top, bt: b.bottom }; }); const inside = chars.every((c) => c.l >= fr.left && c.r <= fr.right); if (!img) return { mode, theme: document.documentElement.dataset.theme, hasCutout: false, inside, cover: [] }; if (!img.complete) await new Promise((res) => (img.onload = res)); const ir = img.getBoundingClientRect(); const cv = document.createElement("canvas"); cv.width = Math.round(ir.width); cv.height = Math.round(ir.height); const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(img, 0, 0, cv.width, cv.height); let cover = []; try { cover = chars.map((c) => { const x1 = Math.max(0, Math.floor(c.l - ir.left)), x2 = Math.min(cv.width, Math.ceil(c.r - ir.left)), y1 = Math.max(0, Math.floor(c.tp - ir.top)), y2 = Math.min(cv.height, Math.ceil(c.bt - ir.top)); if (x2 <= x1 || y2 <= y1) return [c.t, 0]; const d = cx.getImageData(x1, y1, x2 - x1, y2 - y1).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] >= 48) n++; return [c.t, Math.round((n / (d.length / 4)) * 100)]; }); } catch (e) { cover = null; } return { mode, theme: document.documentElement.dataset.theme, hasCutout: true, inside, cover }; }
    Should Be Equal    ${r}[theme]    ${theme}
    Should Be True    ${r}[inside]    msg=${width} px ${theme}: a letter of the title sticks out of the hero frame
    Skip If    ${r}[cover] is None    msg=the cut-out is on another origin: the canvas can't be read
    IF    "${r}[mode]" == "front"
        Log    ${theme}: front-of-pen fallback — the title is above the pen, nothing to measure    WARN
    ELSE
        FOR    ${c}    IN    @{r}[cover]
            Should Be True    ${c}[1] <= 8    msg=${width}×${height} ${theme} (${r}[mode]): the pen covers ${c}[1] % of the letter ${c}[0]
        END
    END
    [Teardown]    Close Context
