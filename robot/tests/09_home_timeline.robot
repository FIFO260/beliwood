*** Settings ***
Documentation       Two things on the public pages that broke or were missing (9 Dec 2026):
...                 (1) the timeline on /portfolio: the small square travels down the centre line, the line above it
...                 gets brighter, the current year is highlighted — in the full profile AND in "lite" (a slow device or
...                 a slow first measurement; before, "lite" left every year dimmed and the square stuck at the top);
...                 the photos stay inside the content width (right of the year panel, inside the window);
...                 (2) home "Vybrané práce": the photo opens the work like the "Pozrieť dielo" button does, and the
...                 button stays the one focusable link (the photo link is tabindex -1 and aria-hidden).
...                 Only reads — runs on next dev and on the production build.
Test Tags           public    timeline
Resource            ../resources/public.resource
Suite Setup         Start The Public Suite
Suite Teardown      Close Browser


*** Test Cases ***
The timeline marker follows the scroll
    [Template]    The timeline marker follows the scroll on ${path} at ${width} × ${height} px in the ${profile} profile
    /sk/portfolio    1440    900     full
    /sk/portfolio    1920    1080    full
    /sk/portfolio    1440    900     lite
    /sk              1440    900     full
    /sk              1440    900     lite

The timeline photos stay inside the content width
    [Template]    The timeline photos are inside the content at ${width} × ${height} px
    1440    900
    1920    1080

On the home page the photo of a selected work opens the work
    [Documentation]    Wide window (the section is pinned, one work per screen) and phone (stacked). The photo link is
    ...                the same target as the "Pozrieť dielo" button, but not in the tab order or the reading order.
    [Template]    Clicking the selected work's photo opens its detail on a ${kind} screen
    wide
    phone


*** Keywords ***
Open ${path} in the ${profile} profile
    [Arguments]    ${width}    ${height}
    New Context    viewport=${{ {"width": ${width}, "height": ${height}} }}
    New Page    ${BASE_URL}/sk
    # a stored slow measurement is exactly what makes a session "lite"
    IF    "${profile}" == "lite"
        Evaluate JavaScript    ${None}    () => sessionStorage.setItem("bw-fps-lite", "low")
    END
    Go To    ${BASE_URL}${path}
    Wait For Load State    networkidle
    Wait For Function    () => document.documentElement.dataset.motion === "${profile}"
    Sleep    2s

The timeline marker follows the scroll on ${path} at ${width} × ${height} px in the ${profile} profile
    [Documentation]    /sk/portfolio is the whole timeline; /sk is the teaser on the home page (below the pinned works).
    Open ${path} in the ${profile} profile    ${width}    ${height}
    IF    "${path}" == "/sk"
        Scroll To Element    css=.timeline
        Sleep    1.5s
    END
    Mouse Move    ${${width} / 2}    ${${height} / 2}
    ${ys}=    Create List
    ${sawYear}=    Set Variable    ${False}
    ${sawProgress}=    Set Variable    ${False}
    FOR    ${step}    IN RANGE    14
        ${m}=    The timeline marker
        Append To List    ${ys}    ${m}[dotY]
        IF    ${m}[progress] > 0.05
            ${sawProgress}=    Set Variable    ${True}
        END
        # the year of the current row is the one shown beside the square
        IF    $m['current'] and $m['pill'] == $m['current']
            ${sawYear}=    Set Variable    ${True}
        END
        FOR    ${i}    IN RANGE    5
            Mouse Wheel    0    150
            Sleep    0.04s
        END
        Sleep    0.7s
    END
    ${travel}=    Evaluate    max($ys) - min($ys)
    Should Be True    ${travel} > 300    msg=the square did not travel down the line (${ys}) in the ${profile} profile
    Should Be True    ${sawProgress}    msg=the line above the square never got brighter (${profile})
    Should Be True    ${sawYear}    msg=the current year was never highlighted beside the square (${profile})
    [Teardown]    Close Context

The timeline marker
    ${m}=    Evaluate JavaScript    ${None}
    ...    () => { const dot = document.querySelector(".timeline > span:nth-of-type(3)"); const prog = document.querySelector(".tl-progress"); const cur = document.querySelector("[data-year-row].is-current"); return { dotY: Math.round(new DOMMatrix(getComputedStyle(dot).transform).m42), progress: new DOMMatrix(getComputedStyle(prog).transform).d, current: cur && /^[0-9]{4}$/.test(cur.dataset.year || "") ? cur.dataset.year : null, pill: (document.querySelector(".tl-dot-year")?.textContent || "") }; }
    RETURN    ${m}

The timeline photos are inside the content at ${width} × ${height} px
    Open /sk/portfolio in the full profile    ${width}    ${height}
    ${boxes}=    Evaluate JavaScript    ${None}
    ...    () => ({ vw: innerWidth, rail: document.querySelector("nav[aria-label] ol")?.getBoundingClientRect().right ?? 0, items: [...document.querySelectorAll(".tl-item")].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }) })
    Should Not Be Empty    ${boxes}[items]    msg=no photos on the timeline
    FOR    ${box}    IN    @{boxes}[items]
        Should Be True    ${box}[0] >= ${boxes}[rail]    msg=a timeline photo starts at x=${box}[0], left of the year panel (ends at ${boxes}[rail])
        Should Be True    ${box}[1] <= ${boxes}[vw]    msg=a timeline photo ends at x=${box}[1], past the window (${boxes}[vw])
    END
    [Teardown]    Close Context

Clicking the selected work's photo opens its detail on a ${kind} screen
    IF    "${kind}" == "wide"
        New Context    viewport=${{ {"width": 1440, "height": 900} }}
    ELSE
        New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    END
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Scroll To Element    css=.works
    Sleep    2s    # pinned: the first work's photo is revealed from below
    ${info}=    Evaluate JavaScript    ${None}
    ...    () => { const w = document.querySelector('.work[data-active="true"], .work'); const a = w.querySelector(".work-photo-link"); const b = w.querySelector(".work-cta"); return { photoHref: a?.getAttribute("href"), tabindex: a?.getAttribute("tabindex"), hidden: a?.getAttribute("aria-hidden"), buttonHref: b?.getAttribute("href"), mode: document.querySelector(".works").dataset.mode }; }
    Should Not Be Equal    ${info}[photoHref]    ${None}    msg=the photo of the selected work is not a link
    Should Be Equal    ${info}[photoHref]    ${info}[buttonHref]    msg=the photo and the button open different pages
    Should Be Equal    ${info}[tabindex]    -1    msg=the photo link is in the tab order (two links for one work)
    Should Be Equal    ${info}[hidden]    true    msg=the photo link is in the reading order (two links for one work)
    Should Be Equal    ${info}[mode]    ${{ "pin" if "${kind}" == "wide" else "stack" }}    msg=the section is in the wrong mode for this screen
    Click    css=.work[data-active="true"] .work-photo-link >> nth=0
    Wait For Function    () => /^[/]sk[/]portfolio[/][0-9]+$/.test(location.pathname)
    [Teardown]    Close Context
