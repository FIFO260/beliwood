*** Settings ***
Documentation       The cut-out on the home page hero sits exactly on the photo. In the admin, Matej drags a
...                 transparent cut-out of the object over the photo; on the site it is drawn above the BELIWOOD
...                 letters (the "depth" effect). Position and size are % of the photo, so at x=50, y=50, scale=100 a
...                 cut-out as large as the photo must cover the drawn photo exactly, at any window width.
...
...                 Regression (6 Dec 2026, production): the intro animation scaled the cut-out <img> itself and then
...                 cleared its transform, removing the translate(-50%, -50%) that centres it, so it sat half its
...                 size to the right and down. Measured after the intro has played (a fresh visit each time).
...
...                 Uses an "RF" work with a generated photo and a generated transparent cut-out, made the hero for
...                 the duration of the test; the home page settings are put back afterwards.
Test Tags           admin    hero
Resource            ../resources/works.resource
Suite Setup         Start Signed In With A Clean Slate
Suite Teardown      Run Keywords    Put The Home Page Settings Back    AND    Clean Up After The Tests    AND    Close Browser


*** Variables ***
${PHOTO}            1200×900
${PHOTO_RATIO}      1200 / 900
# A cut-out's box may differ from the drawn photo by rounding only: 1 px, or — when next/image serves a small
# version whose height is rounded (1200×900 → 390×292, not 292.5) — that version's ratio error times the drawn
# width (≈ 2 px on a 390 px phone). The bug this guards against was hundreds of px.
${TOLERANCE}        1


*** Test Cases ***
The hero cut-out sits exactly on the photo at every width
    Given a published work whose cut-out covers the whole photo
    And it is the hero of the home page
    Then on a 1440 px window the cut-out covers the drawn photo exactly
    And on a 1920 px window the cut-out covers the drawn photo exactly
    And on a 390 px window the cut-out covers the drawn photo exactly

