*** Settings ***
Documentation       The home hero title on a phone (9 Dec 2026): the pen cut-out covered "I" and "W" of BELIWOOD
...                 ("BEL  VOOD"), and splitting the title around the pen looked cheap. On a phone (< 768 px) the
...                 title is now BIG and IN FRONT of the pen — either one line across the width ("line") or BELI over
...                 WOOD ("stack"), each as large as the width allows. In the light theme the ink title gets a thin
...                 paper outline, so letters over the dark pen don't merge with it. Desktop is unchanged.
Test Tags           public    hero
Resource            ../resources/public.resource
Suite Setup         Start The Public Suite
Suite Teardown      Close Browser


*** Test Cases ***
On a phone the title is above the pen and inside the hero frame
    [Documentation]    Both layouts, at the narrowest and widest common phone widths, in every theme.
    [Template]    The ${layout} title on a ${width} × ${height} phone in the ${theme} theme is whole and in front
    line     320    568    original
    line     390    844    original
    line     430    932    dark
    stack    320    568    original
    stack    390    844    dark
    stack    390    844    light
    stack    430    932    original

In the stacked layout BELI is above WOOD and "masív" is under WOOD
    New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    4.5s
    ${g}=    Evaluate JavaScript    ${None}
    ...    () => { document.querySelector("[data-hero-photo]").closest("section").setAttribute("data-hero-phone", "stack"); const top = (a, b) => { const r = [...document.querySelectorAll("h1 .ch")].slice(a, b).map((c) => c.getBoundingClientRect()); return { top: Math.min(...r.map((x) => x.top)), bottom: Math.max(...r.map((x) => x.bottom)), left: Math.min(...r.map((x) => x.left)), right: Math.max(...r.map((x) => x.right)) }; }; const s = document.querySelector("[data-hero-script]").getBoundingClientRect(); return { beli: top(0, 4), wood: top(4, 8), script: { top: s.top, right: s.right } }; }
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
    ...    () => { const h1 = document.querySelector("h1"); const frame = document.querySelector("[data-hero-photo]"); const cs = getComputedStyle(h1); return { z: cs.zIndex, align: cs.textAlign, inline: ["--hero-size", "--text-hero"].filter((v) => frame.style.getPropertyValue(v)).join(","), stackSize: getComputedStyle(frame).getPropertyValue("--stack-size").trim() }; }
    Should Be Equal    ${s}[z]    auto    msg=the title is raised above the cut-out on a desktop
    Should Be Equal    ${s}[align]    center    msg=the desktop title is no longer centred
    Should Be Empty    ${s}[inline]    msg=inline hero variables on a desktop frame
    Should Be Empty    ${s}[stackSize]    msg=the phone stack size leaked to the desktop
    [Teardown]    Close Context


*** Keywords ***
The ${layout} title on a ${width} × ${height} phone in the ${theme} theme is whole and in front
    New Context    viewport=${{ {"width": ${width}, "height": ${height}} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    Evaluate JavaScript    ${None}    () => localStorage.setItem("bw-theme", "${theme}")
    Reload
    Wait For Load State    networkidle
    Sleep    4.5s    # the letters finish assembling
    ${r}=    Evaluate JavaScript    ${None}
    ...    () => { const frame = document.querySelector("[data-hero-photo]"); frame.closest("section").setAttribute("data-hero-phone", "${layout}"); const fr = frame.getBoundingClientRect(); const chars = [...document.querySelectorAll("h1 .ch")].map((c) => c.getBoundingClientRect()); const s = document.querySelector("[data-hero-script]").getBoundingClientRect(); return { theme: document.documentElement.dataset.theme, z: getComputedStyle(document.querySelector("h1")).zIndex, size: parseFloat(getComputedStyle(document.querySelector("h1")).fontSize), left: Math.min(...chars.map((c) => c.left)) - fr.left, right: fr.right - Math.max(...chars.map((c) => c.right)), scriptRight: fr.right - s.right, scriptLeft: s.left - fr.left }; }
    Sleep    0.4s
    Should Be Equal    ${r}[theme]    ${theme}
    Should Be Equal    ${r}[z]    10    msg=the title is not above the cut-out
    Should Be True    ${r}[left] >= 6 and ${r}[right] >= 6    msg=${layout} ${width}px: the title sticks out of the frame (left ${r}[left], right ${r}[right])
    Should Be True    ${r}[scriptRight] >= 0 and ${r}[scriptLeft] >= 0    msg=${layout} ${width}px: "masív" sticks out of the frame
    IF    "${layout}" == "stack"
        Should Be True    ${r}[size] >= ${width} * 0.28    msg=the stacked title is not as large as the width allows (${r}[size] px)
    END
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
