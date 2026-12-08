*** Settings ***
Documentation       The public site in all four languages: every page loads in its language; nothing on it sells or
...                 offers anything (SPEC §14 — not even in the HTML a search engine reads); the author's name is not
...                 on the site until he agrees (AUTHOR_NAME_CONFIRMED in lib/author.ts); old addresses redirect
...                 permanently (308). Only reads — runs on next dev and on the production build.
Test Tags           public
Resource            ../resources/public.resource
Suite Setup         Start The Public Suite
Suite Teardown      Close Browser


*** Test Cases ***
Every page loads in its own language
    FOR    ${path}    IN    @{PAGES}
        ${html}=    The HTML of    ${path}
        ${lang}=    The language of    ${path}
        ${got}=    Html Lang Of    ${html}
        Should Be Equal    ${got}    ${lang}    msg=${path}: <html lang="${got}">
    END

A visitor sees a heading on the main pages in every language
    [Template]    The page ${path} shows a heading to a visitor
    /sk
    /en/portfolio
    /de/materialy
    /pl/o-mne

Nothing on the site sells or offers anything
    [Documentation]    Prices, košík, objednať, skladom, na mieru… in SK (lib/salesPhrases.ts) and EN/DE/PL. Only
    ...                the exact sentences of the privacy notice that say the site sells nothing are left out.
    ${found}=    Create Dictionary
    FOR    ${path}    IN    @{PAGES}
        ${html}=    The HTML of    ${path}
        ${lang}=    The language of    ${path}
        ${hits}=    Sales Words In    ${html}    ${lang}
        IF    ${hits}    Set To Dictionary    ${found}    ${path}=${hits}
    END
    Should Be Empty    ${found}    msg=Sales words found: ${found}

The author's name is not on the site until he agrees
    ${author}=    The Author Name Switch
    Skip If    ${author}[confirmed]    AUTHOR_NAME_CONFIRMED is true — the name may appear now.
    ${found}=    Create List
    FOR    ${path}    IN    @{PAGES}
        ${html}=    The HTML of    ${path}
        ${count}=    Evaluate    $html.lower().count($author["name"].lower())
        IF    ${count} > 0    Append To List    ${found}    ${path} (${count}×)
    END
    Should Be Empty    ${found}    msg=The author's name appears on: ${found}

Old addresses redirect permanently
    [Template]    ${old} redirects with 308 to ${new}
    /sk/portfolio/v10       /sk/portfolio/\\d+
    /sk/kolekcia            /sk/portfolio
    /de/products            /de/portfolio
    /pl/gdpr                /pl/ochrana-udajov


The mobile menu is an opaque full-screen panel and locks the page
    [Documentation]    Regression (8 Dec 2026, iPhone Safari, production): with the menu open the page behind it showed
    ...                through and could be scrolled — and scrolling hid the header, taking the menu with it. Now the
    ...                menu covers the whole screen with the theme background, the page is locked (body fixed), the
    ...                header stays, and closing returns to the exact scroll position. Every theme, 390 px.
    [Template]    The mobile menu on a 390 px phone in the theme ${theme}
    original
    dark
    light


*** Keywords ***
The page ${path} shows a heading to a visitor
    New Context    viewport=${VIEWPORT}
    New Page    ${BASE_URL}${path}
    Wait For Elements State    css=h1 >> nth=0    visible
    [Teardown]    Close Context

${old} redirects with 308 to ${new}
    ${response}=    Raw Request    GET    ${BASE_URL}${old}
    Should Be Equal As Integers    ${response}[status]    308
    Should Match Regexp    ${response}[location]    ^(${BASE_URL})?${new}$

The mobile menu on a 390 px phone in the theme ${theme}
    New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    # the theme the visitor chose, as the toggle stores it; the head script applies it on the next load
    Evaluate JavaScript    ${None}    () => localStorage.setItem("bw-theme", "${theme}")
    Reload
    Wait For Elements State    css=header details summary    visible
    # a little way down, then up a bit so the header is back (it hides while scrolling down)
    Evaluate JavaScript    ${None}    () => window.scrollTo(0, 900)
    Sleep    0.8s
    Evaluate JavaScript    ${None}    () => window.scrollTo(0, 800)
    Wait For Elements State    css=header details summary    visible
    Sleep    0.8s
    Click    css=header details summary
    Wait For Elements State    css=#mobile-menu    visible
    Sleep    0.5s
    # try to scroll the page behind the menu (wheel and script)
    Mouse Move    200    300
    FOR    ${i}    IN RANGE    5
        Mouse Wheel    0    300
    END
    Evaluate JavaScript    ${None}    () => window.scrollBy(0, 400)
    Sleep    0.6s
    ${m}=    Evaluate JavaScript    ${None}
    ...    () => {
    ...      const panel = document.querySelector("#mobile-menu");
    ...      const r = panel.getBoundingClientRect();
    ...      const covered = [[8, 8], [195, 120], [382, 300], [195, 520], [8, 836], [382, 836]]
    ...        .map(([x, y]) => !!document.elementFromPoint(x, y)?.closest("#mobile-menu, header"));
    ...      return { box: [r.x, r.y, r.width, r.height], vh: innerHeight, vw: innerWidth, bg: getComputedStyle(panel).backgroundColor,
    ...        covered, locked: getComputedStyle(document.body).position === "fixed", headerTop: document.querySelector("header").getBoundingClientRect().top,
    ...        theme: document.documentElement.getAttribute("data-theme") };
    ...    }
    Log    ${theme}: ${m}
    Should Be Equal    ${m}[theme]    ${theme}
    Should Be Equal As Numbers    ${m}[box][0]    0
    Should Be Equal As Numbers    ${m}[box][1]    0
    Should Be Equal As Numbers    ${m}[box][2]    ${m}[vw]    msg=the menu does not cover the whole width
    Should Be Equal As Numbers    ${m}[box][3]    ${m}[vh]    msg=the menu does not cover the whole height (the page shows below it)
    Should Match Regexp    ${m}[bg]    ^rgb\\(    msg=the menu background is not opaque: ${m}[bg]
    Should Not Contain    ${m}[covered]    ${False}    msg=something of the page (not the menu or the header) is on top of the menu
    Should Be True    ${m}[locked]    msg=the page behind the menu is not locked
    Should Be Equal As Numbers    ${m}[headerTop]    0    msg=the header (and the menu in it) moved away
    # closing: Escape → the page is exactly where it was, nothing is left locked
    Keyboard Key    press    Escape
    Sleep    0.6s
    ${after}=    Evaluate JavaScript    ${None}
    ...    () => ({ y: Math.round(scrollY), locked: getComputedStyle(document.body).position === "fixed", open: document.querySelector("header details").open })
    Should Be Equal As Integers    ${after}[y]    800    msg=the page jumped when the menu closed
    Should Not Be True    ${after}[locked]
    Should Not Be True    ${after}[open]
    [Teardown]    Close Context
