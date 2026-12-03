Feature: Anyone who gets in touch gets a binder in Enquiries
  A couple who get in touch get their own binder, filed in Enquiries, and only
  their names are needed. Their message goes in the binder as their enquiry, the
  first entry, and opens as the message they sent.

  Background:
    Given the studio book is empty

  Scenario: An enquiry needs only their names, and keeps their message as their enquiry
    When I add an enquiry with:
      | field         | value                        |
      | Their names   | Ada & Ben                    |
      | Came from     | Instagram                    |
      | Or roughly    | summer 2030                  |
      | Their message | About 40 guests, wildflowers |
    Then the page shows "Filed in Enquiries."
    And the couple is filed in "Enquiries"
    And the couple shows "summer 2030"
    And the couple shows "Instagram"
    And their binder holds an "Enquiry"
    And their binder holds a "About 40 guests, wildflowers"
    And the "Enquiries" folder on the Studio holds 1
    And the desk shows "Ada & Ben"

  Scenario: Their enquiry opens as the message they sent
    When I add an enquiry with:
      | field         | value                        |
      | Their names   | Ada & Ben                    |
      | Email         | ada@example.com              |
      | Their message | About 40 guests, wildflowers |
    And I open their enquiry
    Then the page shows "Ada & Ben · ada@example.com"
    And the page shows "About 40 guests, wildflowers"

  Scenario: An enquiry with no message has no entries yet
    Given an enquiry from "Ada & Ben"
    Then their binder has no entries

  Scenario: Asking about a date doesn't pencil it in
    Given an enquiry from "Ada & Ben" for "2030-06-15" at "Kew Gardens"
    Then the calendar doesn't show "Ada & Ben" on "2030-06-15"
    When I move the couple to "Prospect"
    Then the calendar shows "Ada & Ben" on "2030-06-15"

  Scenario: A venue typed once is offered next time, whatever its spacing or case
    Given an enquiry from "Ada & Ben" for "2030-06-15" at "Kew Gardens"
    Then a new enquiry offers "Kew Gardens" as a venue
    Given an enquiry from "Cy & Di" for "2030-07-20" at "kew  gardens"
    Then a new enquiry offers 1 venue
