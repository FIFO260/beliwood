*** Settings ***
Documentation       How a photo is put into a frame on the public site (lib/photoFrame.ts, phase 4b).
...
...                 The table is the specification: each row asks the site's real framing code (no copy of its
...                 rules) how a photo of that shape is shown in that place. "výrez" = cropped around the focal point,
...                 "celá fotka" = the whole photo on a blurred background. The frame is either the photo's own
...                 shape (timeline, card, gallery, a portrait first photo on the detail page; clamped to 3:5–16:9)
...                 or the place's fixed frame ("pevný": hero, Vybrané práce, a landscape detail photo).
...
...                 The last test does it end to end: moving the focal point in the admin moves the crop on the site.
Test Tags           framing
Resource            ../resources/works.resource
Library             ../libraries/framing.py
Test Template       The site frames the photo


*** Test Cases ***                                      PHOTO        PLACE            MODE (SET)    PHONE         DESKTOP       FRAME
A pen in Vybrané práce is shown whole                   600×1200     Vybrané práce    Auto          celá fotka    celá fotka    pevný
A pen in Vybrané práce can be cropped on purpose        600×1200     Vybrané práce    Výrez         výrez         výrez         pevný
A portrait photo in Vybrané práce is cropped            900×1200     Vybrané práce    Auto          výrez         výrez         pevný
A panorama in Vybrané práce is still cropped            1800×600     Vybrané práce    Auto          výrez         výrez         pevný
"Celá fotka" shows a square whole in a fixed frame      1000×1000    Vybrané práce    Celá fotka    celá fotka    celá fotka    pevný
The hero always crops, even a pen set to whole          600×1200     Hero             Celá fotka    výrez         výrez         pevný
A pen on the timeline gets the tallest frame            600×1200     Časová os        Auto          výrez         výrez         3:5
On the timeline even "Celá fotka" crops                 600×1200     Časová os        Celá fotka    výrez         výrez         3:5
A 3:4 photo on the timeline keeps its shape             900×1200     Časová os        Auto          výrez         výrez         3:4
A square card is square                                 1000×1000    Karta            Auto          výrez         výrez         1:1
A 4:3 card keeps its shape                              1200×900     Karta            Auto          výrez         výrez         4:3
A 16:9 photo in the gallery keeps its shape             1600×900     Galéria          Auto          výrez         výrez         16:9
A panorama in the gallery is clamped to 16:9            1800×600     Galéria          Auto          výrez         výrez         16:9
A pen as the first detail photo gets a portrait frame   600×1200     Detail           Auto          výrez         výrez         3:5
A 16:9 first detail photo fills the fixed frame         1600×900     Detail           Auto          výrez         výrez         pevný
A panorama on a phone detail is shown whole             1800×600     Detail           Auto          celá fotka    výrez         pevný

Moving the focal point in the admin moves the crop on the site
    [Tags]    admin    works
    [Template]    NONE
    [Setup]    Start Signed In With A Clean Slate
    Given a published work with one 16:9 photo
    And the public detail page crops it around    50%    50%
    When I move the focal point 10 steps right and 5 steps up
    Then the admin shows "Ohnisko 70 % zľava, 40 % zhora"
    And the public detail page crops it around    70%    40%
    [Teardown]    Run Keywords    Clean Up After The Tests    AND    Close Browser


*** Keywords ***
The site frames the photo
    [Arguments]    ${photo}    ${place}    ${fit}    ${phone}    ${desktop}    ${frame}
    ${got}=    How The Site Frames    ${photo}    ${place}    ${fit}
    Should Be Equal    ${got}[phone]    ${phone}    msg=phone
    Should Be Equal    ${got}[desktop]    ${desktop}    msg=desktop
    Should Be Equal    ${got}[frame]    ${frame}    msg=frame

a published work with one 16:9 photo
    I start a new work
    I add the photos    1600×900 blue
    I name it    RF Rámovanie
    I publish it

I move the focal point ${right} steps right and ${up} steps up
    # the focal point picker: arrow keys move it by 2 %; every key press is saved at once
    Focus    role=group[name="Ohnisko"]
    FOR    ${i}    IN RANGE    ${right}
        I press "ArrowRight" and wait for the save
    END
    FOR    ${i}    IN RANGE    ${up}
        I press "ArrowUp" and wait for the save
    END

I press "${key}" and wait for the save
    ${saved}=    Promise To    Wait For Response    matcher=(r) => r.url().includes("/api/admin/works/${WORK_ID}/photos/") && r.request().method() === "PATCH"
    Keyboard Key    press    ${key}
    ${response}=    Wait For    ${saved}
    Should Be Equal As Integers    ${response}[status]    200

the admin shows "${text}"
    Get Text    id=focal-value    ==    ${text}

the public detail page crops it around
    [Arguments]    ${x}    ${y}
    New Page    ${BASE_URL}/sk/portfolio/${WORK_ID}
    # the photo itself, not the blurred copy behind it (aria-hidden); desktop width: the first detail photo of a 16:9 work is the wide fixed frame, cropped (object-fit: cover)
    ${position}=    Get Style    css=figure[data-photo] img:not([aria-hidden]) >> nth=0    object-position
    Should Be Equal    ${position}    ${x} ${y}
    ${fit}=    Get Style    css=figure[data-photo] img:not([aria-hidden]) >> nth=0    object-fit
    Should Be Equal    ${fit}    cover
    Close Page
