*** Settings ***
Library    RequestsLibrary

*** Test Cases ***
Verify SocietyPro API Home Page
    Create Session    society_api    http://127.0.0.1:5001    verify=True
    ${response}=    GET On Session    society_api    /
    Should Be Equal As Integers    ${response.status_code}    200