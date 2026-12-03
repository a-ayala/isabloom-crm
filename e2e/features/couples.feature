Feature: A couple's binder opens on its contents, then its entries
  A couple is one record: the two of them, how to reach them, and their wedding.
  Their binder opens on a contents page with their details, the money and their
  meetings, none of which are entries. Below it are the entries, each opening as
  what it is.

  Background:
    Given the studio book is empty
    And a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"

  Scenario: Their details are kept on the couple
    When I save the couple details with:
      | field                      | value           |
      | Email                      | ada@example.com |
      | Who is paying, if not them | Ada's parents   |
      | Their budget (£)           | 3,500           |
    Then the couple shows "ada@example.com"
    And the couple shows "Ada's parents"
    And the couple's "Budget" is "£3,500.00"

  Scenario: A couple's value comes from its proposal, not typed in
    Then the couple's "Value" is "No proposal yet"

  Scenario: A link is kept in the binder and opens as itself
    When I add a link "pinterest.com/ada-ben" called "Their Pinterest"
    Then the page shows "Link added."
    And their binder holds a "Their Pinterest"
    When I open the link "Their Pinterest"
    Then the page shows "https://pinterest.com/ada-ben"
    When I remove the link
    Then the page shows "Link removed."
    And their binder doesn't hold "Their Pinterest"

  Scenario: A link must be a web address
    When I try to add a link "not a link"
    Then I'm told "That doesn't look like a web address."

  Scenario: An open entry lists the binder's other entries, and leads back to the binder
    Given I add a link "pinterest.com/ada-ben" called "Their Pinterest"
    And I add a link "instagram.com/ada-ben" called "Their Instagram"
    When I open the link "Their Pinterest"
    Then the entries beside it are "Their Instagram" and "Their Pinterest", with "Their Pinterest" open
    When I go to "Their Instagram" from the entries beside it
    Then the page shows "https://instagram.com/ada-ben"
    When I go back to the binder
    Then their binder holds a "Their Pinterest"

  Scenario: Everything that hangs off the binder leads back to it, by their names
    Given I add a link "pinterest.com/ada-ben" called "Their Pinterest"
    And I add a meeting:
      | field    | value                |
      | What for | Initial consultation |
      | Date     | 2030-01-10           |
    Then their details, the day sheet, the meeting, the link and each new entry form lead back to "Ada & Ben"'s binder

  Scenario: The binder shows one kind of entry at a time if I like
    Given I add a link "pinterest.com/ada-ben" called "Their Pinterest"
    And I add a link "instagram.com/ada-ben" called "Their Instagram"
    And I start a new note
    When I show only the binder's "Links"
    Then their binder shows "Their Pinterest" and "Their Instagram" only
    When I show all of the binder's entries
    Then their binder shows 3 entries
