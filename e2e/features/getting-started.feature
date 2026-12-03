Feature: Getting started
  Most work starts as an enquiry about a date, so an empty book points the
  Florist to a new job first. The job form creates the client too. A client
  who hasn't booked anything yet can be added on their own.

  Background:
    Given the studio book is empty

  Scenario: An empty dashboard starts with a job
    When I open the dashboard
    Then the dashboard's first step is "Add a job"
    And the dashboard also offers "Add a client"

  Scenario: A client can be added before they book
    When I open the dashboard
    And I choose "Add a client" on the dashboard
    Then I'm on the "Add a client" form

  Scenario: A new job asks for the client's name only when the client is new
    Given a wedding enquiry "Ada & Ben wedding" for "Ada Lovelace" on "2030-06-15" at "Kew Gardens"
    When I start a new job
    Then I'm asked for the new client's name
    When I choose "Ada Lovelace" as the client
    Then I'm not asked for a new client's name

  Scenario: A new job's title starts with the client's name
    When I start a new job
    And I type "Ada Lovelace" as the new client's name
    Then the job title says "Ada Lovelace wedding"
    When I pick "Event" as the type
    Then the job title says "Ada Lovelace event"
