*** Settings ***
Documentation       The home hero title on a phone (9 Dec 2026): the pen cut-out covered "I" and "W" of BELIWOOD
...                 ("BEL  VOOD"), and splitting the title around the pen looked cheap. On a phone (< 768 px) the
...                 title is now BIG and IN FRONT of the pen, stacked: BELI over WOOD, each as large as the width
...                 allows, "masív" under WOOD. In the light theme the ink title gets a subtle paper outline, so
...                 letters over the dark pen don't merge with it. Desktop is unchanged.
...                 The layout is pure CSS over a static class (.hero-home) — nothing is set by script, so the server
...                 and the browser render the same HTML (no hydration mismatch); a test reads the HTML as sent.
Test Tags           public    hero
Resource            ../resources/public.resource
Suite Setup         Start The Public Suite
Suite Teardown      Close Browser


*** Test Cases ***
On a phone the stacked title is above the pen, inside the frame and as large as the width allows
    [Template]    The stacked title on a ${width} × ${height} phone in the ${theme} theme is whole and in front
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

The light theme outlines the title on a phone only
    [Documentation]    Ink letters over the dark pen need the paper outline; the other themes and every desktop don't.
    ${phone_light}=    The title outline width on a 390 × 844 screen in the light theme    ${True}
    ${phone_dark}=    The title outline width on a 390 × 844 screen in the dark theme    ${True}
    ${desk_light}=    The title outline width on a 1440 × 900 screen in the light theme    ${False}
    Should Not Be Equal As Numbers    ${phone_light}    0    msg=no outline on the light-theme title on a phone
    Should Be Equal As Numbers    ${phone_dark}    0    msg=an outline on the dark-theme title
    Should Be Equal As Numbers    ${desk_light}    0    msg=the phone outline leaked to the desktop

On a desktop the hero title is not touched
    New Context    viewport=${{ {"width": 1440, "height": 900} }}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    2s
    ${s}=    Evaluate JavaScript    ${None}
    ...    () => { const h1 = document.querySelector("h1"); const frame = document.querySelector("[data-hero-photo]"); const cs = getComputedStyle(h1); return { z: cs.zIndex, align: cs.textAlign, display: getComputedStyle(h1.querySelector("[data-half]")).display, stackSize: getComputedStyle(frame).getPropertyValue("--stack-size").trim() }; }
    Should Be Equal    ${s}[z]    auto    msg=the title is raised above the cut-out on a desktop
    Should Be Equal    ${s}[align]    center    msg=the desktop title is no longer centred
    Should Be Equal    ${s}[display]    inline-block    msg=the title halves are stacked on a desktop
    Should Be Empty    ${s}[stackSize]    msg=the phone stack size leaked to the desktop
    [Teardown]    Close Context

The pen goes in front of the title only when it hides at most 35 percent of any letter
    [Documentation]    By default the title is in front of the pen (z 10, readable always). The page measures how much of
    ...                each letter's width the pen would hide (canvas on the real cut-out); only if no letter loses more
    ...                than 35 % does it set data-pen-over and the pen goes in front (like on desktop). With the photo in
    ...                the dev data the pen covers "L" 81–91 %, so the title stays in front; the test moves the pen away
    ...                from the letters and expects the switch, then puts it back and expects the title in front again.
    New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    5.6s
    ${before}=    Evaluate JavaScript    ${None}    () => ({ over: document.querySelector("section.hero-home").hasAttribute("data-pen-over"), z: getComputedStyle(document.querySelector("h1")).zIndex })
    Evaluate JavaScript    ${None}    () => { const i = [...document.querySelectorAll("[data-hero-cutout]")].find((e) => getComputedStyle(e.closest("[data-hero-for]")).display !== "none"); window.__penLeft = i.style.left; i.style.left = "900px"; const d = document.documentElement; d.setAttribute("data-theme", d.getAttribute("data-theme") || "original"); }
    Sleep    0.9s
    ${away}=    Evaluate JavaScript    ${None}    () => ({ over: document.querySelector("section.hero-home").hasAttribute("data-pen-over"), z: getComputedStyle(document.querySelector("h1")).zIndex })
    Should Be True    ${away}[over]    msg=the pen is clear of the letters but did not go in front
    Should Be Equal    ${away}[z]    auto    msg=the title is still raised above a pen that is clear of it
    Evaluate JavaScript    ${None}    () => { const i = [...document.querySelectorAll("[data-hero-cutout]")].find((e) => getComputedStyle(e.closest("[data-hero-for]")).display !== "none"); i.style.left = window.__penLeft; const d = document.documentElement; d.setAttribute("data-theme", d.getAttribute("data-theme") || "original"); }
    Sleep    0.9s
    ${back}=    Evaluate JavaScript    ${None}    () => ({ over: document.querySelector("section.hero-home").hasAttribute("data-pen-over"), z: getComputedStyle(document.querySelector("h1")).zIndex })
    Should Be Equal    ${back}[over]    ${before}[over]    msg=the decision did not return to the original after the pen moved back
    [Teardown]    Close Context

