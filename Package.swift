// swift-tools-version: 6.0
import PackageDescription

// The extension must contain all its source for Raycast's build service.
// The standalone CLI shares that source without depending on the Raycast SDK.
let package = Package(
    name: "Rerack",
    platforms: [.macOS(.v15)],
    targets: [
        .target(name: "RerackCore", path: "raycast/swift/Sources/RerackCore"),
        .executableTarget(name: "rerack", dependencies: ["RerackCore"]),
        .testTarget(name: "RerackCoreTests", dependencies: ["RerackCore"],
                    path: "raycast/swift/Tests/RerackCoreTests")
    ]
)
