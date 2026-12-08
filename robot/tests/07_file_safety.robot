*** Settings ***
Documentation       Photo files are only ever deleted when nothing needs them any more, and only in their own
...                 environment. The dev database is a copy of production, so dev rows point at production files —
...                 deleting a dev work must never delete those (on 7 Dec 2026 a production photo of work #1 was
...                 found deleted). Two locks, both checked here against the running server:
...                 1) a Blob file belongs to one environment only (dev/uploads/, preview/uploads/, production root),
...                 2) a file that another row still uses (another work, an old table) is kept.
Test Tags           admin    security    files
Resource            ../resources/works.resource
Suite Setup         Start Signed In With A Clean Slate
Suite Teardown      Run Keywords    Clean Up After The Tests    AND    Close Browser


*** Variables ***
${STORE}            https://abc123.public.blob.vercel-storage.com


*** Test Cases ***
The dev server would delete only its own files
    [Template]    The running server treats ${url} as its own: ${expected}
    ${STORE}/uploads/1795862626632-c18vnizdyll.jpg              ${False}
    ${STORE}/preview/uploads/1796591391377-7s3ekx69.jpg         ${False}
    ${STORE}/dev/uploads/1796551712358-irmjb3ti.jpg             ${True}
    ${STORE}/dev/uploads/../uploads/1795862626632-x.jpg         ${False}
    https://evil.example/dev/uploads/x.jpg                      ${False}

A production file that a dev row points to is never deleted from dev
    [Documentation]    Dev work #1 points at the production file that was lost; the dev server must refuse it both
    ...                because it is not in dev/ and because a row still uses it.
    ${policy}=    The running server's decision on    ${STORE}/uploads/1795862626632-c18vnizdyll.jpg
    Should Be Equal    ${policy}[belongsHere]    ${False}

A photo file used by two works survives deleting one of them
    Given two works that share one photo file
    When I permanently delete the first work
    Then the shared photo file still exists
    And the running server says it is still in use
    When I permanently delete the second work
    Then the shared photo file is gone

The old main photo survives a new main photo and a removed cut-out
    [Documentation]    The exact sequence on production work #1 before its first photo file was found deleted
    ...                (7 Dec 2026): upload a new photo → "Nastaviť ako hlavnú" on it → upload a cut-out →
    ...                "Odstrániť výrez". Every photo file must still exist afterwards.
    Given a work with one photo
    When I upload a second photo and make it the main photo
    And I upload a cut-out and remove it again
    Then both photo files still exist
    And the work still has both photos


*** Keywords ***
The running server's decision on
    [Arguments]    ${url}
    ${query}=    Evaluate    urllib.parse.quote($url, safe="")    modules=urllib.parse
    ${response}=    I ask the admin API for    /api/dev/delete-policy?url=${query}
    Should Be Equal As Integers    ${response}[status]    200
    RETURN    ${response}[body]

The running server treats ${url} as its own: ${expected}
    ${policy}=    The running server's decision on    ${url}
    Should Be Equal    ${policy}[belongsHere]    ${expected}    msg=${url} (server folder ${policy}[blobDir])

two works that share one photo file
    I start a new work
    I add the photos    900×600 green
    I name it    RF Zdieľaná A
    I click "Uložiť" and wait for the save
    Set Test Variable    ${FIRST}    ${WORK_ID}
    ${created}=    I ask the admin API for    /api/admin/works    POST
    Should Be Equal As Integers    ${created}[status]    201
    ${second}=    Set Variable    ${created}[body][id]
    ${named}=    I ask the admin API for    /api/admin/works/${second}    PATCH    ${{ {"name": {"sk": "RF Zdieľaná B"}} }}
    Should Be Equal As Integers    ${named}[status]    200
    Set Test Variable    ${SECOND}    ${second}
    ${url}=    Share The Photo    ${FIRST}    ${SECOND}
    Set Test Variable    ${SHARED}    ${url}

I permanently delete the ${which} work
    ${id}=    Set Variable If    "${which}" == "first"    ${FIRST}    ${SECOND}
    ${archived}=    I ask the admin API for    /api/admin/works/${id}    PATCH    ${{ {"status": "archived"} }}
    Should Be Equal As Integers    ${archived}[status]    200
    ${deleted}=    I ask the admin API for    /api/admin/works/${id}    DELETE
    Should Be Equal As Integers    ${deleted}[status]    200

the shared photo file still exists
    ${left}=    Which Photo Files Still Exist    ${SHARED}
    Should Not Be Empty    ${left}    msg=${SHARED} was deleted although another work still uses it

the running server says it is still in use
    ${policy}=    The running server's decision on    ${SHARED}
    Should Be True    ${policy}[stillReferenced]

the shared photo file is gone
    ${left}=    Which Photo Files Still Exist    ${SHARED}
    Should Be Empty    ${left}    msg=${SHARED} is still there after the last work using it was deleted

a work with one photo
    I start a new work
    I add the photos    1200×900 red
    I name it    RF Hlavná fotka
    I click "Uložiť" and wait for the save
    ${urls}=    The photo URLs of the work
    Set Test Variable    ${OLD_COVER}    ${urls}[0]

I upload a second photo and make it the main photo
    I add the photos    1200×900 blue
    ${urls}=    The photo URLs of the work
    Set Test Variable    ${NEW_PHOTO}    ${urls}[1]
    I click "Nastaviť ako hlavnú" and wait for the save    ${PHOTO_ITEMS} >> nth=1 >> role=button[name="Nastaviť ako hlavnú"]
    Wait Until Keyword Succeeds    10x    1s    The photo URLs are    ${{ [$NEW_PHOTO, $OLD_COVER] }}

I upload a cut-out and remove it again
    ${cutout}=    A Test Cutout    1200    900
    ${uploaded}=    Promise To    Wait For Response
    ...    matcher=(r) => r.url().includes("/api/admin/works/${WORK_ID}/photos/") && r.url().endsWith("/cutout") && r.request().method() === "POST"
    Upload File By Selector    css=input[type=file][accept="image/png,image/webp"]    ${cutout}
    ${response}=    Wait For    ${uploaded}
    Should Be Equal As Integers    ${response}[status]    201
    Handle Future Dialogs    action=accept
    I click "Odstrániť výrez" and wait for the save

both photo files still exist
    ${left}=    Which Photo Files Still Exist    ${OLD_COVER}    ${NEW_PHOTO}
    Lists Should Be Equal    ${left}    ${{ [$OLD_COVER, $NEW_PHOTO] }}    msg=photo files deleted: ${{ [u for u in [$OLD_COVER, $NEW_PHOTO] if u not in $left] }}

the work still has both photos
    The photo URLs are    ${{ [$NEW_PHOTO, $OLD_COVER] }}
