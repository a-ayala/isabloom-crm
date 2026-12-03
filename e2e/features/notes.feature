Feature: I keep as many notes as I like in a couple's binder
  A note is a sheet of paper in the binder: a title and whatever I write. I can start
  one at any time, come back to it, and throw it away.

  Background:
    Given the studio book is empty
    And a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"

  Scenario: A new note opens blank, ready to write in
    When I start a new note
    Then the note is called "Untitled note"
    When I write the note "Flowers they love" with "Peonies, no lilies"
    Then the page shows "Note saved."
    And the note is called "Flowers they love"
    And their binder holds a "Flowers they love"
    And their binder holds a "Peonies, no lilies"

  Scenario: A note can be deleted
    When I start a new note
    And I write the note "Ideas" with "Hanging cloud"
    And I open the note "Ideas"
    And I delete the note
    Then the page shows "Note deleted."
    And their binder doesn't hold "Ideas"
