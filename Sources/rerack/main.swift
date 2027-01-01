import Foundation
import RerackCore

let result = Rerack.run(Array(CommandLine.arguments.dropFirst()))
if !result.output.isEmpty { print(result.output) }
if !result.error.isEmpty {
    FileHandle.standardError.write(Data("rerack: \(result.error)\n".utf8))
}
exit(Int32(result.code))
