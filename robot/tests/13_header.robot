*** Settings ***
Documentation       The site header as plain words (9 Dec 2026): no pills, circles, dots, borders or filled
...                 backgrounds on any control; links, language, theme and "Pohyb" all in the same comfortable size
...                 (16–17 px at 1440 px); the active item has a thin underline; the BeliWood logotype stays in the
...                 centre; transparent over the hero, a flat bar once you scroll off it; phones keep "Menu".
Test Tags           public    header
Resource            ../resources/public.resource
Suite Setup         Start The Public Suite
Suite Teardown      Close Browser


*** Test Cases ***
At 1440 px every header control is plain text of the same size
    [Template]    The header controls at 1440 px in the ${theme} theme are plain words
    original
    dark
    light

The logotype is in the centre and nothing overlaps at 1280 and 1440 px
    [Template]    The header row at ${width} px has the logotype centred and no overlap
    1280
    1440

The active page, language, theme and motion are underlined
    New Context    viewport=${{ {"width": 1440, "height": 900} }}
    New Page    ${BASE_URL}/sk/portfolio
    Wait For Load State    networkidle
    ${u}=    Evaluate JavaScript    ${None}
    ...    () => { const line = (el) => getComputedStyle(el).textDecorationLine.includes("underline"); const all = [...document.querySelectorAll("header a, header label, header button")]; const by = (t) => all.find((e) => (e.textContent || "").trim().startsWith(t)); return { page: line(by("Portfólio")), otherPage: line(by("Materiály")), lang: line(by("SK")), otherLang: line(by("EN")), theme: line(all.find((e) => e.tagName === "LABEL" && e.querySelector("input:checked"))), motion: line(by("Pohyb")) }; }
    Should Be True    ${u}[page]    msg=the current page is not underlined
    Should Not Be True    ${u}[otherPage]    msg=another page is underlined
    Should Be True    ${u}[lang]    msg=the current language is not underlined
    Should Not Be True    ${u}[otherLang]    msg=another language is underlined
    Should Be True    ${u}[theme]    msg=the current theme is not underlined
    Should Be True    ${u}[motion]    msg="Pohyb" (on) is not underlined
    [Teardown]    Close Context

The header is transparent over the hero and a flat bar after scrolling off it
    New Context    viewport=${{ {"width": 1440, "height": 900} }}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    2s
    ${top}=    Evaluate JavaScript    ${None}    () => getComputedStyle(document.querySelector("header")).backgroundColor
    Should Match Regexp    ${top}    ^rgba\\(0, 0, 0, 0\\)$|^transparent$    msg=the header has a background over the hero: ${top}
    Mouse Move    720    450
    FOR    ${i}    IN RANGE    16
        Mouse Wheel    0    250
        Sleep    0.04s
    END
    Sleep    1s
    FOR    ${i}    IN RANGE    3
        Mouse Wheel    0    -120
        Sleep    0.04s
    END
    Sleep    1.2s
    ${bar}=    Evaluate JavaScript    ${None}
    ...    () => { const h = document.querySelector("header"); const cs = getComputedStyle(h); return { bg: cs.backgroundColor, top: Math.round(h.getBoundingClientRect().top), radius: cs.borderRadius, border: cs.borderTopWidth + "/" + cs.borderBottomWidth }; }
    Should Be Equal As Integers    ${bar}[top]    0    msg=the header did not come back on scrolling up
    Should Not Match Regexp    ${bar}[bg]    ^rgba\\(0, 0, 0, 0\\)$|^transparent$    msg=no flat bar behind the header over content
    Should Be Equal    ${bar}[border]    0px/0px    msg=the bar has a border
    [Teardown]    Close Context

On a phone the header keeps Menu, no pills, and the menu links are plain
    New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk/o-mne
    Wait For Load State    networkidle
    ${p}=    Evaluate JavaScript    ${None}
    ...    () => { const s = document.querySelector("header details summary"); const cs = getComputedStyle(s); const links = document.querySelector("header ul"); return { menu: s.getBoundingClientRect().width > 0, border: cs.borderTopWidth, bg: cs.backgroundColor, radius: cs.borderRadius, desktopRow: links ? getComputedStyle(links).display : "none" }; }
    Should Be True    ${p}[menu]    msg=no Menu button on a phone
    Should Be Equal    ${p}[border]    0px    msg=the Menu button has a border
    Should Be Equal    ${p}[radius]    0px    msg=the Menu button is rounded
    Should Be Equal    ${p}[desktopRow]    none    msg=the desktop link row shows on a phone
    Click    css=header details summary
    Wait For Elements State    css=#mobile-menu    visible
    ${m}=    Evaluate JavaScript    ${None}
    ...    () => [...document.querySelectorAll("#mobile-menu a, #mobile-menu label, #mobile-menu button")].map((e) => { const cs = getComputedStyle(e); return { t: (e.textContent || "").trim(), border: cs.borderTopWidth, radius: cs.borderRadius }; }).filter((x) => x.border !== "0px" || x.radius !== "0px")
    Should Be Empty    ${m}    msg=menu items with a border or rounded corners: ${m}
    [Teardown]    Close Context

From 1280 px the full row shows; below it the Menu button does
    New Context    viewport=${{ {"width": 1279, "height": 800} }}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    ${narrow}=    Evaluate JavaScript    ${None}    () => getComputedStyle(document.querySelector("header details")).display
    Should Not Be Equal    ${narrow}    none    msg=no Menu button at 1279 px (the row would collide with the logotype)
    Set Viewport Size    1280    800
    Sleep    0.5s
    ${wide}=    Evaluate JavaScript    ${None}    () => getComputedStyle(document.querySelector("header details")).display
    Should Be Equal    ${wide}    none    msg=the Menu button still shows at 1280 px
    [Teardown]    Close Context


