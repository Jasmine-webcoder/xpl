package app.xplife.habits;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // XP Life's own plugins (registered before the app starts)
        registerPlugin(LiveTimerPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
