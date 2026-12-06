*** Settings ***
Documentation       Signing in to the admin with a name and a password. A wrong password gets a message that gives
...                 nothing away (the same as for a name that doesn't exist); an account made by the script must
...                 change its password first; signing out ends the session for real (the old cookie is worthless);
...                 "Odhlásiť všade" signs out every other device, not this one.
Test Tags           admin    auth    security
Resource            ../resources/common.resource
Suite Setup         Start The Admin Suite
Suite Teardown      Run Keywords    Clear The Sign In Attempts    AND    Close Browser
Test Setup          Open A Fresh Session
Test Teardown       Close Context    ALL


*** Test Cases ***
A wrong password is refused with a message that gives nothing away
    Given I am on the sign-in page
    When I sign in as the test account with the password "RF-wrong-password"
    Then I see the message "Nesprávne meno alebo heslo."
    And I am still on the sign-in page
    When I sign in as "rf-nobody" with the password "RF-wrong-password"
    Then I see the message "Nesprávne meno alebo heslo."

An account from the script must change its password first
    Given the test account must change its password
    When I sign in with the test account's password
    Then I am asked to set my own password
    And the admin sends me back to the password change
    And the admin API refuses me with "Najprv si zmeň heslo."
    When I set a temporary password
    Then I see the works
    And I can put my own password back on the account page

Signing out ends the session
    Given I signed in
    And I remember my session cookie
    When I sign out
    Then I am back on the sign-in page
    And the works send me back to sign in
    And the remembered cookie no longer opens the admin API

"Odhlásiť všade" signs out every other device
    Given I signed in on the first device
    And I signed in on the second device
    When on the second device I sign out everywhere else
    Then the first device is sent back to sign in
    And the second device still sees the works


*** Keywords ***
I am on the sign-in page
    Get Url    ==    ${BASE_URL}/admin/login
    Get Element States    css=form >> nth=0 >> role=button[name="Prihlásiť sa"]    contains    visible

I am still on the sign-in page
    I am on the sign-in page

I sign in as the test account with the password "${password}"
    Fill Secret    css=form >> nth=0 >> input[name=username]    %RF_USER
    Fill Text    css=form >> nth=0 >> input[name=password]    ${password}
    Click    css=form >> nth=0 >> role=button[name="Prihlásiť sa"]

I sign in as "${name}" with the password "${password}"
    Fill Text    css=form >> nth=0 >> input[name=username]    ${name}
    Fill Text    css=form >> nth=0 >> input[name=password]    ${password}
    Click    css=form >> nth=0 >> role=button[name="Prihlásiť sa"]

I see the message "${message}"
    Get Text    css=form >> nth=0 >> role=alert    ==    ${message}

I am asked to set my own password
    Wait For Condition    Url    ==    ${BASE_URL}/admin/zmena-hesla
    Get Element States    text=Pred prvým použitím si nastav vlastné heslo.    contains    visible

the admin sends me back to the password change
    Go To    ${BASE_URL}/admin/diela
    Wait For Condition    Url    ==    ${BASE_URL}/admin/zmena-hesla
    Wait Until React Has Hydrated

the admin API refuses me with "${message}"
    ${response}=    I ask the admin API for    /api/admin/works
    Should Be Equal As Integers    ${response}[status]    403
    Should Be Equal    ${response}[body][error]    ${message}

I set a temporary password
    A Temporary Password
    I change the password from "RF_PASSWORD" to "RF_TEMP_PASSWORD"

I see the works
    Wait For Condition    Url    ==    ${BASE_URL}/admin/diela
    Get Element States    role=heading[name="Diela"]    contains    visible

I can put my own password back on the account page
    I am on    /admin/ucet
    I change the password from "RF_TEMP_PASSWORD" to "RF_PASSWORD"
    Wait For Elements State    text=Heslo je zmenené. Ostatné zariadenia boli odhlásené.    visible

I signed in
    I sign in with the test account's password
    I see the works

I remember my session cookie
    ${cookie}=    My Session Cookie
    Set Test Variable    ${OLD_COOKIE}    ${cookie}

I sign out
    I am on    /admin/ucet
    Click    role=button[name="Odhlásiť sa"]

I am back on the sign-in page
    Wait For Condition    Url    ==    ${BASE_URL}/admin/login

the works send me back to sign in
    Go To    ${BASE_URL}/admin/diela
    Wait For Condition    Url    ==    ${BASE_URL}/admin/login

the remembered cookie no longer opens the admin API
    ${previous}=    Set Log Level    NONE
    ${response}=    Raw Request    GET    ${BASE_URL}/api/admin/works    cookie=${OLD_COOKIE}
    Set Log Level    ${previous}
    Should Be Equal As Integers    ${response}[status]    401

I signed in on the first device
    I signed in
    ${first}=    Get Context Ids    ACTIVE    ACTIVE
    Set Test Variable    ${FIRST}    ${first}[0]

I signed in on the second device
    I Am Signed In In A Fresh Context
    ${second}=    Get Context Ids    ACTIVE    ACTIVE
    Set Test Variable    ${SECOND}    ${second}[0]

on the second device I sign out everywhere else
    Switch Context    ${SECOND}
    I am on    /admin/ucet
    ${done}=    Promise To    Wait For Response    matcher=(r) => r.url().endsWith("/api/admin/account/sessions") && r.request().method() === "DELETE"
    Click    role=button[name="Odhlásiť všade okrem tohto"]
    Wait For    ${done}

the first device is sent back to sign in
    Switch Context    ${FIRST}
    Go To    ${BASE_URL}/admin/diela
    Wait For Condition    Url    ==    ${BASE_URL}/admin/login

the second device still sees the works
    Switch Context    ${SECOND}
    Go To    ${BASE_URL}/admin/diela
    I see the works