The header has breathing room from the edges and the logotype keeps its place
    [Documentation]    Words sit one gutter inside the hero frame: 24 px from the screen edge on a phone (frame inset 8 +
    ...                gutter 16) and 44 px on a desktop (12 + 32); the text is centred in an 88 px row. The logotype is
    ...                at the centre on a desktop and at the left padding on a phone.
    [Template]    The header spacing at ${width} px
    390
    1440

*** Keywords ***
The header spacing at ${width} px
    IF    ${width} < 500
        New Context    viewport=${{ {"width": ${width}, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    ELSE
        New Context    viewport=${{ {"width": ${width}, "height": 900} }}
    END
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    1.5s
    ${g}=    Evaluate JavaScript    ${None}
    ...    () => { const r = (e) => e.getBoundingClientRect(); const nav = document.querySelector("header nav"); const items = [...nav.querySelectorAll("a, summary, label, button")].filter((e) => r(e).width > 0 && !e.closest("details > div")); const logo = r(nav.querySelector("a[aria-label]")); const frame = r(document.querySelector("[data-hero-photo]")); return { left: Math.round(Math.min(...items.map((e) => r(e).left))), right: Math.round(innerWidth - Math.max(...items.map((e) => r(e).right))), frameLeft: Math.round(frame.left), logoCentre: (logo.left + logo.right) / 2, vw: innerWidth, logoLeft: Math.round(logo.left), centreY: Math.round(r(items[0]).top + r(items[0]).height / 2), h: Math.round(r(document.querySelector("header")).height) }; }
    ${edge}=    Set Variable If    ${width} < 500    ${24}    ${44}
    Should Be True    abs(${g}[left] - ${edge}) <= 1    msg=the header starts ${g}[left] px from the edge (expected ${edge}): ${g}
    Should Be True    abs(${g}[right] - ${edge}) <= 1    msg=the header ends ${g}[right] px from the edge (expected ${edge}): ${g}
    Should Be True    ${g}[left] - ${g}[frameLeft] >= 16    msg=the words are closer than one gutter to the hero frame edge: ${g}
    Should Be True    abs(${g}[centreY] - 44) <= 1    msg=the header words are not centred in the 88 px row: ${g}
    IF    ${width} >= 500
        Should Be True    abs(${g}[logoCentre] - ${g}[vw] / 2) <= 2    msg=the logotype is not centred: ${g}
    ELSE
        Should Be True    abs(${g}[logoLeft] - ${edge}) <= 1    msg=the phone logotype is not at the left padding: ${g}
    END
    [Teardown]    Close Context

The header controls at 1440 px in the ${theme} theme are plain words
    New Context    viewport=${{ {"width": 1440, "height": 900} }}
    New Page    ${BASE_URL}/sk
    Evaluate JavaScript    ${None}    () => localStorage.setItem("bw-theme", "${theme}")
    Reload
    Wait For Load State    networkidle
    Sleep    2s
    ${r}=    Evaluate JavaScript    ${None}
    ...    () => { const items = [...document.querySelectorAll("header a, header label, header button")].filter((e) => e.getBoundingClientRect().width > 0 && e.closest("details") === null); const bad = []; const sizes = new Set(); for (const e of items) { const cs = getComputedStyle(e); if (e.closest("a[aria-label]") && e.querySelector("svg")) continue; if (cs.borderTopWidth !== "0px" || cs.borderRadius !== "0px" || (cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent")) bad.push((e.textContent || "").trim() + " " + cs.borderTopWidth + " " + cs.borderRadius + " " + cs.backgroundColor); sizes.add(Math.round(parseFloat(cs.fontSize) * 10) / 10); } return { n: items.length, bad, sizes: [...sizes] }; }
    Should Be True    ${r}[n] >= 10    msg=too few header controls found: ${r}
    Should Be Empty    ${r}[bad]    msg=header controls with a border, rounded corners or a background: ${r}[bad]
    FOR    ${s}    IN    @{r}[sizes]
        Should Be True    16 <= ${s} <= 17.5    msg=header text is ${s} px, not 16–17.5 px (${r}[sizes])
    END
    [Teardown]    Close Context

The header row at ${width} px has the logotype centred and no overlap
    New Context    viewport=${{ {"width": ${width}, "height": 800} }}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    1.5s
    ${g}=    Evaluate JavaScript    ${None}
    ...    () => { const nav = document.querySelector("header nav"); const left = nav.querySelector("ul").getBoundingClientRect(); const logo = nav.querySelector('a[aria-label] svg, a[aria-label]').getBoundingClientRect(); const right = nav.querySelector("div.hidden").getBoundingClientRect(); return { vw: innerWidth, left: { l: left.left, r: left.right }, logo: { l: logo.left, r: logo.right, c: (logo.left + logo.right) / 2 }, right: { l: right.left, r: right.right }, h: Math.round(document.querySelector("header").getBoundingClientRect().height) }; }
    Should Be True    abs(${g}[logo][c] - ${g}[vw] / 2) <= 3    msg=the logotype is not centred: ${g}
    Should Be True    ${g}[left][r] < ${g}[logo][l] - 16    msg=the links run into the logotype: ${g}
    Should Be True    ${g}[logo][r] < ${g}[right][l] - 16    msg=the controls run into the logotype: ${g}
    Should Be Equal As Integers    ${g}[h]    88    msg=the header row wrapped or changed height (${g}[h])
    [Teardown]    Close Context
