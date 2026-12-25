import AppKit

let width = 640, height = 390
let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: width, pixelsHigh: height,
                              bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true,
                              isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
let context = NSGraphicsContext(bitmapImageRep: bitmap)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = context
func color(_ hex: Int) -> NSColor {
    return NSColor(srgbRed: CGFloat(hex >> 16)/255, green: CGFloat((hex >> 8)&255)/255,
                   blue: CGFloat(hex&255)/255, alpha: 1)
}
func text(_ s: String, top: CGFloat, font: NSFont, ink: Int) {
    let attrs: [NSAttributedString.Key: Any] = [.font: font, .foregroundColor: color(ink)]
    let size = (s as NSString).size(withAttributes: attrs)
    (s as NSString).draw(at: NSPoint(x: round(320-size.width/2), y: round(390-top-size.height)), withAttributes: attrs)
}
color(0xfff9ea).setFill()
NSRect(x: 0, y: 0, width: 640, height: 390).fill()
text("日序  ·  RiXu", top: 30, font: NSFont(name: "KaitiSC-Bold", size: 35) ?? .systemFont(ofSize: 31, weight: .bold), ink: 0x201e3d)
text("将 RiXu 拖入「应用程序」文件夹", top: 83, font: .systemFont(ofSize: 16, weight: .medium), ink: 0x55516b)
let arrow = NSBezierPath()
arrow.move(to: NSPoint(x: 270,y: 198))
arrow.curve(to: NSPoint(x: 368,y: 198), controlPoint1: NSPoint(x: 301,y: 210), controlPoint2: NSPoint(x: 332,y: 210))
arrow.move(to: NSPoint(x: 354,y: 215))
arrow.line(to: NSPoint(x: 370,y: 198))
arrow.line(to: NSPoint(x: 348,y: 191))
arrow.lineWidth = 4
arrow.lineJoinStyle = .round
arrow.lineCapStyle = .round
color(0xff6d2e).setStroke()
arrow.stroke()
for i in 0..<27 {
    let box = NSRect(x: 133+i*14, y: 47, width: 10, height: 10)
    let ink = [0xffad30,0x3055ed,0xf04937]
    color([3,4,9,13,14,15,18,22,25].contains(i) ? ink[i%3] : 0xebe4d4).setFill()
    NSBezierPath(roundedRect: box, xRadius: 2.5, yRadius: 2.5).fill()
}
NSGraphicsContext.restoreGraphicsState()
try bitmap.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))

