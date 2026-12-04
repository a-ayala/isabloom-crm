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

  Scenario: Photos are filed in albums, and the rest sit outside them
    When I make the album "Buttonholes"
    And I add the photo "blush-peony_bouquet.jpg" to the album "Buttonholes"
    And I add the photos "meadow-arch.png" and "blush-peony_bouquet.jpg" to the gallery
    Then the album "Buttonholes" holds 1 photo
    And the gallery shows 2 photos outside the albums
    When I move the photo "Meadow arch" to the album "Buttonholes"
    Then the album "Buttonholes" holds 2 photos

  Scenario: Taking an album away keeps its photos in the gallery
    When I make the album "Ceremonies"
    And I add the photo "meadow-arch.png" to the album "Ceremonies"
    And I open the album "Ceremonies"
    And I take the album away
    Then the gallery shows no albums
    And the gallery shows only the photo "Meadow arch"
