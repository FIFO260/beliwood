*** Settings ***
Documentation       Back / forward must return to exactly where the visitor was (9 Dec 2026, desktop trackpad
...                 swipe-back, the browser ← button, iPhone swipe): after opening a work from the home page and going
...                 back, the home page is at the same scroll position — also inside the pinned "Vybrané práce" — the
...                 intro does not replay, nothing in the page blocks the browser's swipe-back gesture
...                 (no overscroll-behavior on html/body at rest), and the mobile menu's scroll lock is released when
...                 the page is hidden (pagehide / bfcache). Only reads — runs on next dev and the production build.
Test Tags           public    navigation
# Firefox/Zen: npm run test:robot:firefox runs this suite (and 09_home_timeline) in Playwright's Firefox
Resource            ../resources/public.resource
Suite Setup         Start The Public Suite
Suite Teardown      Close Browser


*** Test Cases ***
Back returns to the same place on the home page
    [Template]    Back from a work returns to the same place on a ${kind} screen
    wide
    phone

The restore is invisible: the home page is never shown at a wrong position
    [Documentation]    Regression (9 Dec 2026, Zen): after swipe-back the page showed the growth rings and then visibly
    ...                glided down to "Vybrané práce". Every animation frame from the moment the home page is back is
    ...                logged; a frame where the page is visible (opacity > 0.1) must already be at the saved position,
    ...                and the smooth content must sit exactly where the scroll says (no glide still running).
    [Template]    The restore on a ${kind} screen is never visible at a wrong position
    wide
    phone

Forward and back again still return to the same place
    Open the home page and scroll to the selected works    wide
    ${before}=    The scroll state
    Open the work under the selected works photo
    Go Back
    Wait For Function    () => location.pathname === "/sk"
    Sleep    2.5s
    Go Forward
    Wait For Function    () => /^[/]sk[/]portfolio[/][0-9]+$/.test(location.pathname)
    Sleep    1s
    Go Back
    Wait For Function    () => location.pathname === "/sk"
    Sleep    2.5s
    ${after}=    The scroll state
    Should Be True    abs(${after}[y] - ${before}[y]) <= 20    msg=after forward and back again: y=${after}[y], was ${before}[y]
    [Teardown]    Close Context

Nothing at rest blocks the browser's swipe-back gesture
    [Documentation]    overscroll-behavior(-x) other than "auto" on html/body turns the horizontal swipe-back gesture off
    ...                in Chrome/Zen/Safari. It is only allowed while the mobile menu is open.
    New Context    viewport=${VIEWPORT}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    ${o}=    Evaluate JavaScript    ${None}
    ...    () => ({ html: getComputedStyle(document.documentElement).overscrollBehaviorX, body: getComputedStyle(document.body).overscrollBehaviorX })
    Should Be Equal    ${o}[html]    auto    msg=<html> blocks the swipe-back gesture
    Should Be Equal    ${o}[body]    auto    msg=<body> blocks the swipe-back gesture
    [Teardown]    Close Context

A horizontal trackpad swipe is left to the browser, a vertical scroll is still handled
    [Documentation]    Firefox/Zen (and Chrome on a Mac) start the two-finger swipe-back from horizontal wheel events the
    ...                page does not cancel. The smooth scroll's normaliser cancels every wheel event it sees, so
    ...                horizontal ones must not reach it. A cancelable wheel event is dispatched: dispatchEvent returns
    ...                false when somebody called preventDefault(). The vertical one MUST come back cancelled, otherwise
    ...                the normaliser is off and the horizontal "not cancelled" proves nothing.
    New Context    viewport=${VIEWPORT}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    1.5s
    ${r}=    Evaluate JavaScript    ${None}
    ...    () => { const fire = (dx, dy) => document.body.dispatchEvent(new WheelEvent("wheel", { deltaX: dx, deltaY: dy, bubbles: true, cancelable: true })); return { smoother: !!window.__smoother, horizontal: fire(80, 0), diagonal: fire(50, 10), vertical: fire(0, 80) }; }
    Skip If    not ${r}[smoother]    msg=no smooth scroll on this screen (the normaliser is off, nothing to check)
    Should Not Be True    ${r}[vertical]    msg=a vertical wheel event was not handled — the normaliser is off, this test proves nothing
    Should Be True    ${r}[horizontal]    msg=a horizontal wheel event was cancelled — the browser's swipe-back gesture cannot start
    Should Be True    ${r}[diagonal]    msg=a mostly-horizontal wheel event was cancelled — the swipe-back gesture cannot start
    [Teardown]    Close Context

The mobile menu's scroll lock is released when the page is hidden
    New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Wait For Elements State    css=header details summary    visible
    Click    css=header details summary
    Wait For Elements State    css=#mobile-menu    visible
    ${locked}=    Evaluate JavaScript    ${None}    () => document.body.style.position === "fixed" || getComputedStyle(document.documentElement).overflow === "hidden"
    Should Be True    ${locked}    msg=the menu did not lock the page (the test would prove nothing)
    # the page goes into the browser's back/forward cache (iPhone swipe, ← button to another site)
    Evaluate JavaScript    ${None}    () => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }))
    Sleep    0.6s
    ${after}=    Evaluate JavaScript    ${None}
    ...    () => ({ open: document.querySelector("header details").open, pos: getComputedStyle(document.body).position, ov: getComputedStyle(document.documentElement).overflow, obx: getComputedStyle(document.documentElement).overscrollBehaviorX })
    Should Not Be True    ${after}[open]    msg=the menu is still open after pagehide
    Should Not Be Equal    ${after}[pos]    fixed    msg=<body> is still pinned (scroll lock not released)
    Should Not Be Equal    ${after}[ov]    hidden    msg=<html> still has overflow hidden
    Should Be Equal    ${after}[obx]    auto    msg=overscroll-behavior stayed on after the lock
    [Teardown]    Close Context


