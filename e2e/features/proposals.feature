Feature: Proposals are built from priced sections and save as you type
  A wedding has one proposal, a living document revised in place right up to
  the final balance. Each section has a title, a description and any number of
  priced options. The server works out the totals and the suggested deposit as
  I type, and the total is always the wedding's value.

  Background:
    Given the studio book is empty
    And a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    And the wedding's proposal is started

  Scenario: The headline is taken from the wedding
    Then the proposal headline shows "Ada & Ben", "2030-06-15" and "Kew Gardens"

  Scenario: Totals update as sections, options and fees are added, without pressing save
    When I add a section "Bridal bouquet" with options:
      | option      | price |
      | Large       | 150   |
      | Extra large | 200   |
    And I add a section "Ceremony arch" with options:
      | option | price |
      | Arch   | 600   |
    And I add a fee "Travel" of "45"
    Then the proposal total is "£645.00"
    And the proposal says "Not in the total until an option is chosen: Bridal bouquet."
    When I choose "Extra large" for "Bridal bouquet"
    Then the proposal total is "£845.00"
    And the suggested deposit is "£84.50"
    When I reload the page
    Then the proposal total is "£845.00"
    And "Bridal bouquet" shows "£200.00"

  Scenario: As many fees as I need can be added
    When I add a fee "Travel" of "45"
    And I add a fee "Set-up and breakdown" of "120"
    And I add a fee "Late collection" of "30"
    Then the proposal total is "£195.00"
    When I reload the page
    Then the proposal total is "£195.00"

  Scenario: The deposit percentage can be changed
    When I add a section "Ceremony arch" with options:
      | option | price |
      | Arch   | 600   |
    And I set the deposit to "25" percent
    Then the suggested deposit is "£150.00"

  Scenario: A section that only describes has no price
    When I add a section "Colour palette" described as "Peach, cream and dusty sage"
    Then the proposal total is "£0.00"
    And "Colour palette" shows "No price"

  Scenario: A mistake in a price is reported and nothing is lost
    When I add a section "Ceremony arch" with options:
      | option | price |
      | Arch   | abc   |
    Then the proposal says it is not saved because "\"abc\" isn't an amount in pounds."

  Scenario: The wedding's value is the proposal's total
    When I add a section "Ceremony arch" with options:
      | option | price |
      | Arch   | 600   |
    Then the proposal total is "£600.00"
    And the wedding's "Value" is "£600.00"

  Scenario: A free option can still be saved after a reload
    When I add a section "Buttonholes" with options:
      | option   | price |
      | Included | 0     |
    Then the proposal total is "£0.00"
    When I reload the page
    And I add a fee "Travel" of "45"
    Then the proposal total is "£45.00"
    And the proposal is saved

  Scenario: A removed section leaves the total
    When I add a section "Bridal bouquet" with options:
      | option | price |
      | Large  | 150   |
    And I add a section "Ceremony arch" with options:
      | option | price |
      | Arch   | 600   |
    Then the proposal total is "£750.00"
    When I remove the section "Bridal bouquet"
    Then the proposal doesn't show the section "Bridal bouquet"
    And the proposal total is "£600.00"
    When I reload the page
    Then the proposal total is "£600.00"

  Scenario: A change after the proposal was sent still changes the wedding's value
    When I add a section "Ceremony arch" with options:
      | option | price |
      | Arch   | 600   |
    And the proposal is saved
    And I mark the proposal sent
    And I open the proposal
    And I add a fee "Travel" of "45"
    Then the proposal total is "£645.00"
    And the wedding's "Value" is "£645.00"

  Scenario: A wedding has only one proposal
    When I open the wedding
    Then the wedding offers to open its proposal, not start another
