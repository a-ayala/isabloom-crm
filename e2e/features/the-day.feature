Feature: The day's details are kept on the couple's day sheet
  The day sheet is an entry in the binder, laid out as a run sheet. A few standard
  details cover most wedding days: the ceremony time, when I
  arrive or deliver, takedown, the venue contact and notes. Anything else a
  day needs goes in my own labelled rows, so a detail that keeps coming up
  can become a standard one later.

  Background:
    Given the studio book is empty
    And a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"

  Scenario: The standard details are saved
    When I save the day with:
      | field                  | value                  |
      | Ceremony               | 14:00                  |
      | Arrive or deliver      | 08:30                  |
      | Takedown or collection | Next morning, 10am     |
      | Venue contact          | Sam, 07700 900123      |
      | Day notes              | Park by the side gate  |
    And I reload the page
    Then the day sheet's "Ceremony" says "14:00"
    And the day sheet's "Arrive or deliver" says "08:30"
    And the day sheet's "Takedown or collection" says "Next morning, 10am"
    And the day sheet's "Venue contact" says "Sam, 07700 900123"
    And the day sheet's "Day notes" says "Park by the side gate"

  Scenario: My own details are kept, and saving offers more rows
    Then the day sheet has 2 detail rows
    When I save the day with:
      | field          | value             |
      | Detail 1 label | Florist access    |
      | Detail 1 value | Through the barn  |
      | Detail 2 label | Planner           |
      | Detail 2 value | Jo, 07700 900456  |
    Then the day sheet's "Detail 1 label" says "Florist access"
    And the day sheet's "Detail 2 value" says "Jo, 07700 900456"
    And the day sheet has 4 detail rows

  Scenario: A detail needs a label
    When I try to save the day with:
      | field          | value            |
      | Detail 1 value | Through the barn |
    Then I'm told "Give \"Through the barn\" a label."
