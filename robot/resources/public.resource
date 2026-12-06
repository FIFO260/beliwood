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
