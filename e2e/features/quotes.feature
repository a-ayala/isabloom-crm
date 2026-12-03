Feature: Quotes price events, one-off orders and contracts
  Anything that isn't a wedding is priced with quotes. A job can have several
  over time; the accepted one sets its value, and accepting a later one
  replaces it.

  Background:
    Given the studio book is empty
    And an event "Wreath workshop" for "The Copper Kettle" on "2030-11-28"

  Scenario: Accepting a quote sets the event's value
    When I quote:
      | line                     | price |
      | Wreath workshop, 12 places | 720   |
      | Mulled wine and mince pies | 60    |
    Then the quote's total is "£780.00"
    When I save the quote as "Accepted"
    Then the job's "Value" is "£780.00"
    And the suggested invoice is a "One-off" for "780.00"

  Scenario: A revised quote replaces the one accepted before
    When I quote:
      | line                       | price |
      | Wreath workshop, 12 places | 720   |
    And I save the quote as "Accepted"
    And I quote:
      | line                       | price |
      | Wreath workshop, 16 places | 960   |
    And I save the quote as "Accepted"
    Then the job's quotes are:
      | quote   | total   | status   |
      | Quote   | £720.00 | Replaced |
      | Quote 2 | £960.00 | Accepted |
    And the job's "Value" is "£960.00"

  Scenario: A quote needs a price before it is accepted
    When I quote:
      | line | price |
    And I try to save the quote as "Accepted"
    Then I'm told "Add a priced line before accepting the quote."

  Scenario: An event's value isn't typed in
    Then the job's details don't ask for its value
    And the job's "Value" is "Set when the quote is accepted"

  Scenario: A wedding is priced with its proposal, not quotes
    Given a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens"
    Then the job offers no quotes
