Feature: Archiving
  A couple put away for good, such as a finished wedding, a duplicate or a
  test, is archived. Their binder and everything in it leave every list, and
  they can be restored from the Archive page. Archiving
  waits until nothing is outstanding: paid invoices stay in the money totals.

  Background:
    Given the studio book is empty
    And a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"

  Scenario: An archived couple leaves their folder and can be restored
    When I archive the couple
    Then the "Prospect" folder on the Studio doesn't hold "Ada & Ben"
    And the archive lists "Ada & Ben"
    When I restore "Ada & Ben" from the archive
    Then the "Prospect" folder on the Studio holds "Ada & Ben"

  Scenario: A couple with an outstanding invoice can't be archived
    Given I create a draft "Deposit" invoice for "1000" due "2030-01-15"
    When I try to archive the couple
    Then I'm told "Settle this couple's invoices before archiving: void any drafts, and mark sent ones paid or void."

  Scenario: A couple whose invoices are paid can be archived, and the money still counts
    Given I create a draft "Deposit" invoice for "1000" due "2030-01-15"
    And I mark the invoice "sent"
    And I mark the invoice "paid"
    When I archive the couple
    Then the archive lists "Ada & Ben"
    When I open the "Paid" invoices
    Then the list shows an invoice for "£1,000.00" marked "Paid"

  Scenario: The archive has its own page in the menu
    When I archive the couple
    And I open the archive from the menu
    Then the archive lists "Ada & Ben"

  Scenario: A couple whose invoices are void can be archived
    Given I create a draft "Deposit" invoice for "1000" due "2030-01-15"
    And I mark the invoice "void"
    When I archive the couple
    Then the archive lists "Ada & Ben"
