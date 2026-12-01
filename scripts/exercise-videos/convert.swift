// Exercise video converter (2026-12-01). macOS only (AVFoundation; no ffmpeg needed).
// Crops the 1920×1080 source to the centre square, scales to <side>, writes H.264 MP4 at <bitrate>, plus a JPEG poster
// (the first frame) next to it. Build: swiftc -O convert.swift -o /tmp/exercise-convert
// Usage: exercise-convert <src.mp4> <dst.mp4> <dst.jpg> <side> <bitrate>
import AVFoundation
import CoreImage
import ImageIO
import UniformTypeIdentifiers
let args = CommandLine.arguments
let src = URL(fileURLWithPath: args[1]), dst = URL(fileURLWithPath: args[2]), posterURL = URL(fileURLWithPath: args[3])
let side = Int(args[4])!, bitrate = Int(args[5])!
let asset = AVURLAsset(url: src)
let track = asset.tracks(withMediaType: .video)[0]
let n = track.naturalSize, crop = min(n.width, n.height), scale = CGFloat(side) / crop
let comp = AVMutableVideoComposition()
comp.renderSize = CGSize(width: side, height: side); comp.frameDuration = CMTime(value: 1, timescale: 30)
let ins = AVMutableVideoCompositionInstruction(); ins.timeRange = CMTimeRange(start: .zero, duration: asset.duration)
let layer = AVMutableVideoCompositionLayerInstruction(assetTrack: track)
layer.setTransform(CGAffineTransform(translationX: -(n.width - crop) / 2, y: -(n.height - crop) / 2).concatenating(CGAffineTransform(scaleX: scale, y: scale)), at: .zero)
ins.layerInstructions = [layer]; comp.instructions = [ins]
let reader = try! AVAssetReader(asset: asset)
let out = AVAssetReaderVideoCompositionOutput(videoTracks: [track], videoSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
out.videoComposition = comp; reader.add(out)
try? FileManager.default.removeItem(at: dst)
let writer = try! AVAssetWriter(outputURL: dst, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: side, AVVideoHeightKey: side,
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: bitrate, AVVideoProfileLevelKey: AVVideoProfileLevelH264MainAutoLevel, AVVideoMaxKeyFrameIntervalKey: 60]])
input.expectsMediaDataInRealTime = false; writer.add(input)
reader.startReading(); writer.startWriting(); writer.startSession(atSourceTime: .zero)
let q = DispatchQueue(label: "w"); let done = DispatchSemaphore(value: 0)
input.requestMediaDataWhenReady(on: q) {
  while input.isReadyForMoreMediaData {
    if let buf = out.copyNextSampleBuffer() { input.append(buf) } else { input.markAsFinished(); writer.finishWriting { done.signal() }; return }
  }
}
done.wait()
guard writer.status == .completed else { print("fail", writer.error?.localizedDescription ?? ""); exit(1) }
// Poster: first frame of the finished square video.
let gen = AVAssetImageGenerator(asset: AVURLAsset(url: dst)); gen.appliesPreferredTrackTransform = true
let image = try! gen.copyCGImage(at: .zero, actualTime: nil)
let dest = CGImageDestinationCreateWithURL(posterURL as CFURL, UTType.jpeg.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, image, [kCGImageDestinationLossyCompressionQuality: 0.72] as CFDictionary)
CGImageDestinationFinalize(dest)
print("ok", (try! FileManager.default.attributesOfItem(atPath: dst.path)[.size] as! Int) / 1024, "KB")
