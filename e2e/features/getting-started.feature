Feature: Getting started
  Most weddings start as an enquiry, so an empty book points me to a new
  enquiry first. A wedding I already have can be added straight away.

  Background:
    Given the studio book is empty

  Scenario: An empty dashboard starts with an enquiry
    When I open the dashboard
    Then the dashboard's first step is "Add an enquiry"
    And the dashboard also offers "Add a wedding"

  Scenario: A wedding I already have can be added from the dashboard
    When I open the dashboard
    And I choose "Add a wedding" on the dashboard
    Then I'm on the "A wedding you already have" form

  Scenario: The Studio shows the folders and what's on the desk
    Given a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"
    And an enquiry from "Cy & Di"
    When I open the dashboard
    Then the "Consultations" folder on the Studio holds 1
    And the "Enquiries" folder on the Studio holds 1
    And the desk shows "Cy & Di wedding"
