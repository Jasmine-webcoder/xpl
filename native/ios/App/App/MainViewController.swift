// The app's main screen (Main.storyboard). Same as Capacitor's, plus XP Life's own plugins.
import UIKit
import Capacitor

class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(LiveTimerPlugin())
    }
}
