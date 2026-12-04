Feature: The proposal pages are laid out in my template's design
  The proposal I send is set out by the CRM in the design of my brand
  template, on A4 landscape pages: the cover, the style and palette, the
  sections grouped under their parts, and the summary. Pages come and go
  to fit what the proposal holds, and the editor shows them as I type.

  Background:
    Given the studio book is empty
    And a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    And the couple's proposal is started

  Scenario: Sections are grouped by part, and the summary adds them up
    When I add a section "Bridal bouquet" with options:
      | price |
      | 150   |
    And I put "Bridal bouquet" under the part "The Bridal Party & Groomsmen"
    And I add a section "Ceremony arch" with options:
      | price |
      | 600   |
    And I put "Ceremony arch" under the part "The Ceremony"
    And I add a fee "Travel" of "45"
    Then the proposal is saved
    When I see the proposal pages
    Then the pages are the cover, the vision page, 2 pages of sections and the summary
    And the page headed "The Ceremony" shows "Ceremony arch" at "£600"
    And the summary's total is "£795"
    And the cover shows "Ada", "Ben" and "15th June, 2030"

  Scenario: The style, flowers and palette make the vision page
    When I describe the style as "Rich and romantic"
    And I add the colours "#a70402" and "#640003" to the palette
    Then the proposal is saved
    When I see the proposal pages
    Then the vision page shows "Rich and romantic" and 2 swatches

  Scenario: The editor shows a preview of the pages
    When I add a section "Buttonholes" with options:
      | price |
      | 70    |
    Then the proposal is saved
    And the preview shows "Buttonholes"

  Scenario: Photos from the gallery go beside a section and under the flowers
    Given the gallery has the photos "blush-peony_bouquet.jpg" and "meadow-arch.png"
    And I open the proposal
    When I add a section "Bridal bouquet" with options:
      | price |
      | 150   |
    And I choose the photos "Meadow arch" and "Blush peony bouquet" for "Bridal bouquet"
    And I choose the photos "Blush peony bouquet" and "Meadow arch" for the flowers
    Then the proposal is saved
    When I see the proposal pages
    Then "Bridal bouquet" has 2 photos beside it
    And the flowers have 2 photos

  Scenario: A photo added from the photo picker goes into the gallery and is picked
    When I add a section "Bridal bouquet" with options:
      | price |
      | 150   |
    And I add the new photo "meadow-arch.png" for "Bridal bouquet" from the photo picker
    Then the proposal is saved
    When I see the proposal pages
    Then "Bridal bouquet" has 1 photos beside it

  Scenario: An option priced per unit shows the quantity and the price each
    When I add a section "Buttonholes" priced per unit at 10 for "9" each
    Then the proposal is saved
    When I see the proposal pages
    Then the page shows "Buttonholes" at "£90 (10 at £9 each)"

  Scenario: Generate makes the PDF from the pages and attaches it, one per proposal
    When I add a section "Bridal bouquet" with options:
      | price |
      | 150   |
    And I generate the PDF
    Then the proposal has one PDF attached
    When I generate it again
    Then the proposal has one PDF attached