*** Keywords ***
Open the home page and scroll to the selected works
    [Arguments]    ${kind}
    IF    "${kind}" == "wide"
        New Context    viewport=${{ {"width": 1440, "height": 900} }}
    ELSE
        New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    END
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    1.5s
    # The position a visitor would scroll to: wide = 900 px into the pinned section (the 3rd work or so), phone =
    # 600 px into the stacked list. Set through the smoother / window, like scrolling does (Playwright's own
    # scrollIntoView would move the smoother's wrapper element instead of the window).
    Evaluate JavaScript    ${None}
    ...    () => { const top = document.querySelector(".works").getBoundingClientRect().top + scrollY; const y = Math.round(top + ${{ 900 if "${kind}" == "wide" else 600 }}); if (window.__smoother) window.__smoother.scrollTo(y, false); else window.scrollTo({ top: y, behavior: "instant" }); }
    Sleep    2s

The restore on a ${kind} screen is never visible at a wrong position
    Open the home page and scroll to the selected works    ${kind}
    ${before}=    The scroll state
    # one frame logger for the whole visit: the layout (wrapper, content) survives client-side navigation
    Evaluate JavaScript    ${None}
    ...    () => { window.__frames = []; const wrap = document.querySelector("#smooth-wrapper"); const content = document.querySelector("#smooth-content"); const tick = () => { window.__frames.push({ home: !!document.querySelector(".works"), path: location.pathname, y: Math.round(scrollY), op: parseFloat(getComputedStyle(wrap).opacity), sm: !!window.__smoother, ty: Math.round(new DOMMatrix(getComputedStyle(content).transform).m42) }); requestAnimationFrame(tick); }; tick(); }
    Open the work under the selected works photo
    Sleep    1.5s
    Evaluate JavaScript    ${None}    () => { window.__frames.length = 0; }
    Go Back
    Wait For Function    () => location.pathname === "/sk"
    Sleep    3s
    ${frames}=    Evaluate JavaScript    ${None}    () => window.__frames
    ${home}=    Evaluate    [f for f in $frames if f["home"]]
    Should Not Be Empty    ${home}    msg=the home page was never shown after back (${{ len($frames) }} frames)
    ${bad}=    Evaluate    [f for f in $home if f["op"] > 0.1 and (abs(f["y"] - ${before}[y]) > 20 or (f["sm"] and abs(-f["ty"] - f["y"]) > 30))]
    Should Be Empty    ${bad}    msg=${{ len($bad) }} visible frame(s) at a wrong position (target y=${before}[y]); first: ${{ $bad[0] if $bad else None }}
    # nothing is left behind: not hidden, no transition switch-off, no inline leftovers
    ${left}=    Evaluate JavaScript    ${None}
    ...    () => ({ flag: document.documentElement.hasAttribute("data-restoring"), op: document.querySelector("#smooth-wrapper").style.opacity, tr: document.querySelector("#smooth-wrapper").style.transition })
    Should Not Be True    ${left}[flag]    msg=<html data-restoring> was left on (CSS transitions stay off)
    Should Be Empty    ${left}[op]    msg=the page wrapper keeps an inline opacity (${left}[op])
    Should Be Empty    ${left}[tr]    msg=the page wrapper keeps an inline transition
    [Teardown]    Close Context

Open the work under the selected works photo
    [Documentation]    A real click on the photo link of the work on screen; done in the page so nothing scrolls first.
    Evaluate JavaScript    ${None}    () => (document.querySelector('.work[data-active="true"] .work-photo-link') || document.querySelector(".work-photo-link")).click()
    Wait For Function    () => /^[/]sk[/]portfolio[/][0-9]+$/.test(location.pathname)

The scroll state
    ${s}=    Evaluate JavaScript    ${None}
    ...    () => ({ y: Math.round(scrollY), active: [...document.querySelectorAll(".work")].findIndex((w) => w.dataset.active === "true"), intro: document.querySelectorAll(".is-intro").length, introAttr: document.documentElement.hasAttribute("data-intro") })
    RETURN    ${s}

Back from a work returns to the same place on a ${kind} screen
    Open the home page and scroll to the selected works    ${kind}
    ${before}=    The scroll state
    Should Be True    ${before}[y] > 300    msg=the test did not scroll the home page (y=${before}[y])
    Open the work under the selected works photo
    Sleep    1.5s
    Go Back
    Wait For Function    () => location.pathname === "/sk"
    Sleep    2.5s    # the position is re-applied until the pinned sections have their final height
    ${after}=    The scroll state
    Should Be True    abs(${after}[y] - ${before}[y]) <= 20    msg=${kind}: back landed at y=${after}[y], was ${before}[y]
    IF    "${kind}" == "wide"
        Should Be Equal As Integers    ${after}[active]    ${before}[active]    msg=a different work is on screen after back
    END
    Should Be Equal As Integers    ${after}[intro]    0    msg=the intro played again on back
    [Teardown]    Close Context
