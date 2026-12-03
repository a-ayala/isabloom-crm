Feature: Proposals are built from priced sections and save as you type
  A wedding has one proposal, revised in place. Each section has a title,
  a description and any number of priced options. The server works out the
  totals and the suggested deposit as the Florist types.

  Background:
    Given the studio book is empty
    And a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens" worth "4,000"
    And the job's proposal is started

  Scenario: The headline is taken from the wedding
    Then the proposal headline shows "Ada Lovelace", "2030-06-15" and "Kew Gardens"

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

  Scenario: Accepting the proposal sets the wedding's value to its total
    When I add a section "Ceremony arch" with options:
      | option | price |
      | Arch   | 600   |
    And I set the proposal status to "Accepted"
    And I open the job
    Then the job's "Job value" is "£600.00"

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

  Scenario: Editing an accepted proposal keeps a job value set by hand afterwards
    When I add a section "Ceremony arch" with options:
      | option | price |
      | Arch   | 600   |
    And I set the proposal status to "Accepted"
    And I save the job details with:
      | field     | value |
      | Value (£) | 750   |
    And I open the proposal
    And I add a fee "Travel" of "45"
    Then the proposal total is "£645.00"
    And the job's "Job value" is "£750.00"

  Scenario: A wedding has only one proposal
    When I open the job
    Then the job offers to open its proposal, not start another
