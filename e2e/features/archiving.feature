Feature: Archiving
  A client, contract or job put away for good, such as finished work, a
  duplicate or a test, is archived. It and everything that belongs to it leave
  every list, and it can be restored from the Archive page. Archiving waits
  until nothing is outstanding: paid invoices stay in the money totals.

  Background:
    Given the studio book is empty
    And a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens"

  Scenario: An archived job leaves the jobs list and can be restored
    When I archive the job
    Then the "wedding" jobs filtered by "All" don't include "Ada Lovelace"
    And the archive lists "Ada & Ben wedding"
    When I restore "Ada & Ben wedding" from the archive
    Then the "wedding" jobs filtered by "All" include "Ada Lovelace"

  Scenario: A job with an outstanding invoice can't be archived
    Given I create a draft "Deposit" invoice for "1000" due "2030-01-15"
    When I try to archive the job
    Then I'm told "Settle this job's invoices before archiving: void any drafts, and mark sent ones paid or void."

  Scenario: A job whose invoices are paid can be archived, and the money still counts
    Given I create a draft "Deposit" invoice for "1000" due "2030-01-15"
    And I mark the invoice "sent"
    And I mark the invoice "paid"
    When I archive the job
    Then the archive lists "Ada & Ben wedding"
    When I open the "Paid" invoices
    Then the list shows an invoice for "£1,000.00" marked "Paid"
    And the list shows "Archived"

  Scenario: The archive has its own page in the menu
    When I archive the job
    And I open the archive from the menu
    Then the archive lists "Ada & Ben wedding"

  Scenario: A job whose invoices are void can be archived
    Given I create a draft "Deposit" invoice for "1000" due "2030-01-15"
    And I mark the invoice "void"
    When I archive the job
    Then the archive lists "Ada & Ben wedding"

  Scenario: An archived client takes their jobs with them
    When I archive the client
    Then the clients list doesn't include "Ada Lovelace"
    And the "wedding" jobs filtered by "All" don't include "Ada Lovelace"
    When I restore "Ada Lovelace" from the archive
    Then the clients list includes "Ada Lovelace"
    And the "wedding" jobs filtered by "All" include "Ada Lovelace"
