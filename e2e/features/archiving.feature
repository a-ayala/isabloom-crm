Feature: Archiving
  A client or wedding put away for good, such as a finished wedding, a
  duplicate or a test, is archived. It and everything that belongs to it
  leave every list, and it can be restored from the Archive page. Archiving
  waits until nothing is outstanding: paid invoices stay in the money totals.

  Background:
    Given the studio book is empty
    And a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"

  Scenario: An archived wedding leaves the weddings list and can be restored
    When I archive the wedding
    Then the weddings filtered by "All" don't include "Ada & Ben"
    And the archive lists "Ada & Ben wedding"
    When I restore "Ada & Ben wedding" from the archive
    Then the weddings filtered by "All" include "Ada & Ben"

  Scenario: A wedding with an outstanding invoice can't be archived
    Given I create a draft "Deposit" invoice for "1000" due "2030-01-15"
    When I try to archive the wedding
    Then I'm told "Settle this wedding's invoices before archiving: void any drafts, and mark sent ones paid or void."

  Scenario: A wedding whose invoices are paid can be archived, and the money still counts
    Given I create a draft "Deposit" invoice for "1000" due "2030-01-15"
    And I mark the invoice "sent"
    And I mark the invoice "paid"
    When I archive the wedding
    Then the archive lists "Ada & Ben wedding"
    When I open the "Paid" invoices
    Then the list shows an invoice for "£1,000.00" marked "Paid"

  Scenario: The archive has its own page in the menu
    When I archive the wedding
    And I open the archive from the menu
    Then the archive lists "Ada & Ben wedding"

  Scenario: A wedding whose invoices are void can be archived
    Given I create a draft "Deposit" invoice for "1000" due "2030-01-15"
    And I mark the invoice "void"
    When I archive the wedding
    Then the archive lists "Ada & Ben wedding"

  Scenario: An archived client takes their weddings with them
    When I archive the client
    Then the clients list doesn't include "Ada & Ben"
    And the weddings filtered by "All" don't include "Ada & Ben"
    When I restore "Ada & Ben" from the archive
    Then the clients list includes "Ada & Ben"
    And the weddings filtered by "All" include "Ada & Ben"
