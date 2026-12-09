*** Settings ***
Documentation       Visitor statistics (phase 5): only page-view COUNTS, no identifier of a person. The endpoint
...                 /api/track sets no cookie and answers 204 to everything (a bot, a foreign Origin, an unknown path,
...                 a draft work, broken JSON) without counting it; the page makes no request to anyone else; the
...                 "don't count this device" switch stops the beacon; the browser keeps nothing for statistics.
...                 The counting tests need the server to write: start it as `STATS_DEV=1 npm run dev` (they are
...                 SKIPPED, not failed, when it doesn't — the endpoint never writes on a plain `next dev`).
Test Tags           statistics
Resource            ../resources/public.resource
Suite Setup         Start The Statistics Suite
Suite Teardown      Close Browser


*** Variables ***
${BOT_UA}           Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)
${GOOD_PAGE}        {"path":"/o-mne","lang":"sk"}


*** Test Cases ***
The endpoint sets no cookie and answers 204 to everything
    [Documentation]    Always 204, whatever was sent — the answer tells a sender nothing — and never a Set-Cookie.
    [Template]    Track answers 204 without a cookie
    ${GOOD_PAGE}
    {"path":"/nikde","lang":"sk"}
    {"path":"/admin","lang":"sk"}
    {"path":"/portfolio/2147483000","lang":"sk"}
    {"path":"/o-mne","lang":"xx"}
    not json at all

A bot, a foreign site, an unknown path and a draft work are not counted
    Given the server counts visits
    When I send a visit    ${GOOD_PAGE}    user_agent=${BOT_UA}
    And I send a visit    ${GOOD_PAGE}    sec_fetch_site=cross-site
    And I send a visit    ${GOOD_PAGE}    origin=${FOREIGN_ORIGIN}    sec_fetch_site=${EMPTY}
    And I send a visit    {"path":"/nikde","lang":"sk"}
    And I send a visit    {"path":"/admin/diela","lang":"sk"}
    And I send a visit    a draft work
    Then the views of "/o-mne" did not change
    And the views of "/nikde" and "/admin/diela" are 0

A visitor's browser sends one count and keeps nothing for it
    [Documentation]    The beacon is one request to this site; no cookie, and no new localStorage or sessionStorage
    ...                key for statistics (only the theme/motion keys of the site itself may exist).
    New Context    viewport=${VIEWPORT}
    New Page    ${BASE_URL}/sk/o-mne
    Wait For Load State    networkidle
    ${beacons}=    The count requests of the page
    Should Be Equal As Integers    ${beacons}    1    msg=expected one request to /api/track, got ${beacons}
    ${cookies}=    Get Cookies
    Should Be Empty    ${cookies}    msg=the site set cookies for a visitor: ${cookies}
    ${keys}=    Evaluate JavaScript    ${None}    () => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]
    FOR    ${key}    IN    @{keys}
        Should Match Regexp    ${key}    ^bw-(theme|motion|fps-lite|intro)$    msg=unexpected browser storage key: ${key}
    END
    [Teardown]    Close Context

"Don't count this device" stops the beacon
    New Context    viewport=${VIEWPORT}
    New Page    ${BASE_URL}/sk
    Evaluate JavaScript    ${None}    () => localStorage.setItem("bw-no-stats", "1")
    Go To    ${BASE_URL}/sk/o-mne
    Wait For Load State    networkidle
    ${beacons}=    The count requests of the page
    Should Be Equal As Integers    ${beacons}    0    msg=the beacon was sent although this device is switched off
    [Teardown]    Close Context

The pages make no request to anyone else, including the count
    ${outside}=    Create Dictionary
    FOR    ${path}    IN    /sk    /en/portfolio    /de/materialy    /pl/ochrana-udajov
        ${requests}=    The requests a visitor's browser makes on    ${path}
        Should Be True    len($requests) > 3    msg=${path}: only ${requests} captured
        ${foreign}=    Requests To Other Sites    ${requests}    ${BASE_URL}
        IF    ${foreign}    Set To Dictionary    ${outside}    ${path}=${foreign}
    END
    Should Be Empty    ${outside}    msg=Requests to other sites: ${outside}


*** Keywords ***
Start The Statistics Suite
    Start The Public Suite
    # the guards of the fixture (dev branch, test account) also protect the count tests
    Check The Run Is Safe    ${BASE_URL}

Track answers 204 without a cookie
    [Arguments]    ${body}
    ${r}=    Track Request    ${BASE_URL}    ${body}
    Should Be Equal As Integers    ${r}[status]    204    msg=${body}
    Should Be Equal    ${r}[set_cookie]    ${None}    msg=${body}: the endpoint set a cookie

the server counts visits
    [Documentation]    A control: one good visit must raise the count. Otherwise the server isn't writing
    ...                (no STATS_DEV=1) and "not counted" would pass for the wrong reason → SKIP, not PASS.
    ${before}=    The Counted Views    /o-mne
    Track Request    ${BASE_URL}    ${GOOD_PAGE}
    ${after}=    The Counted Views    /o-mne
    Skip If    ${after} == ${before}    The server does not write statistics — start it as: STATS_DEV=1 npm run dev
    Set Test Variable    ${SEEN}    ${after}

I send a visit
    [Arguments]    ${body}    ${user_agent}=${NONE}    ${origin}=${NONE}    ${sec_fetch_site}=same-origin
    IF    $body == "a draft work"
        ${id}=    An Unpublished Work Id
        Skip If    $id is None    There is no unpublished work in the dev database to try.
        ${body}=    Set Variable    {"path":"/portfolio/${id}","lang":"sk"}
        Set Test Variable    ${DRAFT_PATH}    /portfolio/${id}
    END
    ${args}=    Create Dictionary    sec_fetch_site=${sec_fetch_site}
    IF    $user_agent is not None    Set To Dictionary    ${args}    user_agent=${user_agent}
    IF    $origin is not None    Set To Dictionary    ${args}    origin=${origin}
    ${r}=    Track Request    ${BASE_URL}    ${body}    &{args}
    Should Be Equal As Integers    ${r}[status]    204

the views of "${path}" did not change
    ${now}=    The Counted Views    ${path}
    Should Be Equal As Integers    ${now}    ${SEEN}    msg=a visit that should not count was counted (${SEEN} → ${now})

the views of "${one}" and "${two}" are 0
    ${a}=    The Counted Views    ${one}
    ${b}=    The Counted Views    ${two}
    Should Be Equal As Integers    ${a}    0
    Should Be Equal As Integers    ${b}    0
    ${draft}=    Get Variable Value    ${DRAFT_PATH}    ${EMPTY}
    IF    $draft != ""
        ${d}=    The Counted Views    ${draft}
        Should Be Equal As Integers    ${d}    0    msg=a draft work (${draft}) was counted
    END

The count requests of the page
    [Documentation]    How many requests to /api/track this page made (the browser lists a beacon as a resource).
    ${n}=    Evaluate JavaScript    ${None}
    ...    () => performance.getEntriesByType("resource").filter((e) => new URL(e.name).pathname === "/api/track").length
    RETURN    ${n}
