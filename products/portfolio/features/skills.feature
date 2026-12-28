@portfolio @skills
Feature: Portfolio Skills Section
  As a visitor
  I want to view the skills section
  So that I can explore the technologies Gulshan works with

  Background: Navigate to Skills section
    When I navigate to the Skills section

  Scenario: Skills section is visible with correct heading
    Then the Skills section should be visible
    And the Skills section heading should be "Skills"

  Scenario: Skills section has all expected category tabs
    Then the skills category tabs should contain all expected categories

  Scenario: Skills section has 6 category tabs
    Then there should be 6 skill category tabs

  Scenario: Default category shows skill tags
    Then the skill tags should be displayed

  Scenario Outline: Clicking a skill category shows relevant tags
    When I click the "<category>" skills category
    Then the skill tags should be displayed

    Examples:
      | category             |
      | AI & Modern Testing  |
      | Programming Language |
      | Automation           |
      | API Testing          |
      | Performance Testing  |
      | Tools                |

  Scenario: Programming Language category includes Java
    When I click the "Programming Language" skills category
    Then the skill tags should include "Java"

  Scenario: Automation category includes Playwright
    When I click the "Automation" skills category
    Then the skill tags should include "Playwright"
