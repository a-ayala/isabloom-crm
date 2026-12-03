Feature: The day's details are kept on the wedding's day sheet
  A few standard details cover most wedding days: the ceremony time, when I
  arrive or deliver, takedown, the venue contact and notes. Anything else a
  day needs goes in my own labelled rows, so a detail that keeps coming up
  can become a standard one later.

  Background:
    Given the studio book is empty
    And a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"

  Scenario: The standard details are saved
    When I save the day with:
      | field                  | value                  |
      | Ceremony               | 14:00                  |
      | Arrive or deliver      | 08:30                  |
      | Takedown or collection | Next morning, 10am     |
      | Venue contact          | Sam, 07700 900123      |
      | Day notes              | Park by the side gate  |
    And I reload the page
    Then the wedding's "Ceremony" field says "14:00"
    And the wedding's "Arrive or deliver" field says "08:30"
    And the wedding's "Takedown or collection" field says "Next morning, 10am"
    And the wedding's "Venue contact" field says "Sam, 07700 900123"
    And the wedding's "Day notes" field says "Park by the side gate"

  Scenario: My own details are kept, and saving offers more rows
    Then the wedding's day has 2 detail rows
    When I save the day with:
      | field          | value             |
      | Detail 1 label | Florist access    |
      | Detail 1 value | Through the barn  |
      | Detail 2 label | Planner           |
      | Detail 2 value | Jo, 07700 900456  |
    Then the wedding's "Detail 1 label" field says "Florist access"
    And the wedding's "Detail 2 value" field says "Jo, 07700 900456"
    And the wedding's day has 4 detail rows

  Scenario: A detail needs a label
    When I try to save the day with:
      | field          | value            |
      | Detail 1 value | Through the barn |
    Then I'm told "Give \"Through the barn\" a label."
