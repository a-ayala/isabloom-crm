Feature: Invoices are tracked by hand and show what is unpaid
  Invoices are sent through Stripe and marked paid in the CRM. A sent invoice
  is unpaid, and overdue once its due date has passed. The figures are a
  rough guide; Stripe holds the exact record.

  Background:
    Given the studio book is empty
    And a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens"
    And the job's proposal is started
    And I add a section "Flowers" with options:
      | option      | price |
      | Everything  | 4000  |
    And I set the proposal status to "Accepted"

  Scenario: A wedding is invoiced as a deposit, then the final balance
    Then the suggested invoice is a "Deposit" with no amount filled in
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    Then the job's invoice for "£400.00" is "Draft"
    When I mark the invoice "sent"
    Then the job's invoice for "£400.00" is "Unpaid"
    When I mark the invoice "paid"
    Then the job's invoice for "£400.00" is "Paid"
    And the job's "Paid" is "£400.00"
    And the suggested invoice is a "Final balance" for "3600.00"

  Scenario: An unpaid invoice past its due date is overdue
    When I create a draft "Deposit" invoice for "400" due "2020-01-31"
    And I mark the invoice "sent"
    Then the job's invoice for "£400.00" is "Overdue"
    When I open the "Unpaid" invoices
    Then the list shows an invoice for "£400.00" marked "Overdue"
    When I open the "Overdue" invoices
    Then the list shows an invoice for "£400.00" marked "Overdue"
    When I open the "Paid" invoices
    Then the list is empty

  Scenario: The dashboard totals what is unpaid
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    And I mark the invoice "sent"
    And I open the dashboard
    Then the dashboard's "Unpaid" is "£400"

  Scenario: A voided invoice counts for nothing
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    And I mark the invoice "void"
    Then the job's invoice for "£400.00" is "Void"
    And the job's "Invoiced" is "£0.00"

  Scenario: The final balance takes off every deposit except voided ones
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    And I create a draft "Deposit" invoice for "300" due "2030-02-28"
    And I create a draft "Deposit" invoice for "250" due "2030-03-31"
    And I mark the invoice for "£250.00" "void"
    Then the job's invoice for "£250.00" is "Void"
    And the suggested invoice is a "Final balance" for "3300.00"

  Scenario: A contract's invoices are listed with the contract
    Given a contract "Bar flowers" for "The Copper Kettle" starting "2020-03-05" every "1 week" at "50" per visit
    And I move the job to "Active"
    And I save the contract terms with:
      | field | value      |
      | Ends  | 2020-03-31 |
    When I draft the invoice for "Visits in 2020-03"
    And I open the "All" invoices
    Then the list shows an invoice for "£200.00" marked "Draft"
    And the list shows "The Copper Kettle · Contract: Bar flowers"
