// Simulator screenshots only. Uses Apple Vision OCR to help review real screenshots.
// It does not assert translation accuracy; a reviewer must compare the UI and copy.
import Foundation
import Vision
import ImageIO

let args = CommandLine.arguments
guard args.count == 2 else { fatalError("Usage: swift review-capture.swift <raw folder>") }
let root = URL(fileURLWithPath: args[1], isDirectory: true)
let fm = FileManager.default
let folders = try fm.contentsOfDirectory(at: root, includingPropertiesForKeys: [.isDirectoryKey]).filter {
    (try? $0.resourceValues(forKeys: [.isDirectoryKey]).isDirectory) == true
}.sorted { $0.lastPathComponent < $1.lastPathComponent }
let langMap = ["es":"es-ES","fr":"fr-FR","de":"de-DE","pt":"pt-BR","it":"it-IT","ja":"ja-JP","ko":"ko-KR","zh-Hant":"zh-Hant","zh-Hans":"zh-Hans","nl":"nl-NL","sv":"sv-SE","nb":"nb-NO","da":"da-DK","fi":"fi-FI","pl":"pl-PL","tr":"tr-TR","ar":"ar-SA","cs":"cs-CZ","he":"he-IL","ro":"ro-RO","el":"el-GR","hu":"hu-HU","th":"th-TH","vi":"vi-VN","id":"id-ID","ms":"ms-MY","hi":"hi-IN","uk":"uk-UA"]
let bad = ["capture transition","not a store screen","unmatched route","something went wrong","a problem occurred","open up app","could not connect to development server","render error","expo go","opening project"]
var out: [[String: Any]] = []
for folder in folders {
    let locale = folder.lastPathComponent
    for file in try fm.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil).filter({$0.pathExtension=="png"}).sorted(by: {$0.lastPathComponent < $1.lastPathComponent}) {
        let request = VNRecognizeTextRequest()
        request.recognitionLevel = .accurate
        request.usesLanguageCorrection = true
        let available = try request.supportedRecognitionLanguages()
        let lang = langMap[locale] ?? locale
        let supported = available.contains(lang)
        if supported { request.recognitionLanguages = [lang,"en-US"].filter { available.contains($0) } }
        else { request.automaticallyDetectsLanguage = true }
        let handler = VNImageRequestHandler(url:file,options:[:])
        try handler.perform([request])
        let observations = request.results ?? []
        let lines = observations.compactMap { $0.topCandidates(1).first?.string }
        let joined = lines.joined(separator:" ").lowercased()
        let flags = bad.filter { joined.contains($0) }
        let source = CGImageSourceCreateWithURL(file as CFURL,nil)
        let props = source.flatMap { CGImageSourceCopyPropertiesAtIndex($0,0,nil) as? [CFString:Any] } ?? [:]
        out.append(["locale":locale,"file":file.lastPathComponent,"nativeWidth":props[kCGImagePropertyPixelWidth] ?? 0,"nativeHeight":props[kCGImagePropertyPixelHeight] ?? 0,"preferredOcrSupported":supported,"lines":lines,"flags":flags,"needsReview":flags.count>0 || lines.count<4])
    }
}
let data = try JSONSerialization.data(withJSONObject:out,options:[.prettyPrinted,.sortedKeys,.withoutEscapingSlashes])
FileHandle.standardOutput.write(data)
