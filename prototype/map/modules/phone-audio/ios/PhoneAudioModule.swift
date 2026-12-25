import AVFoundation
import ExpoModulesCore
import UIKit

/// Says what else the phone is playing, so Wayborn's music can wait. It only reads; it never changes the audio session.
public class PhoneAudioModule: Module {
  /// Between the start and the end of a call, an alarm or Siri.
  private var interrupted = false
  private var observers: [NSObjectProtocol] = []

  public func definition() -> ModuleDefinition {
    Name("PhoneAudio")

    Events("onUnplugged")

    OnCreate {
      let center = NotificationCenter.default
      let session = AVAudioSession.sharedInstance()
      self.observers = [
        center.addObserver(forName: AVAudioSession.interruptionNotification, object: session, queue: .main) { [weak self] note in
          guard let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt else {
            return
          }
          self?.interrupted = AVAudioSession.InterruptionType(rawValue: raw) == .began
        },
        center.addObserver(forName: AVAudioSession.routeChangeNotification, object: session, queue: .main) { [weak self] note in
          guard let raw = note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt,
            AVAudioSession.RouteChangeReason(rawValue: raw) == .oldDeviceUnavailable else {
            return
          }
          self?.sendEvent("onUnplugged")
        },
        // The system may end an interruption without saying so. Back in the app, nothing is held any more.
        center.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
          self?.interrupted = false
        }
      ]
    }

    OnDestroy {
      self.observers.forEach { NotificationCenter.default.removeObserver($0) }
      self.observers = []
    }

    // The number of our own players only matters on Android.
    Function("state") { (_: Int) -> String in
      if self.interrupted {
        return "call"
      }
      // Apple's hint for music like a game's: another app plays something that should be heard alone.
      return AVAudioSession.sharedInstance().secondaryAudioShouldBeSilencedHint ? "music" : "free"
    }
  }
}
