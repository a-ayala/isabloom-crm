Feature: My photos are kept in the gallery, named and tagged
  I add my own photos to the gallery, give each a name and tags saying what
  it shows, and find them again by tag or by name, to use on proposals.

  Background:
    Given the studio book is empty

  Scenario: Photos are named from their files, then renamed and tagged
    When I add the photos "blush-peony_bouquet.jpg" and "meadow-arch.png" to the gallery
    Then the gallery shows the photos "Meadow arch" and "Blush peony bouquet"
    When I name the photo "Blush peony bouquet" "Peony bridal bouquet" with the tags "Bouquet, peony"
    And I tag the photo "Meadow arch" "ceremony"
    And I pick the tag "peony"
    Then the gallery shows only the photo "Peony bridal bouquet"
    When I look in the gallery for "arch"
    Then the gallery shows only the photo "Meadow arch"

  Scenario: A photo can be taken out of the gallery
    When I add the photos "blush-peony_bouquet.jpg" and "meadow-arch.png" to the gallery
    And I take the photo "Meadow arch" out of the gallery
    Then the gallery shows only the photo "Blush peony bouquet"
