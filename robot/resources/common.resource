*** Settings ***
Documentation       Shared setup for every suite: the safety guards, the browser, and signing in as the dedicated
...                 test account (RF_USER). Secrets come from .env.local and never reach the log: they are typed with
...                 Fill Secret, which reads the environment variable itself.
Library             Browser    timeout=30s    run_on_failure=Take Screenshot \ EMBED
Library             Collections
Library             String
Library             ../libraries/guards.py
Library             ../libraries/fixture.py
Library             ../libraries/api.py


*** Variables ***
${BASE_URL}         http://localhost:3000
# chromium (default), firefox or webkit — `--variable BROWSER:firefox` (npm run test:robot:firefox)
${BROWSER}          chromium
${HEADLESS}         ${True}
# A desktop window; the phone-only "Pokračovať na názov ↓" has its own context in 02_works.
&{VIEWPORT}         width=1280    height=800
# the session cookie of next dev (production uses __Host-bw_admin — lib/auth/session.ts)
${SESSION_COOKIE}   bw_admin
${FOREIGN_ORIGIN}   https://evil.example


*** Keywords ***
Start The Suite
    [Documentation]    Refuses an unsafe run before anything opens, then starts one browser for the suite.
    Check The Run Is Safe    ${BASE_URL}
    New Browser    ${BROWSER}    headless=${HEADLESS}
    Wait Until The Dev Server Has Settled

Wait Until The Dev Server Has Settled
    [Documentation]    Wait until the sign-in page stays put for 2 seconds (no new navigation) — otherwise clicks land
    ...                on a page that is about to go away. A stale Turbopack dev cache can make `next dev` answer every
    ...                page with "restart" and reload it forever; then this fails with the fix in the message.
    New Context    viewport=${VIEWPORT}
    New Page    ${BASE_URL}/admin/login
    Wait Until Keyword Succeeds    45x    1s    The page stays put for 2 seconds
    Close Context

