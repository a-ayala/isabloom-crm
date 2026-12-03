Feature: Clients are filed in folders, and I move them between folders
  The Studio shows a folder for each stage, starting with Enquiries. Opening a folder shows
  who is filed in it, and moving a client to another folder moves their wedding to that
  stage. Nothing moves by itself.

  Background:
    Given the studio book is empty

  Scenario: A wedding is filed in the folder for its stage
    Given a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    When I open the "Consultations" folder
    Then the folder holds "Ada & Ben wedding"

  Scenario: Moving a wedding to another folder moves it to that stage
    Given a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    When I open the "Consultations" folder
    And I move "Ada & Ben wedding" to "Booked"
    Then the page shows "Moved to Booked."
    And the "Booked" folder on the Studio holds 1
    And the wedding is at the "Booked" stage

  Scenario: A wedding can be dragged onto another folder's tab
    Given a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    When I open the "Consultations" folder
    And I drag "Ada & Ben wedding" onto the "Proposals" tab
    Then the wedding is at the "Proposal" stage

  Scenario: An enquiry moves out of Enquiries like any other client
    Given an enquiry from "Cy & Di"
    When I open the "Enquiries" folder
    And I move "Cy & Di wedding" to "Consultations"
    Then the page shows "Moved to Consultations."
    And the "Consultations" folder on the Studio holds 1
    And the "Enquiries" folder on the Studio holds 0

  Scenario: A wedding's folder holds a paper for each meeting
    Given a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    When I add a meeting:
      | field    | value                |
      | What for | Initial consultation |
      | Date     | 2030-01-10           |
    Then its folder holds a "Meeting"
