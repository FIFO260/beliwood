*** Settings ***
Documentation       Checks that only make sense on a production build (npm run test:robot:prod: next build →
...                 next start on :3100): the developer pages are gone, and a visitor's browser talks only to this
...                 site — no fonts, analytics, maps or CDNs from anyone else. Photos may come from the site's own
...                 Blob store (the host the photo URLs point to); nothing else counts as first-party.
Test Tags           prod
Resource            ../resources/public.resource
Suite Setup         Start The Public Suite
Suite Teardown      Close Browser


*** Test Cases ***
Developer pages do not exist in a production build
    [Template]    ${path} answers 404
    /dev/framing
    /api/dev/db-fingerprint
    /api/dev/delete-policy?url=x

A visitor's browser talks only to this site
    ${outside}=    Create Dictionary
    FOR    ${path}    IN    @{PAGES}
        ${requests}=    The requests a visitor's browser makes on    ${path}
        # a page without its scripts and styles would mean nothing was captured, not that all is fine
        Should Be True    len($requests) > 3    msg=${path}: only ${requests} captured
        ${foreign}=    Requests To Other Sites    ${requests}    ${BASE_URL}
        IF    ${foreign}    Set To Dictionary    ${outside}    ${path}=${foreign}
    END
    Should Be Empty    ${outside}    msg=Requests to other sites: ${outside}


*** Keywords ***
${path} answers 404
    ${response}=    Raw Request    GET    ${BASE_URL}${path}
    Should Be Equal As Integers    ${response}[status]    404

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
