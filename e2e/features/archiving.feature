Feature: Archiving
  A client or job put away for good, such as a duplicate or a test, is
  archived. It and everything that belongs to it leave every list and total,
  and it can be restored from Settings. Archiving waits until none of its
  invoices still counts, so the money totals stay true.

  Background:
    Given the studio book is empty
    And a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens" worth "4,000"

  Scenario: An archived job leaves the jobs list and can be restored
    When I archive the job
    Then the "wedding" jobs filtered by "All" don't include "Ada Lovelace"
    And Settings lists "Ada & Ben wedding" as archived
    When I restore "Ada & Ben wedding" from Settings
    Then the "wedding" jobs filtered by "All" include "Ada Lovelace"

  Scenario: A job with an invoice that still counts can't be archived
    Given I create a draft "Deposit" invoice for "1000" due "2030-01-15"
    When I try to archive the job
    Then I'm told "Void this job's invoices before archiving it."

  Scenario: A job whose invoices are void can be archived
    Given I create a draft "Deposit" invoice for "1000" due "2030-01-15"
    And I mark the invoice "void"
    When I archive the job
    Then Settings lists "Ada & Ben wedding" as archived

  Scenario: An archived client takes their jobs with them
    When I archive the client
    Then the clients list doesn't include "Ada Lovelace"
    And the "wedding" jobs filtered by "All" don't include "Ada Lovelace"
    When I restore "Ada Lovelace" from Settings
    Then the clients list includes "Ada Lovelace"
    And the "wedding" jobs filtered by "All" include "Ada Lovelace"
