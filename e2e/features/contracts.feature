Feature: Contracts visit on a schedule that can be paused or moved
  A contract is an agreement to supply flowers every few weeks. Single visits
  can be skipped or moved, for example while the Florist is on holiday, and a
  contract can be paused for a stretch of dates. Extras, such as a Christmas
  display, are jobs of their own added to the contract.

  Background:
    Given the studio book is empty
    And a contract "Lobby flowers" for "The Grove Hotel" starting "2030-03-07" every "2 weeks" at "180" per visit
    And I move the job to "Active"

  Scenario: An active contract's visits are in the calendar, with flower ordering the day before
    Then the calendar shows "Lobby flowers" visits on "2030-03-07" and "2030-03-21"
    And the calendar shows "Order flowers: Lobby flowers" on "2030-03-06"

  Scenario: Pausing a contract leaves its visits out
    When I pause the contract from "2030-03-15" to "2030-03-31"
    Then the calendar doesn't show "Lobby flowers visit" on "2030-03-21"
    And the calendar shows "Lobby flowers" visits on "2030-03-07" and "2030-04-04"

  Scenario: Moving a visit puts it on its new date
    When I move the visit on "2030-03-21" to "2030-03-24"
    Then the calendar shows "Lobby flowers" visits on "2030-03-07" and "2030-03-24"
    And the calendar doesn't show "Lobby flowers visit" on "2030-03-21"

  Scenario: A skipped visit is left out and can be brought back
    When I skip the visit on "2030-03-21"
    Then the calendar doesn't show "Lobby flowers visit" on "2030-03-21"
    When I bring back the visit on "2030-03-21"
    Then the calendar shows "Lobby flowers visit" on "2030-03-21"

  Scenario: A moved visit can go back to its usual date
    When I move the visit on "2030-03-21" to "2030-03-24"
    And I put the visit on "2030-03-21" back on its usual date
    Then the calendar shows "Lobby flowers visit" on "2030-03-21"
    And the calendar doesn't show "Lobby flowers visit" on "2030-03-24"

  Scenario: A visit can't be moved onto another visit
    When I try to move the visit on "2030-03-21" to "2030-04-04"
    Then I'm told "There's already a visit on that day."
    And the calendar shows "Lobby flowers visit" on "2030-03-21"

  Scenario: A visit can't be moved into a pause
    When I pause the contract from "2030-04-01" to "2030-04-30"
    And I try to move the visit on "2030-03-21" to "2030-04-10"
    Then I'm told "That day is in a pause."
    And the calendar shows "Lobby flowers visit" on "2030-03-21"

  Scenario: Removing a pause brings its visits back
    When I pause the contract from "2030-03-15" to "2030-03-31"
    And I remove the pause
    Then the calendar shows "Lobby flowers visit" on "2030-03-21"

  Scenario: A pause can't end before it starts
    When I try to pause the contract from "2030-03-31" to "2030-03-15"
    Then I'm told "A pause must end after it starts."
    And the calendar shows "Lobby flowers visit" on "2030-03-21"

  Scenario: An ended contract leaves the calendar
    When I move the job to "Ended"
    Then the calendar doesn't show "Lobby flowers visit" on "2030-03-21"
    And the calendar doesn't show "Order flowers: Lobby flowers" on "2030-03-20"

  Scenario: Finished months are ready to invoice, priced per visit, and offered once
    Given a contract "Bar flowers" for "The Copper Kettle" starting "2020-03-05" every "1 week" at "50" per visit
    And I move the job to "Active"
    And I save the contract terms with:
      | field | value      |
      | Ends  | 2020-04-30 |
    Then "Visits in 2020-03 (4)" is ready to invoice for "£200.00"
    And "Visits in 2020-04 (5)" is ready to invoice for "£250.00"
    When I draft the invoice for "Visits in 2020-03"
    Then the job's invoice for "£200.00" is "Draft"
    And "Visits in 2020-03" is no longer ready to invoice
    And "Visits in 2020-04 (5)" is ready to invoice for "£250.00"

  Scenario: A contract's stages use Quoted
    Then the job's stages are "Enquiry, Quoted, Active, Ended"

  Scenario: An extra job is added to the contract and invoiced on its own
    Given an event "Christmas display" on "2030-12-01" added to the contract
    Then the job shows "Part of Lobby flowers"
    And the suggested invoice is a "One-off" with no amount filled in
    When I open the contract
    Then the page shows "Christmas display"

  Scenario: Accepting a quote sets the price per visit
    When I quote:
      | line                   | price |
      | Lobby flowers, a visit | 210   |
    And I save the quote as "Accepted"
    Then the job's "Per visit" is "£210.00"
