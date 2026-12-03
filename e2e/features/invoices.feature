Feature: Invoices carry the money for each wedding
  A wedding is invoiced as a deposit I type, then the final balance, which is
  the proposal's total less everything already invoiced, and any extras after
  that. Invoices are sent through Stripe, which is a stand-in for now, so a
  sent invoice offers to simulate the payment. A sent invoice is unpaid, and
  overdue once its due date has passed.

  Background:
    Given the studio book is empty
    And a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    And the wedding's proposal is started
    And I add a section "Flowers" with options:
      | option     | price |
      | Everything | 4000  |
    And the proposal is saved

  Scenario: A deposit is sent through Stripe, paid, and the wedding offered a move to Booked
    Then the suggested invoice is a "Deposit" with no amount filled in
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    Then the wedding's invoice for "£400.00" is "Draft"
    When I mark the invoice "sent"
    Then the wedding's invoice for "£400.00" is "Unpaid"
    And the wedding's invoice for "£400.00" shows "(stand-in)"
    When I mark the invoice "paid through Stripe"
    Then I'm asked "Move to Booked?"
    When I answer "Yes, move it"
    Then the wedding is at the "Booked" stage
    And the wedding's invoice for "£400.00" is "Paid"
    And the wedding's "Paid" is "£400.00"
    And the suggested invoice is a "Final balance" for "3600.00"

  Scenario: A payment made another way is recorded by hand
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    And I mark the invoice "sent"
    And I mark the invoice "paid"
    Then the wedding's invoice for "£400.00" is "Paid"

  Scenario: An unpaid invoice past its due date is overdue
    When I create a draft "Deposit" invoice for "400" due "2020-01-31"
    And I mark the invoice "sent"
    Then the wedding's invoice for "£400.00" is "Overdue"
    When I open the "Unpaid" invoices
    Then the list shows an invoice for "£400.00" marked "Overdue"
    And the list shows "Ada & Ben wedding"
    When I open the "Overdue" invoices
    Then the list shows an invoice for "£400.00" marked "Overdue"
    When I open the "Paid" invoices
    Then the list is empty

  Scenario: The dashboard totals what is outstanding and what is still to invoice
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    And I mark the invoice "sent"
    And I open the dashboard
    Then the dashboard's "Outstanding" is "£400"
    And the dashboard's "Expected" is "£3,600"

  Scenario: A voided invoice counts for nothing
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    And I mark the invoice "void"
    Then the wedding's invoice for "£400.00" is "Void"
    And the wedding's "Invoiced" is "£0.00"

  Scenario: The final balance takes off every invoice except voided ones
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    And I create a draft "Deposit" invoice for "300" due "2030-02-28"
    And I create a draft "Deposit" invoice for "250" due "2030-03-31"
    And I mark the invoice for "£250.00" "void"
    Then the wedding's invoice for "£250.00" is "Void"
    And the suggested invoice is a "Final balance" for "3300.00"

  Scenario: A proposal that grows after the final balance shows what is unbilled
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    And I create a draft "Final balance" invoice for "3600" due "2030-05-15"
    And I open the proposal
    And I add a fee "Late extras" of "200"
    Then the proposal total is "£4,200.00"
    And the wedding's "Unbilled" is "£200.00"
    And the suggested invoice is a "Extra" for "200.00"
