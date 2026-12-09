*** Settings ***
Documentation       Vertical rhythm on a phone (9 Dec 2026): at 390 px the home page had far too much empty space
...                 (96 px section spacing everywhere, a reserve after the last selected work, a contact section
...                 forced to the full screen height). Below 768 px the section spacing is one 60 px step, the contact
...                 section has its natural height, and each year of the timeline is shown once. Desktop is unchanged.
Test Tags           public    spacing
Resource            ../resources/public.resource
Suite Setup         Start The Public Suite
Suite Teardown      Close Browser


*** Test Cases ***
On a phone the gaps between home sections are tight
    New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    Sleep    2s
    ${g}=    Evaluate JavaScript    ${None}
    ...    () => { const top = (e) => e.getBoundingClientRect().top + scrollY; const bottom = (e) => e.getBoundingClientRect().bottom + scrollY; const lastWork = [...document.querySelectorAll(".works .work")].pop(); const cta = lastWork.querySelector(".work-cta") || lastWork; const timelineTitle = document.querySelector("#timeline-title"); const about = [...document.querySelectorAll("main section")].find((s) => s.querySelector('a[href$="/o-mne"]') && !s.id); const aboutLink = about.querySelector('a[href$="/o-mne"]'); const contactTitle = document.querySelector("#contact-title"); const contact = contactTitle.closest("section"); return { worksToTimeline: Math.round(top(timelineTitle) - bottom(cta)), aboutToContact: Math.round(top(contactTitle) - bottom(aboutLink)), contactH: Math.round(contact.getBoundingClientRect().height), contactMin: getComputedStyle(contact).minHeight, vh: innerHeight, section: getComputedStyle(document.documentElement).getPropertyValue("--section").trim() }; }
    Should Be True    ${g}[worksToTimeline] <= 110    msg=works → timeline: ${g}[worksToTimeline] px (was ~330)
    Should Be True    ${g}[aboutToContact] <= 110    msg=about → contact: ${g}[aboutToContact] px (was ~216)
    Should Be True    ${g}[contactH] < ${g}[vh]    msg=the contact section is still full screen (${g}[contactH] px)
    Should Be Equal    ${g}[contactMin]    0px    msg=the contact section has a min-height on a phone
    ${rings}=    Evaluate JavaScript    ${None}    () => Math.round(document.querySelector("[data-ring]").closest("section").getBoundingClientRect().height)
    Should Be True    ${rings} < ${g}[vh]    msg=the growth-rings scene is still a full screen on a phone (${rings} px)
    Should Be Equal    ${g}[section]    3.75rem    msg=the phone section spacing is not 60 px: ${g}
    [Teardown]    Close Context

On a desktop the section spacing is unchanged
    New Context    viewport=${{ {"width": 1440, "height": 900} }}
    New Page    ${BASE_URL}/sk
    Wait For Load State    networkidle
    ${r}=    Evaluate JavaScript    ${None}
    ...    () => { const c = document.querySelector("#contact-title").closest("section"); return { section: getComputedStyle(document.documentElement).getPropertyValue("--section").trim(), minH: getComputedStyle(c).minHeight, vh: innerHeight }; }
    Should Contain    ${r}[section]    clamp(6rem    msg=the desktop section spacing changed: ${r}[section]
    Should Be Equal    ${r}[minH]    ${r}[vh]px    msg=the desktop contact section is no longer full screen
    [Teardown]    Close Context

Each timeline year is shown once on a phone
    New Context    viewport=${{ {"width": 390, "height": 844} }}    isMobile=${True}    hasTouch=${True}
    New Page    ${BASE_URL}/sk/portfolio
    Wait For Load State    networkidle
    Sleep    2s
    ${y}=    Evaluate JavaScript    ${None}
    ...    () => { const pill = document.querySelector(".tl-dot-year"); const rows = [...document.querySelectorAll("[data-year-row] .tl-year")].filter((e) => /^[0-9]{4}$/.test(e.textContent.trim())); return { pillShown: !!pill && getComputedStyle(pill).display !== "none" && pill.textContent.trim() !== "", rows: rows.length, hiddenRows: rows.filter((e) => parseFloat(getComputedStyle(e).opacity) === 0).length }; }
    Should Not Be True    ${y}[pillShown]    msg=the small year label beside the marker shows on a phone (the year would appear twice)
    Should Be True    ${y}[rows] >= 1    msg=no year in the timeline rows
    Should Be Equal As Integers    ${y}[hiddenRows]    0    msg=a year row is hidden although no label replaces it
    [Teardown]    Close Context
