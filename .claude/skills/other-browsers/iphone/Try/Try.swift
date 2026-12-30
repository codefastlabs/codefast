import XCTest

final class Try: XCTestCase {
  @MainActor func testPage() {
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    safari.launch()
    safari.open(URL(string: "http://localhost:4879/brand")!)

    // An example, to be replaced: a long press on the logo opens its menu, and an item copies.
    let logo = safari.webViews.links["codefastlabs home"].firstMatch
    XCTAssertTrue(logo.waitForExistence(timeout: 30))
    // The page is drawn before its scripts have started.
    sleep(3)
    logo.press(forDuration: 1.2)
    keepPicture()

    let item = safari.webViews.menuItems["Copy mark as SVG"].firstMatch
    XCTAssertTrue(item.waitForExistence(timeout: 5))
    item.tap()
    XCTAssertTrue(safari.webViews.menuItems["Copied"].firstMatch.waitForExistence(timeout: 5))
    keepPicture()
  }

  @MainActor private func keepPicture() {
    let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    picture.lifetime = .keepAlways
    add(picture)
  }
}
