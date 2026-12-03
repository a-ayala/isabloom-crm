Feature: One-off orders are taken and invoiced without a pipeline
  A bouquet or a sympathy wreath is booked as soon as it is taken. It has no
  stages to move through: it is upcoming until its date, then done.

  Background:
    Given the studio book is empty

  Scenario: A one-off order has no pipeline and is invoiced for its value
    Given a one-off order "Sympathy wreath" for "Mary Shelley" on "2030-04-10" worth "85"
    Then the job shows "No pipeline"
    And the suggested invoice is a "One-off" for "85.00"
    And the calendar shows "Sympathy wreath" on "2030-04-10"
    And the "order" jobs filtered by "Upcoming" include "Mary Shelley"
    And the "order" jobs filtered by "Done" don't include "Mary Shelley"

  Scenario: A one-off order is done once its date has passed
    Given a one-off order "Birthday bouquet" for "Mary Shelley" on "2020-04-10" worth "45"
    Then the "order" jobs filtered by "Done" include "Mary Shelley"
    And the "order" jobs filtered by "Upcoming" don't include "Mary Shelley"
