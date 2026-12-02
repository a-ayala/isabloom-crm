Feature: Weddings move through their pipeline
  The Florist takes a wedding from first enquiry to the day itself. A wedding
  can move back a stage, be lost from any open stage, and be reopened.

  Background:
    Given the studio book is empty
    And a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens" worth "4,000"

  Scenario: A new wedding starts as an enquiry
    Then the job is at the "Enquiry" stage
    And the "wedding" jobs filtered by "Enquiry" include "Ada Lovelace"
    And the "wedding" jobs filtered by "Open" include "Ada Lovelace"

  Scenario: A wedding that isn't booked is pencilled into the calendar
    When I open the calendar for "2030-06"
    Then the calendar shows "Ada & Ben wedding (not booked)" on "2030-06-15"

  Scenario: Booking a wedding confirms the day and adds a pre-wedding check-in a month before
    When I move the job to "Deposit taken & booked"
    And I open the calendar for "2030-05"
    Then the calendar shows "Pre-wedding check-in: Ada & Ben wedding" on "2030-05-15"
    When I open the calendar for "2030-06"
    Then the calendar shows "Ada & Ben wedding" on "2030-06-15"
    And the calendar doesn't show "not booked" on "2030-06-15"
    And the calendar shows "Order flowers: Ada & Ben wedding" on "2030-06-12"

  Scenario: A proposal can go back to consultation to be refined
    When I move the job to "Proposal"
    And I move the job to "Consultation"
    Then the job is at the "Consultation" stage

  Scenario: Losing a wedding records where and why, and it can be reopened
    When I move the job to "Proposal"
    And I mark the job lost because "Over budget"
    Then the job shows "Lost at Proposal (over budget)"
    And the "wedding" jobs filtered by "Lost" include "Ada Lovelace"
    And the "wedding" jobs filtered by "Open" don't include "Ada Lovelace"
    And the calendar for "2030-06" doesn't show "Ada & Ben wedding" on "2030-06-15"
    When I reopen the job
    Then the job is at the "Proposal" stage

  Scenario: A wedding has an arrival time, exact or rough
    When I set the arrival time to "09:30"
    Then the job shows "Arrive 09:30"
    And the calendar for "2030-06" shows "09:30 Ada & Ben wedding" on "2030-06-15"
    When I set a rough arrival time of "14:00"
    Then the job shows "Arrive about 14:00"
    And the calendar for "2030-06" shows "about 14:00 Ada & Ben wedding" on "2030-06-15"

  Scenario: The day plan keeps times, access and freelancers
    When I save the day plan with:
      | field                   | value                          |
      | Delivery                | 08:00                          |
      | Set-up                  | 08:30 to 11:30                 |
      | Freelancers             | Jo helping with set-up, 8 to 12 |
      | Hire items out          | Arch frame, 6 bud vases        |
    And I reload the page
    Then the day plan shows "Jo helping with set-up, 8 to 12" for "Freelancers"
    And the day plan shows "Arch frame, 6 bud vases" for "Hire items out"
