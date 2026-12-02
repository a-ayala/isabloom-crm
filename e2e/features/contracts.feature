Feature: Contracts visit on a schedule that can be paused or moved
  A contract supplies flowers every few weeks. Single visits can be skipped
  or moved, for example while the Florist is on holiday, and a contract can
  be paused for a stretch of dates.

  Background:
    Given the studio book is empty
    And a contract "Lobby flowers" for "The Grove Hotel" starting "2030-03-07" every "2 weeks" at "180" per visit
    And I move the job to "Active"

  Scenario: An active contract's visits are in the calendar, with flower ordering the day before
    Then the calendar shows "Lobby flowers" visits on "2030-03-07" and "2030-03-21"
    And the calendar shows "Order flowers: Lobby flowers" on "2030-03-06"

  Scenario: Every visit is at the contract's visit time
    When I set the arrival time to "07:00"
    Then the job shows "Visits at 07:00"
    And the calendar for "2030-03" shows "07:00 Lobby flowers visit" on "2030-03-21"

  Scenario: Pausing a contract leaves its visits out
    When I pause the contract from "2030-03-15" to "2030-03-31"
    Then the calendar for "2030-03" doesn't show "Lobby flowers visit" on "2030-03-21"
    And the calendar shows "Lobby flowers" visits on "2030-03-07" and "2030-04-04"

  Scenario: Moving a visit puts it on its new date
    When I move the visit on "2030-03-21" to "2030-03-24"
    Then the calendar shows "Lobby flowers" visits on "2030-03-07" and "2030-03-24"
    And the calendar for "2030-03" doesn't show "Lobby flowers visit" on "2030-03-21"

  Scenario: A contract's stages use Quoted
    Then the job's stages are "Enquiry, Quoted, Active, Ended"