Svetlá with its own photo gets a light hero with dark text
    [Documentation]    Since 8 Dec 2026: in Svetlá, with a hero photo chosen for it in Domov, the hero is light: ink
    ...                text (#111111), light glass, the photo is not darkened and the header over it is ink too.
    ...                Pôvodná stays light-on-dark.
    Given the themes have their own hero photos
    When a new visitor opens the home page
    Then the hero text is light on a dark photo
    When the visitor picks Svetlá in the theme pill
    Then the hero text is ink on a light photo
    And the header over the hero is ink

Each theme shows its own hero photo and the choice survives a reload
    [Documentation]    Pôvodná (the default) shows the second photo; Tmavá and Svetlá share the first one with its
    ...                cut-out. Switching in the pill swaps the photo in place: no reload, the hero frame does not move.
    Given the themes have their own hero photos
    When a new visitor opens the home page
    Then the theme is Pôvodná and the hero shows photo 2
    When the visitor picks Tmavá in the theme pill
    Then the hero shows photo 1 without a reload or a shift
    And after a reload the theme is still Tmavá

A phone downloads the hero photo wide enough for the tall frame
    [Documentation]    The photo fills a full-screen frame (object-cover); in a tall phone frame it is drawn by height,
    ...                about 3× wider than the window. `sizes` must say so, or the phone gets a too small, blurry version
    ...                (before 7 Dec 2026: "100vw" → 640 px for a photo drawn ~1 125 px wide on a 390 px phone).
    ...                Since 9 Dec 2026 the request is capped at 680 css px in a tall frame (a phone never asks for a
    ...                3840 px file): "at least" means min(drawn width, 680 px, the original).
    [Template]    On a ${width} px window the hero downloads at least the drawn width
    390
    1440
    1920


*** Keywords ***
a published work whose cut-out covers the whole photo
    I start a new work
    # the next test case works with the same work
    Set Suite Variable    ${WORK_ID}    ${WORK_ID}
    I add the photos    ${PHOTO} grey    ${PHOTO} green
    ${width}    ${height}=    Split String    ${PHOTO}    ×
    ${cutout}=    A Test Cutout    ${width}    ${height}
    # the cut-out goes to the photo selected in the cut-out editor; the two photos upload in parallel, so
    # which one the editor shows first is read from the request: that one is "photo 1" (with the cut-out)
    ${uploaded}=    Promise To    Wait For Response
    ...    matcher=(r) => r.url().includes("/api/admin/works/${WORK_ID}/photos/") && r.url().endsWith("/cutout") && r.request().method() === "POST"
    Upload File By Selector    css=input[type=file][accept="image/png,image/webp"]    ${cutout}
    ${response}=    Wait For    ${uploaded}
    Should Be Equal As Integers    ${response}[status]    201
    ${with_cut}=    Evaluate    int($response["url"].split("/photos/")[1].split("/")[0])
    ${photos}=    The photos of the work
    ${other}=    Evaluate    [p["id"] for p in $photos if p["id"] != $with_cut][0]
    Set Suite Variable    ${PHOTO_1}    ${with_cut}
    Set Suite Variable    ${PHOTO_2}    ${other}
    # the position Matej would drag to: centred, as large as the photo (a cut-out on the photo's own canvas
    # is placed there already on upload — set it anyway, as the editor's "Uložiť polohu" would)
    ${placed}=    I ask the admin API for    /api/admin/works/${WORK_ID}/photos/${PHOTO_1}/cutout    PATCH    ${{ {"cutout": {"x": 50, "y": 50, "scale": 100}} }}
    Should Be Equal As Integers    ${placed}[status]    200
    I am on    /admin/diela/${WORK_ID}
    I name it    RF Hero
    I publish it

it is the hero of the home page
    ${settings}=    I ask the admin API for    /api/admin/settings
    Should Be Equal As Integers    ${settings}[status]    200
    Set Suite Variable    ${ORIGINAL_SETTINGS}    ${settings}[body][content]
    ${content}=    Copy Dictionary    ${settings}[body][content]    deepcopy=True
    # photo 1 (with the cut-out) in every theme → the hero has one variant
    Set To Dictionary    ${content}    heroWorkId=${{ int($WORK_ID) }}
    ...    heroPhotos=${{ {"original": int($PHOTO_1), "dark": int($PHOTO_1), "light": int($PHOTO_1)} }}
    ${saved}=    I ask the admin API for    /api/admin/settings    PUT    ${content}
    Should Be Equal As Integers    ${saved}[status]    200

the themes have their own hero photos
    ${settings}=    I ask the admin API for    /api/admin/settings
    ${content}=    Copy Dictionary    ${settings}[body][content]    deepcopy=True
    Set To Dictionary    ${content}
    ...    heroPhotos=${{ {"original": int($PHOTO_2), "dark": int($PHOTO_1), "light": int($PHOTO_1)} }}
    ${saved}=    I ask the admin API for    /api/admin/settings    PUT    ${content}
    Should Be Equal As Integers    ${saved}[status]    200
    # photo URLs now, while signed in — the visitor's context has no admin session
    ${photos}=    The photos of the work
    ${by_id}=    Evaluate    {p["id"]: p["url"] for p in $photos}
    ${urls}=    Evaluate    [$by_id[int($PHOTO_1)], $by_id[int($PHOTO_2)]]
    Set Test Variable    ${PHOTO_URLS}    ${urls}

a new visitor opens the home page
    # no stored theme (new context), motion off → nothing animates the hero
    New Context    viewport=${{ {"width": 1440, "height": 900} }}
    New Page    ${BASE_URL}/sk?motion=off
    Wait For Elements State    css=header nav > div > fieldset input[value="original"]    attached

The visible hero photo
    [Documentation]    URL of the hero photo the visitor sees (the hidden theme variants have display: none).
    ${src}=    Evaluate JavaScript    ${None}
    ...    () => [...document.querySelectorAll("[data-hero-for] [data-intro-clip] img:not([aria-hidden])")]
    ...      .find((i) => i.checkVisibility())?.getAttribute("src") ?? ""
    RETURN    ${src}

The URL of photo ${n}
    ${url}=    Evaluate    $PHOTO_URLS[int($n) - 1]
    RETURN    ${url}

the theme is Pôvodná and the hero shows photo ${n}
    ${theme}=    Evaluate JavaScript    ${None}    () => document.documentElement.getAttribute("data-theme")
    Should Be Equal    ${theme}    ${None}    msg=a new visitor gets no data-theme (= Pôvodná)
    Get Checkbox State    css=header nav > div > fieldset input[value="original"]    ==    checked
    The hero shows photo ${n}

The hero shows photo ${n}
    ${url}=    The URL of photo ${n}
    ${src}=    The visible hero photo
    Should Contain    ${src}    ${{ __import__("urllib.parse").parse.quote($url, safe="") }}

the hero text is ${kind} on a ${tone} photo
    # the theme change fades colours (transition-surface); wait until it has settled
    Sleep    0.8s
    ${m}=    Evaluate JavaScript    ${None}    () => {
    ...      const c = (e) => getComputedStyle(e).color;
    ...      const dim = getComputedStyle(document.querySelector("[data-hero-photo] > div[aria-hidden]")).backgroundColor;
    ...      return { h1: c(document.querySelector("[data-hero-photo] h1")), dim };
    ...    }
    IF    "${kind}" == "ink"
        Should Be Equal    ${m}[h1]    rgb(17, 17, 17)    msg=the hero title should be ink in Svetlá
        Should Contain Any    ${m}[dim]    rgba(0, 0, 0, 0)    transparent    msg=the light hero must not be darkened
    ELSE
        Should Not Be Equal    ${m}[h1]    rgb(17, 17, 17)    msg=the hero title should be light
        Should Not Contain    ${m}[dim]    rgba(0, 0, 0, 0)    msg=the dark hero is darkened
    END

the header over the hero is ink
    ${c}=    Evaluate JavaScript    ${None}    () => getComputedStyle(document.querySelector("header")).color
    Should Be Equal    ${c}    rgb(17, 17, 17)    msg=header over the light hero

the visitor picks ${name} in the theme pill
    # a marker on window survives only if the page is NOT reloaded
    Evaluate JavaScript    ${None}    () => { window.__rfNoReload = true; }
    ${box}=    Get BoundingBox    css=[data-hero-photo]
    Set Test Variable    ${HERO_BOX}    ${box}
    Click    css=header nav > div > fieldset label >> text=${name}

the hero shows photo ${n} without a reload or a shift
    ${theme}=    Evaluate JavaScript    ${None}    () => document.documentElement.getAttribute("data-theme")
    Should Be Equal    ${theme}    dark
    The hero shows photo ${n}
    ${same}=    Evaluate JavaScript    ${None}    () => window.__rfNoReload === true
    Should Be True    ${same}    msg=the page was reloaded
    ${box}=    Get BoundingBox    css=[data-hero-photo]
    Should Be Equal    ${box}    ${HERO_BOX}    msg=the hero frame moved

after a reload the theme is still ${name}
    Reload
    ${theme}=    Evaluate JavaScript    ${None}    () => document.documentElement.getAttribute("data-theme")
    Should Be Equal    ${theme}    dark
    Get Checkbox State    css=header nav > div > fieldset input[value="dark"]    ==    checked
    [Teardown]    Close Context

on a ${width} px window the cut-out covers the drawn photo exactly
    New Context    viewport=${{ {"width": int($width), "height": 900} }}
    New Page    ${BASE_URL}/sk
    # the cut-out placed from the admin (not the full-size dev sample, which is object-cover)
    Wait For Elements State    css=[data-hero-for] [data-intro-clip] img[aria-hidden]:not(.object-cover) >> nth=0    attached
    # the intro (first visit in a session) ends within ~3 s; the page forces the final state at 4.5 s
    Sleep    5s
    ${m}=    Evaluate JavaScript    ${None}
    ...    () => {
    ...      const cut = [...document.querySelectorAll("[data-intro-clip] img[aria-hidden]:not(.object-cover)")].find((i) => i.checkVisibility());
    ...      const frame = cut.closest("[data-hero-photo]");
    ...      const photo = [...frame.querySelectorAll("[data-intro-clip] img:not([aria-hidden])")].find((i) => i.checkVisibility() && i.naturalWidth);
    ...      const f = frame.getBoundingClientRect(), c = cut.getBoundingClientRect();
    ...      const ar = photo.naturalWidth / photo.naturalHeight;
    ...      const dw = Math.max(f.width, f.height * ar), dh = dw / ar;
    ...      const [px, py] = getComputedStyle(photo).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
    ...      const pr = photo.getBoundingClientRect();
    ...      return { dx: c.left - (f.left + (f.width - dw) * px), dy: c.top - (f.top + (f.height - dh) * py), dw: c.width - dw, dh: c.height - dh,
    ...        frame: [f.width, f.height], photoBox: [pr.width, pr.height], natural: [photo.naturalWidth, photo.naturalHeight], cut: [c.width, c.height] };
    ...    }
    Log    ${width} px: ${m}
    ${allowed}=    Evaluate    max(${TOLERANCE}, $m["cut"][0] * abs($m["natural"][0] / $m["natural"][1] / (${PHOTO_RATIO}) - 1) + 0.5)
    FOR    ${key}    IN    dx    dy    dw    dh
        Should Be True    abs(${m}[${key}]) <= ${allowed}    msg=${width} px: the cut-out is off by ${m}[${key}] px (${key}; allowed ${allowed})
    END
    [Teardown]    Close Context

On a ${width} px window the hero downloads at least the drawn width
    New Context    viewport=${{ {"width": int($width), "height": 844} }}
    New Page    ${BASE_URL}/sk
    ${m}=    Evaluate JavaScript    ${None}
    ...    async () => {
    ...      const img = [...document.querySelectorAll("[data-hero-photo] [data-intro-clip] img:not([aria-hidden])")].find((i) => i.checkVisibility());
    ...      await img.decode().catch(() => {});
    ...      const f = img.closest("[data-hero-photo]").getBoundingClientRect();
    ...      return { downloaded: +new URL(img.currentSrc, location.href).searchParams.get("w"), frame: [f.width, f.height], sizes: img.sizes };
    ...    }
    ${width_px}    ${height_px}=    Split String    ${PHOTO}    ×
    # drawn width (object-cover) in device pixels; nobody needs more than the original photo
    ${drawn}=    Evaluate    max($m["frame"][0], $m["frame"][1] * (${PHOTO_RATIO}))
    # in a TALL frame (drawn by height) `sizes` caps the request at 680 css px (HomeHero PHONE_MAX_PX, 9 Dec 2026:
    # a phone used to ask for a 3840 px file, 220 KiB); a window as wide as the photo has no cap
    ${tall}=    Evaluate    $m["frame"][0] < $m["frame"][1] * (${PHOTO_RATIO})
    ${cap}=    Set Variable If    ${tall}    ${680}    ${100000}
    ${needed}=    Evaluate    min(${drawn}, ${width_px}, ${cap})
    Log    ${width} px: downloaded ${m}[downloaded] px, drawn ${drawn} px (sizes: ${m}[sizes])
    Should Be True    ${m}[downloaded] >= ${needed}    msg=${width} px: downloaded ${m}[downloaded] px, but the photo is drawn ${drawn} px wide
    [Teardown]    Close Context

Put The Home Page Settings Back
    [Documentation]    The settings as they were. If the old hero is no longer a published work (an earlier run was
    ...                cut short), the hero goes back to "automatic" instead.
    ${has}=    Run Keyword And Return Status    Variable Should Exist    ${ORIGINAL_SETTINGS}
    IF    not ${has}    RETURN
    ${back}=    I ask the admin API for    /api/admin/settings    PUT    ${ORIGINAL_SETTINGS}
    IF    ${back}[status] != 200
        Set To Dictionary    ${ORIGINAL_SETTINGS}    heroWorkId=${None}
        ${back}=    I ask the admin API for    /api/admin/settings    PUT    ${ORIGINAL_SETTINGS}
    END
    Should Be Equal As Integers    ${back}[status]    200
