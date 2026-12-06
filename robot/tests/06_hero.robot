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

A phone downloads the hero photo wide enough for the tall frame
    [Documentation]    The photo fills a full-screen frame (object-cover); in a tall phone frame it is drawn by height,
    ...                about 3× wider than the window. `sizes` must say so, or the phone gets a too small, blurry version
    ...                (before 7 Dec 2026: "100vw" → 640 px for a photo drawn ~1 125 px wide on a 390 px phone).
    [Template]    On a ${width} px window the hero downloads at least the drawn width
    390
    1440
    1920


*** Keywords ***
a published work whose cut-out covers the whole photo
    I start a new work
    I add the photos    ${PHOTO} grey
    ${width}    ${height}=    Split String    ${PHOTO}    ×
    ${cutout}=    A Test Cutout    ${width}    ${height}
    ${uploaded}=    Promise To    Wait For Response
    ...    matcher=(r) => r.url().endsWith("/api/admin/works/${WORK_ID}/cutout") && r.request().method() === "POST"
    Upload File By Selector    css=input[type=file][accept="image/png,image/webp"]    ${cutout}
    ${response}=    Wait For    ${uploaded}
    Should Be Equal As Integers    ${response}[status]    201
    # the position Matej would drag to: centred, as large as the photo
    ${placed}=    I ask the admin API for    /api/admin/works/${WORK_ID}    PATCH    ${{ {"cutout": {"x": 50, "y": 50, "scale": 100}} }}
    Should Be Equal As Integers    ${placed}[status]    200
    I am on    /admin/diela/${WORK_ID}
    I name it    RF Hero
    I publish it

it is the hero of the home page
    ${settings}=    I ask the admin API for    /api/admin/settings
    Should Be Equal As Integers    ${settings}[status]    200
    Set Suite Variable    ${ORIGINAL_SETTINGS}    ${settings}[body][content]
    ${content}=    Copy Dictionary    ${settings}[body][content]    deepcopy=True
    Set To Dictionary    ${content}    heroWorkId=${{ int($WORK_ID) }}
    ${saved}=    I ask the admin API for    /api/admin/settings    PUT    ${content}
    Should Be Equal As Integers    ${saved}[status]    200

on a ${width} px window the cut-out covers the drawn photo exactly
    New Context    viewport=${{ {"width": int($width), "height": 900} }}
    New Page    ${BASE_URL}/sk
    # the cut-out placed from the admin (not the full-size dev sample, which is object-cover)
    Wait For Elements State    css=[data-intro-clip] img[aria-hidden]:not(.object-cover)    attached
    # the intro (first visit in a session) ends within ~3 s; the page forces the final state at 4.5 s
    Sleep    5s
    ${m}=    Evaluate JavaScript    ${None}
    ...    () => {
    ...      const cut = document.querySelector("[data-intro-clip] img[aria-hidden]:not(.object-cover)");
    ...      const frame = cut.closest("[data-intro-clip]").parentElement;
    ...      const photo = [...frame.querySelectorAll("img")].find((i) => i.closest("[data-intro-clip]") !== cut.closest("[data-intro-clip]") && !i.getAttribute("aria-hidden") && i.naturalWidth);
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
    ...      const img = document.querySelector("[data-hero-photo] [data-intro-clip] img:not([aria-hidden])");
    ...      await img.decode().catch(() => {});
    ...      const f = img.closest("[data-hero-photo]").getBoundingClientRect();
    ...      return { downloaded: +new URL(img.currentSrc, location.href).searchParams.get("w"), frame: [f.width, f.height], sizes: img.sizes };
    ...    }
    ${width_px}    ${height_px}=    Split String    ${PHOTO}    ×
    # drawn width (object-cover) in device pixels; nobody needs more than the original photo
    ${drawn}=    Evaluate    max($m["frame"][0], $m["frame"][1] * (${PHOTO_RATIO}))
    ${needed}=    Evaluate    min(${drawn}, ${width_px})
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
