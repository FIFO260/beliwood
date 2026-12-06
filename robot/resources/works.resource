*** Settings ***
Documentation       Keywords for the works editor ("photos first"): a new draft, generated test photos, the name,
...                 publishing — and reading the result back through the admin API and the public site.
Resource            common.resource
Library             ../libraries/images.py


*** Variables ***
${PHOTO_INPUT}      css=input[type=file][accept="image/*"] >> nth=0
# the saved photos (not the upload queue) in the "Fotky" section
${PHOTO_ITEMS}      css=section[aria-labelledby="photos-h"] ul.grid > li


*** Keywords ***
Start Signed In With A Clean Slate
    [Documentation]    Guards, a session, and nothing left from an earlier (interrupted) run.
    Start Signed In
    Clean Up After The Tests

I start a new work
    I am on    /admin/diela
    Click    role=button[name=/Nové dielo$/]
    Wait For Condition    Url    matches    /admin/diela/[0-9]+$
    Wait Until React Has Hydrated
    ${url}=    Get Url
    ${id}=    Evaluate    $url.rstrip("/").rsplit("/", 1)[1]
    Set Test Variable    ${WORK_ID}    ${id}
    Get Element States    text=Koncept — na webe sa ukáže až po „Zverejniť“.    contains    visible

I add the photos
    [Documentation]    Each argument is "WIDTH×HEIGHT colour"; waits until every photo has been processed.
    [Arguments]    @{photos}
    @{paths}=    Create List
    FOR    ${photo}    IN    @{photos}
        ${size}    ${colour}=    Split String    ${photo}
        ${width}    ${height}=    Split String    ${size}    ×
        ${path}=    A Test Photo    ${width}    ${height}    ${colour}
        Append To List    ${paths}    ${path}
    END
    ${before}=    The photos of the work
    ${expected}=    Evaluate    len($before) + len($paths)
    Upload File By Selector    ${PHOTO_INPUT}    @{paths}
    Wait For Elements State    text=${expected} / 20    visible    timeout=90s
    Wait Until Keyword Succeeds    20x    1s    The work has ${expected} photos

The work has ${count} photos
    ${photos}=    The photos of the work
    Length Should Be    ${photos}    ${count}

The photos of the work
    [Documentation]    The photos in their saved order (the first one is the main photo).
    ${response}=    I ask the admin API for    /api/admin/works/${WORK_ID}
    Should Be Equal As Integers    ${response}[status]    200
    RETURN    ${response}[body][work][photos]

The photo URLs of the work
    ${photos}=    The photos of the work
    ${urls}=    Evaluate    [p["url"] for p in $photos]
    RETURN    ${urls}

The photo URLs are
    [Arguments]    ${expected}
    ${urls}=    The photo URLs of the work
    Lists Should Be Equal    ${urls}    ${expected}

every photo was stored for the dev environment only
    [Documentation]    Local disk (/uploads/…, never leaves the machine) or the Blob store under dev/uploads/.
    ${urls}=    The photo URLs of the work
    FOR    ${url}    IN    @{urls}
        Should Match Regexp    ${url}    ^(/uploads/[\\w.-]+|https://[a-z0-9]+\\.public\\.blob\\.vercel-storage\\.com/dev/uploads/[\\w.-]+)$
        ...    msg=A photo was stored outside the dev environment: ${url}
    END

I name it
    [Arguments]    ${name}
    Fill Text    role=textbox[name=/^Názov/]    ${name}
    Set Test Variable    ${WORK_NAME}    ${name}

I publish it
    ${saved}=    Promise To    Wait For Response    matcher=(r) => r.url().includes("/api/admin/works/${WORK_ID}") && r.request().method() !== "GET"
    Click    role=button[name="Zverejniť"]
    ${response}=    Wait For    ${saved}
    Should Be Equal As Integers    ${response}[status]    200
    Wait For Elements State    text=Verejné — vidno na webe.    visible

I click "${button}" and wait for the save
    [Documentation]    The editor saves at once through the admin API; moving on before the answer would race it.
    [Arguments]    ${selector}=role=button[name="${button}"]
    ${saved}=    Promise To    Wait For Response    matcher=(r) => r.url().includes("/api/admin/works/${WORK_ID}") && r.request().method() !== "GET"
    Click    ${selector}
    ${response}=    Wait For    ${saved}
    Should Be True    ${response}[status] < 300    msg=${button}: ${response}[status]

A Run Name
    [Documentation]    "RF <what> <4 hex>" — the RF prefix is how cleanup recognises test works.
    [Arguments]    ${what}
    ${suffix}=    Evaluate    secrets.token_hex(2)    secrets
    RETURN    RF ${what} ${suffix}

the public page of the work answers
    [Arguments]    ${status}
    ${response}=    Raw Request    GET    ${BASE_URL}/sk/portfolio/${WORK_ID}
    Should Be Equal As Integers    ${response}[status]    ${status}

The work is listed on /sk/portfolio
    ${page}=    Raw Request    GET    ${BASE_URL}/sk/portfolio
    Should Contain    ${page}[body]    href="/sk/portfolio/${WORK_ID}"

The work is not listed on /sk/portfolio
    ${page}=    Raw Request    GET    ${BASE_URL}/sk/portfolio
    Should Not Contain    ${page}[body]    href="/sk/portfolio/${WORK_ID}"
