import Flutter
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)
    let channel = FlutterMethodChannel(
      name: "anideck/app",
      binaryMessenger: engineBridge.applicationRegistrar.messenger()
    )
    channel.setMethodCallHandler { call, result in
      switch call.method {
      case "getBuildInfo":
        guard let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String,
              let build = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String else {
          result(FlutterError(code: "BUILD_UNAVAILABLE", message: nil, details: nil))
          return
        }
        result(["version": version, "build": build])
      case "openPublicLink":
        guard let raw = call.arguments as? String, let url = URL(string: raw),
              url.scheme == "https", let host = url.host, !host.isEmpty,
              url.user == nil, url.password == nil else {
          result(FlutterError(code: "INVALID_LINK", message: nil, details: nil))
          return
        }
        UIApplication.shared.open(url) { opened in
          result(opened ? nil : FlutterError(code: "BROWSER_UNAVAILABLE", message: nil, details: nil))
        }
      case "openFeedback":
        guard let url = URL(string: "https://github.com/Machoist/anideck/issues/new") else {
          result(FlutterError(code: "BROWSER_UNAVAILABLE", message: nil, details: nil))
          return
        }
        UIApplication.shared.open(url) { opened in
          if opened {
            result(nil)
          } else {
            result(FlutterError(code: "BROWSER_UNAVAILABLE", message: nil, details: nil))
          }
        }
      default:
        result(FlutterMethodNotImplemented)
      }
    }
  }
}
