*** Settings ***
Documentation       The public site: every page in the four languages, read as a search engine gets it (the whole
...                 HTML, including the React data and JSON-LD) or as a visitor sees it in a browser.
Resource            common.resource
Library             ../libraries/public_site.py


*** Keywords ***
Start The Public Suite
    Start The Read-Only Suite
    ${pages}=    The Public Pages    ${BASE_URL}
    Set Suite Variable    @{PAGES}    @{pages}
    Log    ${pages}

The language of
    [Arguments]    ${path}
    RETURN    ${path.split("/")[1]}

The HTML of
    [Arguments]    ${path}
    ${response}=    Raw Request    GET    ${BASE_URL}${path}
    Should Be Equal As Integers    ${response}[status]    200    msg=${path}
    RETURN    ${response}[body]

The requests a visitor's browser makes on
    [Documentation]    Every resource the page loaded (scripts, styles, fonts, images, fetches), after scrolling to the
    ...                end so lazy images load too.
    [Arguments]    ${path}
    New Context    viewport=${VIEWPORT}
    New Page    ${BASE_URL}${path}
    Wait For Load State    networkidle
    Evaluate JavaScript    ${None}    async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } }
    Wait For Load State    networkidle
    ${requests}=    Evaluate JavaScript    ${None}    () => [location.href, ...performance.getEntriesByType("resource").map((e) => e.name)]
    Close Context
    RETURN    ${requests}
