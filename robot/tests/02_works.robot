*** Settings ***
Documentation       A work from start to end, the way Matej adds one ("photos first"): a new draft → photos →
...                 a name → Zverejniť → it is on /sk/portfolio → the photo order and the main photo ("Hlavná fotka")
...                 carry over to the public page → the list counts the photos → Archivovať hides it →
...                 "Zmazať natrvalo" removes it together with its photo files. Test photos are small generated
...                 images; everything is named "RF …" and removed even if a run is cut short.
Test Tags           admin    works
Resource            ../resources/works.resource
Suite Setup         Start Signed In With A Clean Slate
Suite Teardown      Run Keywords    Clean Up After The Tests    AND    Close Browser


*** Test Cases ***
A new work goes from photos to the public portfolio and back out
    Given I start a new work
    When I add the photos    1200×900 red    1200×900 green    1200×900 blue
    Then every photo was stored for the dev environment only
    And the first photo is marked "Hlavná fotka"
    When I name it    RF Stolík
    And I publish it
    Then the work is listed on /sk/portfolio
    And the public page of the work answers    200

    # photo order: one step back, then a chosen main photo — saved at once, shown on the site
    When I move the main photo one place back
    Then the order of the photos is    2    1    3
    When I make the last photo the main photo
    Then the order of the photos is    3    2    1
    And the public page shows the new main photo first

    Then the list of works shows "3 fotky" for the work

    When I open the work again and archive it
    Then the work is not listed on /sk/portfolio
    And the public page of the work answers    404

    When I delete it permanently
    Then the work is gone from the list
    And its photo files are gone

On a phone, the first photo offers "Pokračovať na názov ↓"
    [Documentation]    On touch screens the name field is not focused at once (the keyboard would push the photos
    ...                away); after the first photo a button takes Matej to the name instead.
    [Setup]    I Am Signed In In A Fresh Context    viewport=${{ {"width": 390, "height": 844} }}    hasTouch=${True}    isMobile=${True}
    Given I start a new work
    When I add the photos    900×1200 ochre
    Then I see the button "Pokračovať na názov ↓"
    When I click it
    Then the name field has the focus
    [Teardown]    Run Keywords    Clean Up After The Tests    AND    Close Context


*** Keywords ***
the first photo is marked "${label}"
    Get Text    ${PHOTO_ITEMS} >> nth=0 >> text=${label}    ==    ${label}
    ${urls}=    The photo URLs of the work
    Set Test Variable    @{ORIGINAL}    @{urls}

I move the main photo one place back
    I click "Posunúť dozadu" and wait for the save    ${PHOTO_ITEMS} >> nth=0 >> role=button[name="Posunúť dozadu"]

I make the last photo the main photo
    I click "Nastaviť ako hlavnú" and wait for the save    ${PHOTO_ITEMS} >> nth=2 >> role=button[name="Nastaviť ako hlavnú"]

the order of the photos is
    [Documentation]    Positions refer to the order right after the upload (1 = the first main photo).
    [Arguments]    @{positions}
    ${expected}=    Evaluate    [$ORIGINAL[int(p) - 1] for p in $positions]
    Wait Until Keyword Succeeds    10x    1s    The photo URLs are    ${expected}
    Get Text    ${PHOTO_ITEMS} >> nth=0 >> text=Hlavná fotka    ==    Hlavná fotka

The photo URLs are
    [Arguments]    ${expected}
    ${urls}=    The photo URLs of the work
    Lists Should Be Equal    ${urls}    ${expected}

the public page shows the new main photo first
    ${urls}=    The photo URLs of the work
    ${file}=    Evaluate    $urls[0].rsplit("/", 1)[1]
    ${page}=    Raw Request    GET    ${BASE_URL}/sk/portfolio/${WORK_ID}
    # the first photo on the detail page = the first <img> in a <figure data-photo> that is not the blurred
    # background copy (aria-hidden, a data: URI); next/image encodes the photo URL into its src
    ${first}=    Evaluate    re.search(r'<figure[^>]*data-photo[^>]*>.*?<img(?![^>]*aria-hidden)[^>]*src="([^"]+)"', $page["body"], re.S).group(1)    re
    Should Contain    ${first}    ${file}

the list of works shows "${count}" for the work
    I am on    /admin/diela
    ${row}=    Set Variable    css=a[href="/admin/diela/${WORK_ID}"]
    Get Text    ${row}    *=    ${WORK_NAME}
    Get Text    ${row}    *=    · ${count}

I open the work again and archive it
    I am on    /admin/diela/${WORK_ID}
    ${urls}=    The photo URLs of the work
    Set Test Variable    @{FILES}    @{urls}
    I click "Archivovať" and wait for the save
    Wait For Elements State    text=Archív — na webe sa neukazuje.    visible

I delete it permanently
    Handle Future Dialogs    action=accept
    ${deleted}=    Promise To    Wait For Response    matcher=(r) => r.url().endsWith("/api/admin/works/${WORK_ID}") && r.request().method() === "DELETE"
    Click    role=button[name="Zmazať natrvalo"]
    ${response}=    Wait For    ${deleted}
    Should Be Equal As Integers    ${response}[status]    200
    Wait For Condition    Url    ==    ${BASE_URL}/admin/diela

the work is gone from the list
    Wait Until React Has Hydrated
    Get Element Count    css=a[href="/admin/diela/${WORK_ID}"]    ==    0
    ${response}=    I ask the admin API for    /api/admin/works/${WORK_ID}
    Should Be Equal As Integers    ${response}[status]    404

its photo files are gone
    ${left}=    Which Photo Files Still Exist    @{FILES}
    Should Be Empty    ${left}    msg=Photo files left behind: ${left}

I see the button "${label}"
    Set Test Variable    ${BUTTON}    role=button[name="${label}"]
    Wait For Elements State    ${BUTTON}    visible

I click it
    Click    ${BUTTON}

the name field has the focus
    Wait For Elements State    role=textbox[name=/^Názov/]    focused