The page stays put for 2 seconds
    ${before}=    Evaluate JavaScript    ${None}    () => performance.timeOrigin
    Sleep    2s
    ${after}=    Evaluate JavaScript    ${None}    () => performance.timeOrigin
    Should Be Equal    ${before}    ${after}
    ...    msg=The page keeps reloading. Stop npm run dev, delete .next/dev (Turbopack's dev cache) and start it again.

Start The Admin Suite
    [Documentation]    The guards, then a known state for the test account: its password is RF_PASSWORD again (a run
    ...                cut short in the forced-change test leaves a temporary one) and no sign-in limit is pending.
    Start The Suite
    Restore The Test Account Password
    Clear The Sign In Attempts

Start The Read-Only Suite
    [Documentation]    Public pages only (also the production build, where /api/dev/… is 404).
    Check The Read Only Run Is Safe    ${BASE_URL}
    New Browser    ${BROWSER}    headless=${HEADLESS}

Open A Fresh Session
    [Documentation]    A new context: no cookies, no session — like a first visit on a new device.
    [Arguments]    &{context}
    ${options}=    Create Dictionary    viewport=${VIEWPORT}
    Set To Dictionary    ${options}    &{context}
    New Context    &{options}    locale=sk-SK    timezoneId=Europe/Bratislava
    New Page    ${BASE_URL}/admin/login
    Wait Until React Has Hydrated

Wait Until React Has Hydrated
    [Documentation]    A click or typing before hydration is lost: wait until React owns every button and input.
    Wait For Function    () => { const all = [...document.querySelectorAll("button, input, textarea")]; return all.length > 0 && all.every((e) => Object.keys(e).some((k) => k.startsWith("__reactProps"))); }

I am on
    [Arguments]    ${path}
    Go To    ${BASE_URL}${path}
    Wait Until React Has Hydrated

I sign in with the test account's password
    # Fill Secret reads the environment variable itself: neither the name nor the password reaches the log.
    Fill Secret    css=form >> nth=0 >> input[name=username]    %RF_USER
    Fill Secret    css=form >> nth=0 >> input[name=password]    %RF_PASSWORD
    Click    css=form >> nth=0 >> role=button[name="Prihlásiť sa"]

Start Signed In
    [Documentation]    Suite setup for everything behind the sign-in: guards, browser, a session in a fresh context.
    Start The Admin Suite
    I Am Signed In In A Fresh Context

I Am Signed In In A Fresh Context
    [Arguments]    &{context}
    Open A Fresh Session    &{context}
    I sign in with the test account's password
    Wait For Condition    Url    matches    /admin/(diela|zmena-hesla)$
    # an earlier run cut short in the forced-change test (or admin:user --reset) leaves the flag on
    ${url}=    Get Url
    IF    $url.endswith("/zmena-hesla")    I Take The Forced Password Change Round Trip
    Wait For Condition    Url    ==    ${BASE_URL}/admin/diela
    Wait Until React Has Hydrated

I Take The Forced Password Change Round Trip
    [Documentation]    RF_PASSWORD → a generated temporary password → back, so .env.local stays valid.
    A Temporary Password
    I change the password from "RF_PASSWORD" to "RF_TEMP_PASSWORD"
    Wait For Condition    Url    ==    ${BASE_URL}/admin/diela
    I am on    /admin/ucet
    I change the password from "RF_TEMP_PASSWORD" to "RF_PASSWORD"
    Wait For Elements State    text=Heslo je zmenené. Ostatné zariadenia boli odhlásené.    visible

I change the password from "${current}" to "${next}"
    [Documentation]    Both are names of environment variables, never the passwords themselves.
    Wait Until React Has Hydrated
    Fill Secret    css=input[name=current]    %${current}
    Fill Secret    css=input[name=next]    %${next}
    Fill Secret    css=input[name=repeat]    %${next}
    ${saved}=    Promise To    Wait For Response    matcher=(r) => r.url().endsWith("/api/admin/account/password")
    Click    role=button[name="Uložiť heslo"]
    ${response}=    Wait For    ${saved}
    Should Be Equal As Integers    ${response}[status]    200

My Session Cookie
    [Documentation]    The session cookie as "name=value" for raw requests — fetched with logging off.
    ${previous}=    Set Log Level    NONE
    ${cookie}=    Get Cookie    ${SESSION_COOKIE}
    ${header}=    Set Variable    ${SESSION_COOKIE}=${cookie.value}
    Set Log Level    ${previous}
    RETURN    ${header}

I ask the admin API for
    [Documentation]    A request from the signed-in page itself (its cookie, its Origin) — returns {status, body}.
    [Arguments]    ${path}    ${method}=GET    ${body}=${None}
    IF    $body is None
        ${response}=    Http    ${path}    method=${method}
    ELSE
        # a JSON body gets Content-Type: application/json from the Http keyword itself
        ${json}=    Evaluate    json.dumps($body)    json
        ${response}=    Http    ${path}    method=${method}    body=${json}
    END
    RETURN    ${response}

Clean Up After The Tests
    [Documentation]    Works left by this or an earlier (interrupted) run: archived, then deleted through the admin
    ...                API, which also removes their photo files. Only "RF …" works and untitled drafts of RF_USER.
    ${works}=    Works Left By The Tests
    FOR    ${work}    IN    @{works}
        IF    "${work}[status]" != "archived"
            ${archived}=    I ask the admin API for    /api/admin/works/${work}[id]    PATCH    ${{ {"status": "archived"} }}
            Should Be Equal As Integers    ${archived}[status]    200
        END
        ${deleted}=    I ask the admin API for    /api/admin/works/${work}[id]    DELETE
        Should Be Equal As Integers    ${deleted}[status]    200
    END
    ${left}=    Works Left By The Tests
    Should Be Empty    ${left}    msg=Works the tests could not remove: ${left}
