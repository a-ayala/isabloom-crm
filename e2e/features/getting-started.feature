Feature: Getting started
  Most couples start as an enquiry, so an empty book points me to a new
  enquiry first. A couple I already have can be added straight away.

  Background:
    Given the studio book is empty

  Scenario: An empty dashboard starts with an enquiry
    When I open the dashboard
    Then the dashboard's first step is "Add an enquiry"
    And the dashboard also offers "Add a couple you already have"

  Scenario: A couple I already have can be added from the dashboard
    When I open the dashboard
    And I choose "Add a couple you already have" on the dashboard
    Then I'm on the "A couple you already have" form

  Scenario: The Studio shows the folders and what's on the desk
    Given a couple for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    And an enquiry from "Cy & Di"
    When I open the dashboard
    Then the "Prospect" folder on the Studio holds 1
    And the "Enquiries" folder on the Studio holds 1
    And the desk shows "Cy & Di"
