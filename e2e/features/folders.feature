Feature: Clients are filed in folders, and I move them between folders
  The Studio shows a folder for open enquiries and one for each stage. Opening a folder shows
  who is filed in it, and moving a client to another folder moves the wedding on, or converts
  an enquiry. Nothing moves by itself.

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

  Scenario: Moving an enquiry to Consultations converts it
    Given an enquiry from "Cy & Di"
    When I open the "Enquiries" folder
    And I move "Cy & Di" to "Consultations"
    Then the page shows "Converted to a wedding."
    And the "Consultations" folder on the Studio holds 1
    And the "Enquiries" folder on the Studio holds 0

  Scenario: A wedding's folder lists the documents in it
    Given a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    When I add a meeting:
      | field    | value                |
      | What for | Initial consultation |
      | Date     | 2030-01-10           |
    And I open the wedding
    Then its folder holds a "Meeting"
