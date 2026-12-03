Feature: Time off is blocked out on the calendar
  The Florist blocks out days such as a holiday, to plan around them. Work can
  still be booked on those days, as a freelancer may cover it.

  Background:
    Given the studio book is empty

  Scenario: Blocked-out days show on the calendar beside any work
    Given an event "Wreath workshop" for "The Copper Kettle" on "2030-08-12"
    When I block out "2030-08-10" to "2030-08-16" as "Cornwall"
    Then "2030-08-10" is blocked out
    And "2030-08-16" is blocked out
    And "2030-08-17" is not blocked out
    And the calendar shows "Cornwall" on "2030-08-12"
    And the calendar shows "Wreath workshop" on "2030-08-12"

  Scenario: Time off can be removed
    When I block out "2030-08-10" to "2030-08-16" as "Cornwall"
    And I remove the time off "Cornwall"
    Then "2030-08-12" is not blocked out

  Scenario: Time off can't end before it starts
    When I try to block out "2030-08-16" to "2030-08-10" as "Cornwall"
    Then I'm told "Time off must end on or after its first day."
