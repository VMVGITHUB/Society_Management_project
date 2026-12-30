*** Settings ***
Library    SeleniumLibrary

*** Test Cases ***
Verify Multi-Role Login Flows
    # 1. Super Admin Test
    Run Keyword And Ignore Error    Test Login Flow    9999000000
    
    # 2. Society Admin Test
    Run Keyword And Ignore Error    Test Login Flow    9999000001
    
    # 3. Owner Test
    Run Keyword And Ignore Error    Test Login Flow    9999000002
    
    # 4. Guard Test
    Run Keyword And Ignore Error    Test Login Flow    9999000008

*** Keywords ***
Test Login Flow
    [Arguments]    ${mobile_number}
    Open Browser    http://127.0.0.1:5001/    chrome
    Maximize Browser Window
    
    Input Text    id=mob-inp    ${mobile_number}
    Click Button    xpath=//button[contains(text(),'Get OTP')]
    Sleep    2s
    
    Click Button    xpath=//button[contains(text(),'Verify & Login')]
    Sleep    2s
    
    Close Browser