Feature: Insights gather facts about booked weddings
  Every Monday the app records facts about each booked wedding, such as the
  couple's budget against the proposal's total. Turning them into insights
  comes later; for now they are only stored.

  Background:
    Given the studio book is empty
    And a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"

  Scenario: A wedding is gathered once it is booked
    When I move the wedding to "Booked"
    And insights are gathered
    Then insights hold "1 snapshot of 1 wedding"

  Scenario: A wedding that isn't booked yet is left out
    When I move the wedding to "Proposal"
    And insights are gathered
    Then insights hold "Nothing gathered yet."

  Scenario: Gathering twice on the same day keeps one snapshot
    When I move the wedding to "Booked"
    And insights are gathered
    And insights are gathered
    Then insights hold "1 snapshot of 1 wedding"
