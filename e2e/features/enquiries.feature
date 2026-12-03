Feature: Anyone who gets in touch gets a folder in Enquiries
  Anyone who asks about a wedding becomes a client with their own folder, filed in
  Enquiries, and only their names are needed. Their message goes in the folder as the
  first note. When I pursue an enquiry I move it on to Consultations, like any wedding;
  one I won't pursue is lost, with a reason if I like, and can be reopened.

  Background:
    Given the studio book is empty

  Scenario: An enquiry needs only their names, and keeps their message as a note
    When I add an enquiry with:
      | field         | value                        |
      | Their names   | Ada & Ben                    |
      | Came from     | Instagram                    |
      | Or roughly    | summer 2030                  |
      | Their message | About 40 guests, wildflowers |
    Then the page shows "Filed in Enquiries."
    And the wedding is at the "Enquiry" stage
    And the wedding shows "summer 2030"
    And the wedding shows "Came from instagram"
    And its folder holds a "Their enquiry"
    And its folder holds a "About 40 guests, wildflowers"
    And the clients list includes "Ada & Ben"
    And the "Enquiries" folder on the Studio holds 1
    And the desk shows "Ada & Ben wedding"

  Scenario: An enquiry worth pursuing moves on to Consultations
    Given an enquiry from "Ada & Ben" for "2030-06-15" at "Kew Gardens"
    When I move the wedding to "Consultation"
    Then the "Consultations" folder on the Studio holds 1
    And the "Enquiries" folder on the Studio holds 0

  Scenario: An enquiry I won't pursue is lost with its reason, and can be reopened
    Given an enquiry from "Ada & Ben"
    When I mark the wedding lost because "No reply"
    Then the wedding shows "Lost at Enquiry (no reply)"
    And the "Enquiries" folder on the Studio holds 0
    And the weddings filtered by "Lost" include "Ada & Ben"
    When I reopen the wedding
    Then the wedding is at the "Enquiry" stage

  Scenario: Asking about a date doesn't pencil it in
    Given an enquiry from "Ada & Ben" for "2030-06-15" at "Kew Gardens"
    Then the calendar doesn't show "Ada & Ben wedding" on "2030-06-15"
    When I move the wedding to "Consultation"
    Then the calendar shows "Ada & Ben wedding" on "2030-06-15"

  Scenario: A venue typed once is offered next time, whatever its spacing or case
    Given an enquiry from "Ada & Ben" for "2030-06-15" at "Kew Gardens"
    Then a new enquiry offers "Kew Gardens" as a venue
    Given an enquiry from "Cy & Di" for "2030-07-20" at "kew  gardens"
    Then a new enquiry offers 1 venue
