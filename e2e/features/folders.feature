Feature: Couples are filed in folders, and I move them myself
  The Studio is a filing cabinet with five plain folders: Enquiring, Prospect,
  Booked, Done and Lost. Each says how many couples it holds, what they are worth
  and what they have paid. Each couple is a binder, and I move it to whichever
  folder I like, in any order. Nothing moves by itself.

  Background:
    Given the studio book is empty

  Scenario: The Studio's folders say how many couples they hold
    Given a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    And an enquiry from "Cy & Di"
    Then the "Prospect" folder on the Studio holds 1
    And the "Enquiring" folder on the Studio holds 1
    And the "Booked" folder on the Studio holds 0

  Scenario: A couple is filed in the folder I chose
    Given a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    When I open the "Prospect" folder
    Then the folder holds "Ada & Ben"

  Scenario: I can move a couple to any folder, in any order
    Given a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    When I move the couple to "Done"
    Then the couple is filed in "Done"
    When I move the couple to "Enquiring"
    Then the couple is filed in "Enquiring"

  Scenario: A couple can be moved from an open folder
    Given a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    When I open the "Prospect" folder
    And I move "Ada & Ben" to "Booked"
    Then the page shows "Moved to Booked."
    And the "Booked" folder on the Studio holds 1
    And the couple is filed in "Booked"

  Scenario: A couple can be dragged onto another folder's tab
    Given a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    When I open the "Prospect" folder
    And I drag "Ada & Ben" onto the "Done" tab
    Then the couple is filed in "Done"

  Scenario: A couple who didn't go ahead goes in Lost, with a reason if I like
    Given a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    When I move the couple to Lost because "Over budget"
    Then the couple is filed in "Lost"
    And the couple shows "Over budget"
    And the "Lost" folder on the Studio holds 1
    And the calendar doesn't show "Ada & Ben" on "2030-06-15"
    When I move the couple to "Prospect"
    Then the couple is filed in "Prospect"

  Scenario: A couple I already have is filed straight into its folder
    When I add a couple I already have:
      | field        | value      |
      | Their names  | Cy & Di    |
      | Wedding date | 2030-07-20 |
      | File in      | Booked     |
    Then the couple is filed in "Booked"
    And the "Booked" folder on the Studio holds 1
