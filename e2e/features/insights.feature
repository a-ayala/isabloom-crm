Feature: Insights gather facts about booked weddings
  Every Monday the app records facts about each wedding whose deposit has been
  taken, such as the client's budget against what was proposed. Turning them
  into insights comes later; for now they are only stored.

  Background:
    Given the studio book is empty
    And a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens" worth "4,000"

  Scenario: A wedding is gathered once its deposit is taken
    When I move the job to "Deposit taken & booked"
    And insights are gathered
    Then insights hold "1 snapshot of 1 wedding"

  Scenario: A wedding that isn't booked yet is left out
    When I move the job to "Proposal"
    And insights are gathered
    Then insights hold "Nothing gathered yet."

  Scenario: Gathering twice on the same day keeps one snapshot
    When I move the job to "Deposit taken & booked"
    And insights are gathered
    And insights are gathered
    Then insights hold "1 snapshot of 1 wedding"
