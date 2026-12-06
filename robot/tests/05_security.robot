*** Settings ***
Documentation       The protection around the admin, from the outside: without a session no page and no API opens;
...                 a write from a foreign site is refused even with a valid session (CSRF, a second lock next to the
...                 sameSite cookie); after 10 wrong sign-ins in 15 minutes the next one is refused with 429.
...                 The limit test uses a throwaway name ("rf-limit-…", no such account) and an address from the
...                 documentation range 203.0.113.x, so the test account and localhost are never locked.
Test Tags           admin    security
Resource            ../resources/common.resource
Suite Setup         Start The Admin Suite
Suite Teardown      Close Browser


*** Test Cases ***
Without a session, every admin page sends me to sign in
    [Template]    Opening ${path} without a session sends me to sign in
    /admin
    /admin/diela
    /admin/materialy
    /admin/domov
    /admin/ucet

Without a session, the admin API answers 401
    [Template]    ${method} ${path} without a session answers ${status}
    GET       /api/admin/works                   401
    POST      /api/admin/works                   401
    GET       /api/admin/account/sessions        401
    POST      /api/admin/auth/logout             401

A write from a foreign site is refused, even with a valid session
    Given I signed in in a fresh context
    When I create a work from "${FOREIGN_ORIGIN}" with my session
    Then it is refused with 403 "Požiadavka neprišla z tejto stránky."
    When I create a work without any Origin with my session
    Then it is refused with 403 "Požiadavka neprišla z tejto stránky."
    And no work was created
    [Teardown]    Close Context

A sign-in from a foreign site is refused
    When I sign in through the API from "${FOREIGN_ORIGIN}"
    Then it is refused with 403 "Požiadavka neprišla z tejto stránky."

After ten wrong sign-ins the next one is refused with 429
    Given a throwaway name and a test address
    When I try a wrong password 10 times
    Then every try was refused with 401 "Nesprávne meno alebo heslo."
    When I try once more
    Then it is refused with 429 "Príliš veľa pokusov. Skús to znova o 15 minút."
    And the test account can still sign in
    [Teardown]    Run Keywords    Clear The Sign In Attempts    ${THROWAWAY}    ${TEST_IP}    AND    Close Context    ALL


*** Keywords ***
Opening ${path} without a session sends me to sign in
    New Context    viewport=${VIEWPORT}
    New Page    ${BASE_URL}${path}
    Wait For Condition    Url    ==    ${BASE_URL}/admin/login
    [Teardown]    Close Context

${method} ${path} without a session answers ${status}
    ${response}=    Raw Request    ${method}    ${BASE_URL}${path}    origin=${BASE_URL}
    Should Be Equal As Integers    ${response}[status]    ${status}

I signed in in a fresh context
    I Am Signed In In A Fresh Context
    ${before}=    Works Left By The Tests
    Set Test Variable    ${BEFORE}    ${before}

I create a work from "${origin}" with my session
    ${cookie}=    My Session Cookie
    ${previous}=    Set Log Level    NONE
    ${response}=    Raw Request    POST    ${BASE_URL}/api/admin/works    origin=${origin}    cookie=${cookie}
    Set Log Level    ${previous}
    Set Test Variable    ${RESPONSE}    ${response}

I create a work without any Origin with my session
    ${cookie}=    My Session Cookie
    ${previous}=    Set Log Level    NONE
    ${response}=    Raw Request    POST    ${BASE_URL}/api/admin/works    cookie=${cookie}
    Set Log Level    ${previous}
    Set Test Variable    ${RESPONSE}    ${response}

it is refused with ${status} "${message}"
    Should Be Equal As Integers    ${RESPONSE}[status]    ${status}
    Should Be Equal    ${RESPONSE}[json][error]    ${message}

no work was created
    ${after}=    Works Left By The Tests
    Should Be Equal    ${after}    ${BEFORE}

I sign in through the API from "${origin}"
    ${body}=    Create Dictionary    username=rf-nobody    password=RF-wrong-password
    ${response}=    Raw Request    POST    ${BASE_URL}/api/admin/auth/login    ${body}    origin=${origin}
    Set Test Variable    ${RESPONSE}    ${response}

a throwaway name and a test address
    ${name}=    A Throwaway Username
    ${ip}=    Evaluate    f"203.0.113.{random.randint(1, 254)}"    random
    Set Test Variable    ${THROWAWAY}    ${name}
    Set Test Variable    ${TEST_IP}    ${ip}

I try a wrong password ${times} times
    @{statuses}=    Create List
    FOR    ${i}    IN RANGE    ${times}
        ${response}=    A wrong sign-in
        Append To List    ${statuses}    ${response}[status]
        Set Test Variable    ${RESPONSE}    ${response}
    END
    Set Test Variable    ${STATUSES}    ${statuses}

every try was refused with ${status} "${message}"
    FOR    ${got}    IN    @{STATUSES}
        Should Be Equal As Integers    ${got}    ${status}
    END
    Should Be Equal    ${RESPONSE}[json][error]    ${message}

I try once more
    ${response}=    A wrong sign-in
    Set Test Variable    ${RESPONSE}    ${response}

A wrong sign-in
    ${body}=    Create Dictionary    username=${THROWAWAY}    password=RF-wrong-password
    ${response}=    Raw Request    POST    ${BASE_URL}/api/admin/auth/login    ${body}
    ...    origin=${BASE_URL}    forwarded_for=${TEST_IP}
    RETURN    ${response}

the test account can still sign in
    I Am Signed In In A Fresh Context
