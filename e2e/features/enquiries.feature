Feature: Enquiries are kept apart until I convert them
  Anyone who asks about a wedding can be noted as an enquiry, with only a name.
  An enquiry has no client. When I choose to pursue it, I convert it into a
  client and a wedding. One I won't pursue is closed, with a reason if I like.

  Background:
    Given the studio book is empty

  Scenario: An enquiry needs only a name
    When I add an enquiry with:
      | field      | value       |
      | Name       | Ada & Ben   |
      | Came from  | Instagram   |
      | Or roughly | summer 2030 |
    Then the enquiry says "Open"
    And the "Open" enquiries include "Ada & Ben"
    And the "Open" enquiries include "summer 2030 · Instagram"
    And the clients list doesn't include "Ada & Ben"

  Scenario: Converting an enquiry makes a client and a wedding at Consultation
    Given an enquiry from "Ada & Ben" for "2030-06-15" at "Kew Gardens"
    When I convert the enquiry to a wedding
    Then the wedding is at the "Consultation" stage
    And the wedding shows "Ada & Ben wedding"
    And the wedding shows "Kew Gardens"
    And the wedding shows "From the enquiry"
    And the clients list includes "Ada & Ben"
    And the enquiry says "Converted to a wedding"
    And the enquiry can't be converted
    And the "Converted" enquiries include "Ada & Ben"
    And the "Open" enquiries don't include "Ada & Ben"

  Scenario: A closed enquiry keeps its reason and can be reopened
    Given an enquiry from "Ada & Ben"
    When I close the enquiry because "Over budget"
    Then the enquiry says "Closed"
    And the enquiry says "(over budget)"
    And the "Closed" enquiries include "Ada & Ben"
    And the enquiry can't be converted
    When I reopen the enquiry
    Then the enquiry says "Open"

  Scenario: A venue typed once is offered next time, whatever its spacing or case
    Given an enquiry from "Ada & Ben" for "2030-06-15" at "Kew Gardens"
    Then a new enquiry offers "Kew Gardens" as a venue
    Given an enquiry from "Cy & Di" for "2030-07-20" at "kew  gardens"
    Then a new enquiry offers 1 venue
