*** Settings ***
Documentation       The public site in all four languages: every page loads in its language; nothing on it sells or
...                 offers anything (SPEC §14 — not even in the HTML a search engine reads); the author's name is not
...                 on the site until he agrees (AUTHOR_NAME_CONFIRMED in lib/author.ts); old addresses redirect
...                 permanently (308). Only reads — runs on next dev and on the production build.
Test Tags           public
Resource            ../resources/public.resource
Suite Setup         Start The Public Suite
Suite Teardown      Close Browser


*** Test Cases ***
Every page loads in its own language
    FOR    ${path}    IN    @{PAGES}
        ${html}=    The HTML of    ${path}
        ${lang}=    The language of    ${path}
        ${got}=    Html Lang Of    ${html}
        Should Be Equal    ${got}    ${lang}    msg=${path}: <html lang="${got}">
    END

A visitor sees a heading on the main pages in every language
    [Template]    The page ${path} shows a heading to a visitor
    /sk
    /en/portfolio
    /de/materialy
    /pl/o-mne

Nothing on the site sells or offers anything
    [Documentation]    Prices, košík, objednať, skladom, na mieru… in SK (lib/salesPhrases.ts) and EN/DE/PL. Only
    ...                the exact sentences of the privacy notice that say the site sells nothing are left out.
    ${found}=    Create Dictionary
    FOR    ${path}    IN    @{PAGES}
        ${html}=    The HTML of    ${path}
        ${lang}=    The language of    ${path}
        ${hits}=    Sales Words In    ${html}    ${lang}
        IF    ${hits}    Set To Dictionary    ${found}    ${path}=${hits}
    END
    Should Be Empty    ${found}    msg=Sales words found: ${found}

The author's name is not on the site until he agrees
    ${author}=    The Author Name Switch
    Skip If    ${author}[confirmed]    AUTHOR_NAME_CONFIRMED is true — the name may appear now.
    ${found}=    Create List
    FOR    ${path}    IN    @{PAGES}
        ${html}=    The HTML of    ${path}
        ${count}=    Evaluate    $html.lower().count($author["name"].lower())
        IF    ${count} > 0    Append To List    ${found}    ${path} (${count}×)
    END
    Should Be Empty    ${found}    msg=The author's name appears on: ${found}

Old addresses redirect permanently
    [Template]    ${old} redirects with 308 to ${new}
    /sk/portfolio/v10       /sk/portfolio/\\d+
    /sk/kolekcia            /sk/portfolio
    /de/products            /de/portfolio
    /pl/gdpr                /pl/ochrana-udajov


*** Keywords ***
The page ${path} shows a heading to a visitor
    New Context    viewport=${VIEWPORT}
    New Page    ${BASE_URL}${path}
    Wait For Elements State    css=h1 >> nth=0    visible
    [Teardown]    Close Context

${old} redirects with 308 to ${new}
    ${response}=    Raw Request    GET    ${BASE_URL}${old}
    Should Be Equal As Integers    ${response}[status]    308
    Should Match Regexp    ${response}[location]    ^(${BASE_URL})?${new}$
