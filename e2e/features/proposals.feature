Feature: Proposals are built from priced sections and save as you type
  A couple has one proposal, a living document revised in place right up to
  the final balance. Each section has a title, a description and any number of
  options, each a price with a description if it needs one. The server works out the totals and the suggested deposit as
  I type, and the total is always the couple's value.

  Background:
    Given the studio book is empty
    And a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    And the couple's proposal is started

  Scenario: The headline is taken from the couple
    Then the proposal headline shows "Ada & Ben", "2030-06-15" and "Kew Gardens"

  Scenario: Totals update as sections, options and fees are added, without pressing save
    When I add a section "Bridal bouquet" with options:
      | price | description |
      | 150   | Large       |
      | 200   | Extra large |
    And I add a section "Ceremony arch" with options:
      | price |
      | 600   |
    And I add a fee "Travel" of "45"
    Then the proposal total is "£645.00"
    And the proposal says "Not in the total until an option is chosen: Bridal bouquet."
    When I choose "Extra large" for "Bridal bouquet"
    Then the proposal total is "£845.00"
    And the suggested deposit is "£84.50"
    When I reload the page
    Then the proposal total is "£845.00"
    And "Bridal bouquet" shows "£200.00"

  Scenario: An option needs a price, and a description only if it helps
    When I add a section "Bridal bouquet" with options:
      | price | description         |
      |       | A small posy        |
    Then the proposal says it is not saved because "Give \"A small posy\" in Bridal bouquet a price."

  Scenario: Every proposal has its own colour palette, not a section
    Then the proposal's palette has no colours yet
    When I add the colours "#f2c4a6" and "#a3ad94" to the palette
    And I describe the palette as "Peach and dusty sage"
    Then the proposal is saved
    When I reload the page
    Then the palette's colours are "#f2c4a6" and "#a3ad94"
    And the palette is described as "Peach and dusty sage"
    When I take "#f2c4a6" out of the palette
    Then the proposal is saved
    When I open the couple
    Then the proposal in their binder shows 1 palette colour

  Scenario: An option can be priced per unit
    When I add a section "Buttonholes" priced per unit at 10 for "9" each
    Then the proposal total is "£90.00"
    When I reload the page
    Then the proposal total is "£90.00"
    And "Buttonholes" shows "£90.00"

  Scenario: As many fees as I need can be added
    When I add a fee "Travel" of "45"
    And I add a fee "Set-up and breakdown" of "120"
    And I add a fee "Late collection" of "30"
    Then the proposal total is "£195.00"
    When I reload the page
    Then the proposal total is "£195.00"

  Scenario: The deposit percentage can be changed
    When I add a section "Ceremony arch" with options:
      | price |
      | 600   |
    And I set the deposit to "25" percent
    Then the suggested deposit is "£150.00"

  Scenario: A section that only describes has no price
    When I add a section "Colour palette" described as "Peach, cream and dusty sage"
    Then the proposal total is "£0.00"
    And "Colour palette" shows "No price"

  Scenario: A mistake in a price is reported and nothing is lost
    When I add a section "Ceremony arch" with options:
      | price |
      | abc   |
    Then the proposal says it is not saved because "\"abc\" isn't an amount in pounds."

  Scenario: The couple's value is the proposal's total
    When I add a section "Ceremony arch" with options:
      | price |
      | 600   |
    Then the proposal total is "£600.00"
    And the couple's "Value" is "£600.00"

  Scenario: A proposal made in Canva keeps its link and price, and the price is the couple's value
    When I add a section "Ceremony arch" with options:
      | price |
      | 600   |
    And I say the proposal is made in Canva at "https://www.canva.com/design/DAG1/edit" for "1,850"
    Then the canva proposal is saved
    And the couple's "Value" is "£1,850.00"
    When I open the proposal
    Then the proposal links to its Canva design
    When I say the proposal is made here in the editor
    Then the proposal is saved
    And the couple's "Value" is "£600.00"

  Scenario: A Canva link must be a canva.com link
    When I say the proposal is made in Canva at "https://example.com/mine" for "900"
    Then the proposal says "Not saved yet: The design link should be a canva.com link."

  Scenario: Every proposal is listed on the Proposals page
    When I add a section "Ceremony arch" with options:
      | price |
      | 600   |
    Then the proposal is saved
    When I open the Proposals page
    Then it lists "Ada & Ben" at "£600" with "No PDF yet"

  Scenario: A free option can still be saved after a reload
    When I add a section "Buttonholes" with options:
      | price | description |
      | 0     | Included    |
    Then the proposal total is "£0.00"
    When I reload the page
    And I add a fee "Travel" of "45"
    Then the proposal total is "£45.00"
    And the proposal is saved

  Scenario: A removed section leaves the total
    When I add a section "Bridal bouquet" with options:
      | price |
      | 150   |
    And I add a section "Ceremony arch" with options:
      | price |
      | 600   |
    Then the proposal total is "£750.00"
    When I remove the section "Bridal bouquet"
    Then the proposal doesn't show the section "Bridal bouquet"
    And the proposal total is "£600.00"
    When I reload the page
    Then the proposal total is "£600.00"

  Scenario: A later change to the proposal still changes the couple's value
    When I add a section "Ceremony arch" with options:
      | price |
      | 600   |
    And the proposal is saved
    And I open the proposal
    And I add a fee "Travel" of "45"
    Then the proposal total is "£645.00"
    And the couple's "Value" is "£645.00"

  Scenario: A couple has only one proposal
    When I open the couple
    Then the couple offers to open its proposal, not start another
