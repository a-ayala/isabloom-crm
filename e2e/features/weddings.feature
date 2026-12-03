Feature: Weddings move through their pipeline
  The Florist takes a wedding from first enquiry to the day itself. A wedding
  can move back a stage, be lost from any open stage, and be reopened.

  Background:
    Given the studio book is empty
    And a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens"

  Scenario: A new wedding starts as an enquiry
    Then the job is at the "Enquiry" stage
    And the "wedding" jobs filtered by "Enquiry" include "Ada Lovelace"
    And the "wedding" jobs filtered by "Open" include "Ada Lovelace"

  Scenario: A wedding that isn't booked is pencilled into the calendar
    Then the calendar shows "Ada & Ben wedding (not booked)" on "2030-06-15"

  Scenario: Booking a wedding confirms the day and adds a pre-wedding check-in a month before
    When I move the job to "Deposit taken & booked"
    Then the calendar shows "Pre-wedding check-in: Ada & Ben wedding" on "2030-05-15"
    And the calendar shows "Ada & Ben wedding" on "2030-06-15"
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
    And the calendar doesn't show "Ada & Ben wedding" on "2030-06-15"
    When I reopen the job
    Then the job is at the "Proposal" stage

  Scenario: A finished wedding can't be lost and leaves the open list
    When I move the job to "Done"
    Then I can't mark the job lost
    And the job is at the "Done" stage
    And the "wedding" jobs filtered by "Done" include "Ada Lovelace"
    And the "wedding" jobs filtered by "Open" don't include "Ada Lovelace"

  Scenario: The client's budget and notes are kept on the job
    When I save the job details with:
      | field               | value                  |
      | Client's budget (£) | 3,500                  |
      | Enquiry notes       | Arrive 08:00, side gate |
    Then the job's "Value" is "Budget £3,500.00"
    And the job's "Enquiry notes" field says "Arrive 08:00, side gate"

  Scenario: A wedding's value comes from its proposal, not typed in
    Then the job's details don't ask for its value
    And the job's "Value" is "Set when the proposal is accepted"

  Scenario: A venue typed once is offered on the next job
    Then a new job offers "Kew Gardens" as a venue
    Given a wedding enquiry "Cy & Di wedding" for "Cy Young" on "2030-07-20" at "kew  gardens"
    Then a new job offers 1 venue
    And the job shows "Kew Gardens"

  Scenario: The day's details keep the delivery time, access and freelancers
    When I save the job details with:
      | field              | value                           |
      | Delivery & arrival | 08:00                           |
      | Freelancers        | Jo helping with set-up, 8 to 12 |
      | Hire items out     | Arch frame, 6 bud vases         |
    And I reload the page
    Then the job's "Delivery & arrival" field says "08:00"
    And the job's "Freelancers" field says "Jo helping with set-up, 8 to 12"
    And the job's "Hire items out" field says "Arch frame, 6 bud vases"
