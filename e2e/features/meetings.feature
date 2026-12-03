Feature: Meetings with the couple sit beside their binder
  A couple has any number of meetings: an initial consultation, follow-ups,
  and a pre-wedding check-in about a month before the day. Each is a call or
  at the venue, with its own notes. Meetings are listed on the binder's
  contents and the calendar, and aren't entries. Once a couple is booked the
  calendar reminds me when the check-in is due, but never books it for me.

  Background:
    Given the studio book is empty
    And a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"

  Scenario: The first meeting offered is the initial consultation, then a follow-up
    Then the next meeting offered is "Initial consultation"
    When I add a meeting:
      | field    | value                |
      | What for | Initial consultation |
      | How      | Call                 |
      | Date     | 2030-01-10           |
      | Time     | 14:00                |
      | Notes    | Peach and cream      |
    Then the couple's meetings are:
      | meeting              | when   | how         |
      | Initial consultation | 10 Jan | Call, 14:00 |
    And their binder has no entries
    And the next meeting offered is "Follow-up"
    And the calendar shows "Initial consultation: Ada & Ben" on "2030-01-10"

  Scenario: A meeting's notes can be changed, and a meeting removed
    When I add a meeting:
      | field    | value                |
      | What for | Initial consultation |
      | Date     | 2030-01-10           |
    And I change the "Initial consultation" notes to "Loves peonies"
    Then the "Initial consultation" meeting shows "Loves peonies"
    When I remove the "Initial consultation"
    Then the couple has no meetings

  Scenario: A meeting needs a date
    When I try to add a meeting with no date
    Then I'm told "Pick a date for the meeting."

  Scenario: A booked couple's check-in is on the calendar only once the Florist adds it
    When I move the couple to "Booked"
    Then the calendar doesn't show "check-in" on "2030-05-15"
    And the next meeting offered is "Initial consultation"
    When I add a meeting:
      | field    | value                |
      | What for | Pre-wedding check-in |
      | How      | At the venue         |
      | Date     | 2030-05-20           |
    Then the calendar shows "Pre-wedding check-in: Ada & Ben" on "2030-05-20"
    When I open "Pre-wedding check-in: Ada & Ben" on the calendar on "2030-05-20"
    Then the "Pre-wedding check-in" meeting is open
