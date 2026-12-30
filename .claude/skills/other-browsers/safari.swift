// Opens a page in the engine of the installed Safari and runs steps on it with real mouse and key events, away from the
// screen and with a clipboard of its own: `safari <address> < steps.json`. SKILL.md lists the steps.
import AppKit
import WebKit

let realBoard = NSPasteboard.general
let realCount = realBoard.changeCount
let ownBoard = NSPasteboard.withUniqueName()

func replace(_ name: String, with block: Any) {
  method_setImplementation(
    class_getClassMethod(NSPasteboard.self, NSSelectorFromString(name))!, imp_implementationWithBlock(block))
}
let named: @convention(block) (AnyObject, AnyObject) -> NSPasteboard = { _, _ in ownBoard }
let general: @convention(block) (AnyObject) -> NSPasteboard = { _ in ownBoard }
replace("pasteboardWithName:", with: named)
replace("generalPasteboard", with: general)

final class Page: WKWebView {
  // The browser's own menu would hold the program until someone closes it.
  override func willOpenMenu(_ menu: NSMenu, with event: NSEvent) {
    print("the browser's own menu opened")
    menu.removeAllItems()
  }
}

func fail(_ reason: String) -> Never {
  print("failed: \(reason)")
  exit(1)
}

guard CommandLine.arguments.count == 2, let address = URL(string: CommandLine.arguments[1]),
  let steps = try? JSONSerialization.jsonObject(with: FileHandle.standardInput.readDataToEndOfFile()) as? [[String: Any]]
else { fail("safari <address> < steps.json") }

NSApplication.shared.setActivationPolicy(.accessory)
let size = NSSize(width: 1280, height: 800)
let window = NSWindow(
  contentRect: NSRect(origin: NSPoint(x: -4000, y: 0), size: size), styleMask: [.titled], backing: .buffered,
  defer: false)
let web = Page(frame: NSRect(origin: .zero, size: size))
// A page in a window that nobody sees counts as hidden, and WebKit stops it.
web.setValue(false, forKey: "windowOcclusionDetectionEnabled")
window.contentView = web
window.orderFrontRegardless()
window.makeFirstResponder(web)

func wait(_ seconds: Double) { RunLoop.main.run(until: Date(timeIntervalSinceNow: seconds)) }

func run(_ body: String) -> Any? {
  var answer: Result<Any, Error>?
  web.callAsyncJavaScript(body, arguments: [:], in: nil, in: .page) { answer = $0 }
  while answer == nil { wait(0.02) }
  switch answer! {
  case .success(let value): return value
  case .failure(let error): fail("\(body): \(error)")
  }
}

func press(_ element: String, right: Bool) {
  let find = "const box = (\(element))?.getBoundingClientRect(); return box && [box.x + box.width / 2, box.y + box.height / 2]"
  guard let at = run(find) as? [Double] else { fail("nothing to press: \(element)") }
  // A script counts as a press for a second, and this press must owe nothing to the one above.
  wait(1.2)
  func event(_ type: NSEvent.EventType) -> NSEvent {
    NSEvent.mouseEvent(
      with: type, location: NSPoint(x: at[0], y: size.height - at[1]), modifierFlags: [],
      timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil, eventNumber: 0,
      clickCount: 1, pressure: 1)!
  }
  web.mouseMoved(with: event(.mouseMoved))
  wait(0.3)
  right ? web.rightMouseDown(with: event(.rightMouseDown)) : web.mouseDown(with: event(.leftMouseDown))
  wait(0.1)
  right ? web.rightMouseUp(with: event(.rightMouseUp)) : web.mouseUp(with: event(.leftMouseUp))
}

let keys: [String: (UInt16, String)] = [
  "ArrowDown": (125, "\u{F701}"), "ArrowLeft": (123, "\u{F702}"), "ArrowRight": (124, "\u{F703}"),
  "ArrowUp": (126, "\u{F700}"), "Enter": (36, "\r"), "Escape": (53, "\u{1B}"), "Space": (49, " "), "Tab": (48, "\t"),
]

func type(_ name: String) {
  guard let (code, characters) = keys[name] else { fail("no key \(name): \(keys.keys.sorted())") }
  for kind in [NSEvent.EventType.keyDown, .keyUp] {
    let event = NSEvent.keyEvent(
      with: kind, location: .zero, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime,
      windowNumber: window.windowNumber, context: nil, characters: characters, charactersIgnoringModifiers: characters,
      isARepeat: false, keyCode: code)!
    kind == .keyDown ? web.keyDown(with: event) : web.keyUp(with: event)
    wait(0.05)
  }
}

func open(dark: Bool) {
  window.appearance = NSAppearance(named: dark ? .darkAqua : .aqua)
  web.load(URLRequest(url: address))
  repeat { wait(0.1) } while web.isLoading
  wait(1.5)
}

open(dark: false)
for step in steps {
  if let element = step["press"] as? String {
    press(element, right: step["button"] as? String == "right")
    wait(0.6)
  } else if let name = step["key"] as? String {
    type(name)
    wait(0.4)
  } else if let expression = step["read"] as? String {
    print("\(expression) → \(run("return \(expression)") ?? "nothing")")
  } else if let file = step["clipboard"] as? String {
    let copied = ownBoard.string(forType: .string)
    print("the clipboard holds \(file): \(copied != nil && copied == (try? String(contentsOfFile: file, encoding: .utf8)))")
    ownBoard.clearContents()
  } else if let seconds = step["wait"] as? Double {
    wait(seconds)
  } else if let dark = step["dark"] as? Bool {
    open(dark: dark)
  } else {
    fail("no such step: \(step)")
  }
}
print("the real clipboard is untouched: \(realBoard.changeCount == realCount)")
