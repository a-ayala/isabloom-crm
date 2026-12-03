Feature: Consultations and events
  Consultations happen in person or by video, and each has a date on the
  calendar. Events have a light pipeline of their own.

  Background:
    Given the studio book is empty

  Scenario: A video consultation is in the calendar and on the job
    Given a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens"
    When I add a "Video call" consultation "First chat" for the job on "2030-02-01" at "10:00"
    Then the calendar shows "First chat, Ada Lovelace" on "2030-02-01"
    And the job lists the consultation "First chat" held by "Video call"

  Scenario: A consultation can be added from the job itself
    Given a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens"
    When I add a "Video call" consultation "First chat" on the job page on "2030-02-01" at "10:00"
    Then the calendar shows "First chat, Ada Lovelace" on "2030-02-01"
    And the job lists the consultation "First chat" held by "Video call"

  Scenario: A consultation is changed or removed from the job
    Given a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens"
    When I add a "Video call" consultation "First chat" on the job page on "2030-02-01" at "10:00"
    And I change the consultation "First chat" on the job page to "Venue walk-round" on "2030-02-08"
    Then the job lists the consultation "Venue walk-round" held by "Video call"
    And the calendar shows "Venue walk-round, Ada Lovelace" on "2030-02-08"
    And the calendar doesn't show "First chat" on "2030-02-01"
    When I remove the consultation "Venue walk-round" on the job page
    Then the job doesn't list the consultation "Venue walk-round"

  Scenario: Talk over email isn't recorded as a consultation
    Given a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens"
    Then consultations can't be held over email

  Scenario: An event is pencilled in until it is booked
    Given an event "Wreath workshop" for "The Copper Kettle" on "2030-11-28"
    Then the job's stages are "Enquiry, Quoted, Booked, Done"
    And the calendar shows "Wreath workshop (not booked)" on "2030-11-28"
    When I move the job to "Booked"
    Then the calendar shows "Order flowers: Wreath workshop" on "2030-11-27"
