*** Settings ***
Documentation       The home hero title on a phone (9 Dec 2026): on a phone (< 768 px) the title is stacked and big —
...                 BELI over WOOD, each as large as the width allows, "masív" under WOOD — and the pen cut-out is IN
...                 FRONT of it, as on a desktop (Filip: the logotype in the header already shows the name, so the hero
...                 title is decorative). There is no outline or shadow on the title in any theme. Screen readers still
...                 get "BELIWOOD" (hidden text in the h1). Desktop is unchanged.
...                 The layout is pure CSS over a static class (.hero-home) — nothing is set by script, so the server
...                 and the browser render the same HTML (no hydration mismatch); a test reads the HTML as sent.
Test Tags           public    hero
Resource            ../resources/public.resource
Suite Setup         Start The Public Suite
Suite Teardown      Close Browser


*** Test Cases ***
On a phone the stacked title is inside the frame, large, and the pen is in front of it
    [Template]    The stacked title on a ${width} × ${height} phone in the ${theme} theme is whole and behind the pen
    320    568    original
    390    844    original
    390    844    dark
    390    844    light
    430    932    original

BELI is above WOOD and "masív" is under WOOD
    New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    4.5s
    ${g}=    Evaluate JavaScript    ${None}
    ...    () => { const box = (a, b) => { const r = [...document.querySelectorAll("h1 .ch")].slice(a, b).map((c) => c.getBoundingClientRect()); return { top: Math.min(...r.map((x) => x.top)), bottom: Math.max(...r.map((x) => x.bottom)), right: Math.max(...r.map((x) => x.right)) }; }; const s = document.querySelector('[data-exit="right"]').getBoundingClientRect(); return { beli: box(0, 4), wood: box(4, 8), script: { top: s.top, right: s.right } }; }
    Should Be True    ${g}[wood][top] >= ${g}[beli][bottom] - 4    msg=WOOD is not under BELI: ${g}
    Should Be True    ${g}[script][top] >= ${g}[wood][bottom] - 4    msg="masív" is not under WOOD: ${g}
    Should Be True    ${g}[script][right] <= ${g}[wood][right] + 6    msg="masív" sticks out past the end of WOOD: ${g}
    [Teardown]    Close Context

The title has no outline in any theme
    [Documentation]    The paper outline that the light theme used to get is gone (the pen is in front, ink letters no
    ...                longer cross it).
    [Template]    The title outline width in the ${theme} theme on a phone is 0
    original
    dark
    light

Screen readers still get the name BELIWOOD
    New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    ${a}=    Evaluate JavaScript    ${None}
    ...    () => { const h1 = document.querySelector("h1"); const hidden = h1.querySelector(".sr-only"); const visible = h1.querySelector("span[aria-hidden]"); return { sr: hidden ? hidden.textContent.trim() : null, visibleHidden: !!visible, name: h1.getAttribute("aria-label") }; }
    Should Be Equal    ${a}[sr]    BELIWOOD    msg=the h1 has no BELIWOOD text for a screen reader
    Should Be True    ${a}[visibleHidden]    msg=the big letters are not hidden from the screen reader (it would read BELI WOOD twice)
    [Teardown]    Close Context

On a desktop the hero title is not touched
    New Context    viewport=${{ {"width": 1440, "height": 900} }}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    2s
    ${s}=    Evaluate JavaScript    ${None}
    ...    () => { const h1 = document.querySelector("h1"); const frame = document.querySelector("[data-hero-photo]"); const cs = getComputedStyle(h1); return { align: cs.textAlign, display: getComputedStyle(h1.querySelector("[data-half]")).display, stackSize: getComputedStyle(frame).getPropertyValue("--stack-size").trim() }; }
    Should Be Equal    ${s}[align]    center    msg=the desktop title is no longer centred
    Should Be Equal    ${s}[display]    inline-block    msg=the title halves are stacked on a desktop
    Should Be Empty    ${s}[stackSize]    msg=the phone stack size leaked to the desktop
    [Teardown]    Close Context

