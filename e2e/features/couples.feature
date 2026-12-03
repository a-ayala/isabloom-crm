Feature: A couple's binder opens on its contents, then its papers
  A couple is one record: the two of them, how to reach them, and their wedding.
  Their binder opens on a contents page with their details, the money and their
  meetings, none of which are papers. Below it are the papers, each opening as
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
