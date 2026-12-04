Feature: Invoices carry the money for each couple
  A couple is invoiced with my own wedding invoice, which carries the total
  with the deposit and the balance, each marked paid as it comes in. Or through
  Stripe: a deposit I type, then the final balance, which is the proposal's
  total less everything already invoiced, and any extras after that. Stripe is
  a stand-in for now, so a sent Stripe invoice offers to simulate the payment.
  A sent invoice is unpaid, and overdue once its due date has passed.

  Background:
    Given the studio book is empty
    And a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    And the couple's proposal is started
    And I add a section "Flowers" with options:
      | price |
      | 4000  |
    And the proposal is saved

  Scenario: A wedding invoice is filled in from the proposal
    Then a new invoice offers a wedding invoice of "4000.00" with a deposit of "400.00"

  Scenario: A wedding invoice's deposit and balance are marked paid separately
    When I create a draft wedding invoice for "4000" with a deposit of "1000" due "2030-01-31" and the balance due "2030-05-15"
    Then the couple's invoice for "£4,000.00" is "Draft"
    When I mark the invoice "marked sent"
    Then the couple's invoice for "£4,000.00" is "Unpaid"
    And the invoice's "Deposit" shows "Due 31 Jan 2030"
    And the printed invoice shows "£1,000.00" due now
    When I mark the invoice "deposit paid"
    Then the couple's invoice for "£4,000.00" is "Deposit paid"
    And the couple's "Paid" is "£1,000.00"
    And the printed invoice shows "£3,000.00" due now
    When I mark the invoice "balance paid"
    Then the couple's invoice for "£4,000.00" is "Paid"
    And the invoice's "Balance" is marked paid
    And the couple's "Paid" is "£4,000.00"
    And the suggested invoice is a "Extra" with no amount filled in

  Scenario: A wedding invoice's PDF is made from its print page and kept with it
    When I create a draft wedding invoice for "4000" with a deposit of "1000" due "2030-01-31" and the balance due "2030-05-15"
    And I make the invoice PDF
    Then the invoice has one PDF named "Ada & Ben invoice INV-1001.pdf"
    When I make the invoice PDF
    Then the invoice has one PDF named "Ada & Ben invoice INV-1001.pdf"

  Scenario: A wedding invoice whose deposit is late is overdue
    When I create a draft wedding invoice for "4000" with a deposit of "1000" due "2020-01-31" and the balance due "2030-05-15"
    And I mark the invoice "marked sent"
    Then the couple's invoice for "£4,000.00" is "Overdue"

  Scenario: A deposit is sent through Stripe and paid, and the couple stays where I filed them
    Then the suggested invoice is a "Deposit" with no amount filled in
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    Then the couple's invoice for "£400.00" is "Draft"
    When I mark the invoice "sent"
    Then the couple's invoice for "£400.00" is "Unpaid"
    And the couple's invoice for "£400.00" shows "(stand-in)"
    When I mark the invoice "paid through Stripe"
    Then the couple's invoice for "£400.00" is "Paid"
    And the couple is filed in "Prospect"
    And the couple's "Paid" is "£400.00"
    And the suggested invoice is a "Final balance" for "3600.00"

  Scenario: A payment made another way is recorded by hand
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    And I mark the invoice "sent"
    And I mark the invoice "paid"
    Then the couple's invoice for "£400.00" is "Paid"

  Scenario: An unpaid invoice past its due date is overdue
    When I create a draft "Deposit" invoice for "400" due "2020-01-31"
    And I mark the invoice "sent"
    Then the couple's invoice for "£400.00" is "Overdue"
    When I open the "Unpaid" invoices
    Then the list shows an invoice for "£400.00" marked "Overdue"
    And the list shows "Ada & Ben"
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
    Then the couple's invoice for "£400.00" is "Void"
    And the couple's "Invoiced" is "£0.00"

  Scenario: The final balance takes off every invoice except voided ones
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    And I create a draft "Deposit" invoice for "300" due "2030-02-28"
    And I create a draft "Deposit" invoice for "250" due "2030-03-31"
    And I mark the invoice for "£250.00" "void"
    Then the couple's invoice for "£250.00" is "Void"
    And the suggested invoice is a "Final balance" for "3300.00"

  Scenario: A proposal that grows after the final balance shows what is unbilled
    When I create a draft "Deposit" invoice for "400" due "2030-01-31"
    And I create a draft "Final balance" invoice for "3600" due "2030-05-15"
    And I open the proposal
    And I add a fee "Late extras" of "200"
    Then the proposal total is "£4,200.00"
    And the couple's "Still to invoice" is "£200.00"
    And the suggested invoice is a "Extra" for "200.00"