The hero HTML has no attribute that script adds
    [Documentation]    Regression (9 Dec 2026, "attributes didn't match … won't be patched up"): attributes that exist
    ...                in the browser but not in the HTML from the server. After hydration the hero section's attribute
    ...                names must all be in the HTML as it was sent.
    ${html}=    The HTML of    /sk
    New Context    viewport=${VIEWPORT}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    1.5s
    ${client}=    Evaluate JavaScript    ${None}
    ...    () => [...document.querySelector("section.hero-home").getAttributeNames()].sort()
    FOR    ${name}    IN    @{client}
        IF    "${name}" in ("class", "style")    CONTINUE
        Should Contain    ${html}    ${name}    msg=the hero <section> has the attribute "${name}" in the browser but not in the server HTML
    END
    [Teardown]    Close Context


*** Keywords ***
The stacked title on a ${width} × ${height} phone in the ${theme} theme is whole and behind the pen
    New Context    viewport=${{ {"width": ${width}, "height": ${height}} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    Evaluate JavaScript    ${None}    () => localStorage.setItem("bw-theme", "${theme}")
    Reload
    Wait For Load State    networkidle
    Sleep    4.5s    # the letters finish assembling
    ${r}=    Evaluate JavaScript    ${None}
    ...    () => { const frame = document.querySelector("[data-hero-photo]"); const fr = frame.getBoundingClientRect(); const h1 = document.querySelector("h1"); const chars = [...h1.querySelectorAll(".ch")].map((c) => c.getBoundingClientRect()); const s = document.querySelector('[data-exit="right"]').getBoundingClientRect(); const cut = [...document.querySelectorAll("[data-hero-cutout]")].find((e) => getComputedStyle(e.closest("[data-hero-for]")).display !== "none"); return { theme: document.documentElement.dataset.theme, z: getComputedStyle(h1).zIndex, cutBehind: cut ? !!(h1.compareDocumentPosition(cut) & Node.DOCUMENT_POSITION_FOLLOWING) : null, cutZ: cut ? getComputedStyle(cut.closest("[data-intro-clip]")).zIndex : null, size: parseFloat(getComputedStyle(h1).fontSize), left: Math.min(...chars.map((c) => c.left)) - fr.left, right: fr.right - Math.max(...chars.map((c) => c.right)), scriptRight: fr.right - s.right, scriptLeft: s.left - fr.left }; }
    Should Be Equal    ${r}[theme]    ${theme}
    # the pen is in front by paint order: the title has no z-index and the cut-out comes after it in the page
    Should Be Equal    ${r}[z]    auto    msg=the title is raised above the pen (z-index ${r}[z])
    Should Be True    ${r}[cutBehind] is None or ${r}[cutBehind]    msg=the cut-out comes before the title in the page, so it would be behind it
    Should Be True    ${r}[left] >= 6 and ${r}[right] >= 6    msg=${width}px: the title sticks out of the frame (left ${r}[left], right ${r}[right])
    Should Be True    ${r}[scriptRight] >= 0 and ${r}[scriptLeft] >= 0    msg=${width}px: "masív" sticks out of the frame
    Should Be True    ${r}[size] >= ${width} * 0.28    msg=the stacked title is not as large as the width allows (${r}[size] px)
    [Teardown]    Close Context

The title outline width in the ${theme} theme on a phone is 0
    New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    Evaluate JavaScript    ${None}    () => localStorage.setItem("bw-theme", "${theme}")
    Reload
    Wait For Load State    networkidle
    ${w}=    Evaluate JavaScript    ${None}    () => parseFloat(getComputedStyle(document.querySelector("h1")).webkitTextStrokeWidth) || 0
    Should Be Equal As Numbers    ${w}    0    msg=the title has an outline (${w}px) in the ${theme} theme
    [Teardown]    Close Context
