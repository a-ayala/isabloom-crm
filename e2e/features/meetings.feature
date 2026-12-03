Feature: Meetings with the couple sit on their wedding
  A wedding has any number of meetings: an initial consultation, follow-ups,
  and a pre-wedding check-in about a month before the day. Each is a call, at
  the studio or at the venue, with its own notes. Once a wedding is booked the
  calendar reminds me when the check-in is due, but never books it for me.

  Background:
    Given the studio book is empty
    And a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"

  Scenario: The first meeting offered is the initial consultation, then a follow-up
    Then the next meeting offered is "Initial consultation"
    When I add a meeting:
      | field    | value                |
      | What for | Initial consultation |
      | How      | Studio               |
      | Date     | 2030-01-10           |
      | Time     | 14:00                |
      | Notes    | Peach and cream      |
    Then the wedding's meetings are:
      | meeting              | when                         |
      | Initial consultation | Studio · 10 Jan 2030 · 14:00 |
    And the next meeting offered is "Follow-up"
    And the calendar shows "Initial consultation: Ada & Ben wedding" on "2030-01-10"

  Scenario: A meeting's notes can be changed, and a meeting removed
    When I add a meeting:
      | field    | value                |
      | What for | Initial consultation |
      | Date     | 2030-01-10           |
    And I change the "Initial consultation" notes to "Loves peonies"
    Then the wedding shows "Loves peonies"
    When I remove the "Initial consultation"
    Then the wedding has no meetings

  Scenario: A meeting needs a date
    When I try to add a meeting with no date
    Then I'm told "Pick a date for the meeting."

  Scenario: A booked wedding shows when its check-in is due until one is added
    Then the calendar doesn't show "Check-in due" on "2030-05-15"
    When I move the wedding to "Booked"
    Then the calendar shows "Check-in due: Ada & Ben wedding" on "2030-05-15"
    And the next meeting offered is "Initial consultation"
    When I add a meeting:
      | field    | value                |
      | What for | Pre-wedding check-in |
      | How      | At the venue         |
      | Date     | 2030-05-20           |
    Then the calendar doesn't show "Check-in due" on "2030-05-15"
    And the calendar shows "Pre-wedding check-in: Ada & Ben wedding" on "2030-05-20"