The hero HTML has no attribute that script adds
    [Documentation]    Regression (9 Dec 2026, "attributes didn't match … won't be patched up"): attributes that exist
    ...                in the browser but not in the HTML from the server. The hero section and the "masív" word must
    ...                carry only what the server wrote: after hydration, their attribute names are the same as in the
    ...                HTML as it was sent.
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
The stacked title on a ${width} × ${height} phone in the ${theme} theme is whole and in front
    New Context    viewport=${{ {"width": ${width}, "height": ${height}} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    Evaluate JavaScript    ${None}    () => localStorage.setItem("bw-theme", "${theme}")
    Reload
    Wait For Load State    networkidle
    Sleep    4.5s    # the letters finish assembling
    ${r}=    Evaluate JavaScript    ${None}
    ...    () => { const frame = document.querySelector("[data-hero-photo]"); const fr = frame.getBoundingClientRect(); const chars = [...document.querySelectorAll("h1 .ch")].map((c) => c.getBoundingClientRect()); const s = document.querySelector('[data-exit="right"]').getBoundingClientRect(); return { over: frame.closest("section").hasAttribute("data-pen-over"), theme: document.documentElement.dataset.theme, z: getComputedStyle(document.querySelector("h1")).zIndex, size: parseFloat(getComputedStyle(document.querySelector("h1")).fontSize), left: Math.min(...chars.map((c) => c.left)) - fr.left, right: fr.right - Math.max(...chars.map((c) => c.right)), scriptRight: fr.right - s.right, scriptLeft: s.left - fr.left }; }
    Should Be Equal    ${r}[theme]    ${theme}
    # name in front of the pen (z 10) unless the check found the pen hides at most 35 % of every letter
    Should Be True    "${r}[z]" == "10" or ${r}[over]    msg=the title is not above the cut-out and the pen is not cleared to go over it (z ${r}[z])
    Should Be True    ${r}[left] >= 6 and ${r}[right] >= 6    msg=${width}px: the title sticks out of the frame (left ${r}[left], right ${r}[right])
    Should Be True    ${r}[scriptRight] >= 0 and ${r}[scriptLeft] >= 0    msg=${width}px: "masív" sticks out of the frame
    Should Be True    ${r}[size] >= ${width} * 0.28    msg=the stacked title is not as large as the width allows (${r}[size] px)
    [Teardown]    Close Context

The title outline width on a ${width} × ${height} screen in the ${theme} theme
    [Arguments]    ${phone}
    New Context    viewport=${{ {"width": ${width}, "height": ${height}} }}    isMobile=${phone}    hasTouch=${phone}
    New Page    ${BASE_URL}/sk
    Evaluate JavaScript    ${None}    () => localStorage.setItem("bw-theme", "${theme}")
    Reload
    Wait For Load State    networkidle
    ${w}=    Evaluate JavaScript    ${None}    () => parseFloat(getComputedStyle(document.querySelector("h1")).webkitTextStrokeWidth) || 0
    Close Context
    RETURN    ${w}
