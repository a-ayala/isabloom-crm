Feature: Consultations and events
  Consultations happen in person, by video, or over email. Events have a
  light pipeline of their own.

  Background:
    Given the studio book is empty

  Scenario: A video consultation is in the calendar and on the job
    Given a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens" worth "4,000"
    When I add a "Video call" consultation "First chat" for the job on "2030-02-01" at "10:00"
    Then the calendar shows "First chat, Ada Lovelace" on "2030-02-01"
    And the job lists the consultation "First chat" held by "Video call"

  Scenario: A consultation can be added from the job itself
    Given a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens" worth "4,000"
    When I add a "Video call" consultation "First chat" on the job page on "2030-02-01" at "10:00"
    Then the calendar shows "First chat, Ada Lovelace" on "2030-02-01"
    And the job lists the consultation "First chat" held by "Video call"

  Scenario: A consultation over email is on the job but not in the calendar
    Given a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens" worth "4,000"
    When I add an "Over email" consultation "Ideas by email" for the job with notes "Loves peonies, no lilies"
    Then the job lists the consultation "Ideas by email" held by "Over email"
    And the job shows "Loves peonies, no lilies"

  Scenario: A consultation over email stays off the calendar even with a date filled in
    Given a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens" worth "4,000"
    When I add an "Over email" consultation "Ideas by email" for the job on "2030-02-01" at "10:00"
    Then the job lists the consultation "Ideas by email" held by "Over email"
    And the calendar doesn't show "Ideas by email" on "2030-02-01"

  Scenario: An event is pencilled in until it is booked
    Given an event "Wreath workshop" for "The Copper Kettle" on "2030-11-28" worth "720"
    Then the job's stages are "Enquiry, Quoted, Booked, Done"
    And the calendar shows "Wreath workshop (not booked)" on "2030-11-28"
    When I move the job to "Booked"
    Then the calendar shows "Order flowers: Wreath workshop" on "2030-11-27"
