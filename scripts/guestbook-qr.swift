import CoreImage
import Foundation

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}

guard let line = readLine(),
      let url = URLComponents(string: line),
      url.host != nil,
      url.user == nil,
      url.password == nil,
      url.scheme == "https" || (url.scheme == "http" && url.host == "localhost"),
      url.path.range(of: #"^/[a-zA-Z0-9_-]{32,128}/?$"#, options: .regularExpression) != nil
else {
    fail("Introduce la URL del Guest Book por la entrada estándar.")
}

guard let filter = CIFilter(name: "CIQRCodeGenerator") else {
    fail("El generador QR de macOS no está disponible.")
}
filter.setValue(Data(line.utf8), forKey: "inputMessage")
filter.setValue("M", forKey: "inputCorrectionLevel")
guard let image = filter.outputImage else { fail("No se pudo generar el QR.") }

let extent = image.extent
let width = Int(extent.width)
let height = Int(extent.height)
let context = CIContext()
var pixels = [UInt8](repeating: 0, count: width * height * 4)
pixels.withUnsafeMutableBytes { bitmap in
    context.render(image, toBitmap: bitmap.baseAddress!, rowBytes: width * 4,
                   bounds: extent, format: .RGBA8, colorSpace: CGColorSpaceCreateDeviceRGB())
}

let border = 4
let size = width + 2 * border
var modules = ""
for y in 0..<height {
    for x in 0..<width {
        let offset = ((height - 1 - y) * width + x) * 4
        if pixels[offset] < 128 && pixels[offset + 3] > 127 {
            modules += "M\(x + border) \(y + border)h1v1h-1z"
        }
    }
}

guard !modules.isEmpty else { fail("No se pudieron leer los módulos del QR.") }

print("""
<svg xmlns="http://www.w3.org/2000/svg" width="\(size * 8)" height="\(size * 8)" viewBox="0 0 \(size) \(size)" shape-rendering="crispEdges">
  <path fill="#fff" d="M0 0h\(size)v\(size)H0z"/>
  <path fill="#000" d="\(modules)"/>
</svg>
""")
