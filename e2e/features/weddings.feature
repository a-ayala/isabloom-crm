Feature: I move each wedding through its stages myself
  A wedding goes from consultation to proposal to booked to done. I set the
  stage myself, in either direction. After a key action the app asks whether
  to move the wedding on, and I can say not now. Lost is an outcome, not a
  stage: a lost wedding keeps the stage it reached and can be reopened.

  Background:
    Given the studio book is empty
    And a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"

  Scenario: A converted wedding starts at Consultation and is open
    Then the wedding is at the "Consultation" stage
    And the weddings filtered by "Consultation" include "Ada & Ben"
    And the weddings filtered by "Open" include "Ada & Ben"

  Scenario: I can move a wedding to any stage, forwards or back
    When I move the wedding to "Booked"
    Then the wedding is at the "Booked" stage
    When I move the wedding to "Proposal"
    Then the wedding is at the "Proposal" stage

  Scenario: A wedding I already have can be added at the stage it has reached
    When I add a wedding I already have:
      | field         | value      |
      | Couple        | Cy & Di    |
      | Date          | 2030-07-20 |
      | Stage reached | Booked     |
    Then the wedding is at the "Booked" stage
    And the wedding shows "Cy & Di wedding"
    And the weddings filtered by "Booked" include "Cy & Di"

  Scenario: Marking the proposal sent asks whether to move to Proposal
    Given the wedding's proposal is started
    When I mark the proposal sent
    Then I'm asked "Move to Proposal?"
    When I answer "Yes, move it"
    Then the wedding is at the "Proposal" stage

  Scenario: Saying not now leaves the stage as it was
    Given the wedding's proposal is started
    When I mark the proposal sent
    And I answer "Not now"
    Then I'm not asked to move the wedding on
    And the wedding is at the "Consultation" stage

  Scenario: The app never suggests moving a wedding back
    Given I move the wedding to "Booked"
    And the wedding's proposal is started
    When I mark the proposal sent
    Then I'm not asked to move the wedding on

  Scenario: Losing a wedding records why, and it can be reopened where it was
    When I move the wedding to "Proposal"
    And I mark the wedding lost because "Over budget"
    Then the wedding shows "Lost at Proposal (over budget)"
    And the weddings filtered by "Lost" include "Ada & Ben"
    And the weddings filtered by "Open" don't include "Ada & Ben"
    And the calendar doesn't show "Ada & Ben wedding" on "2030-06-15"
    When I reopen the wedding
    Then the wedding is at the "Proposal" stage

  Scenario: A finished wedding can't be lost and leaves the open list
    When I move the wedding to "Done"
    Then I can't mark the wedding lost
    And the weddings filtered by "Done" include "Ada & Ben"
    And the weddings filtered by "Open" don't include "Ada & Ben"

  Scenario: The couple's budget and notes are kept on the wedding
    When I save the wedding details with:
      | field            | value                    |
      | Their budget (£) | 3,500                    |
      | Notes            | Loves peonies, no lilies |
    Then the wedding's "Value" is "Budget £3,500.00"
    And the wedding's "Notes" field says "Loves peonies, no lilies"

  Scenario: A wedding's value comes from its proposal, not typed in
    Then the wedding's "Value" is "Set by the proposal"
