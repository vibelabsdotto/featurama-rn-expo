package com.featurama.reactnative

import android.os.Build
import android.view.View
import android.view.Window
import android.view.WindowManager.LayoutParams
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.bridge.WritableMap
import com.facebook.react.module.annotations.ReactModule
import java.security.SecureRandom

@ReactModule(name = FeaturamaInsetsModule.NAME)
class FeaturamaInsetsModule(
    reactContext: ReactApplicationContext
) : NativeFeaturamaInsetsSpec(reactContext), LifecycleEventListener {

    companion object {
        const val NAME = "FeaturamaInsets"

        // The system leaves the window alone and still reports the keyboard height.
        // Before Android 11 it reports the height only with ADJUST_RESIZE.
        private val COMPOSER_ADJUST =
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) LayoutParams.SOFT_INPUT_ADJUST_NOTHING
            else LayoutParams.SOFT_INPUT_ADJUST_RESIZE
    }

    // Only used on the UI thread.
    private var activeComposers = 0
    private var heldWindow: Window? = null
    private var hostAdjust = 0

    init {
        reactContext.addLifecycleEventListener(this)
    }

    override fun getName(): String = NAME

    override fun getSafeAreaInsets(): WritableMap {
        val result = Arguments.createMap()
        val activity = reactApplicationContext.currentActivity
        if (activity == null) {
            result.putDouble("top", 0.0)
            result.putDouble("right", 0.0)
            result.putDouble("bottom", 0.0)
            result.putDouble("left", 0.0)
            return result
        }

        val rootView = activity.window.decorView
        val windowInsets = ViewCompat.getRootWindowInsets(rootView)
        val density = reactApplicationContext.resources.displayMetrics.density

        if (windowInsets != null) {
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars()
                    or WindowInsetsCompat.Type.displayCutout()
            )
            // Without edge-to-edge the system already keeps the content clear of its bars.
            val content = rootView.findViewById<View>(android.R.id.content)
            val location = IntArray(2)
            content.getLocationInWindow(location)
            val spaceBelow = if (content.height == 0) 0 else rootView.height - location[1] - content.height
            result.putDouble("top", (maxOf(0, insets.top - location[1]) / density).toDouble())
            result.putDouble("right", (insets.right / density).toDouble())
            result.putDouble("bottom", (maxOf(0, insets.bottom - spaceBelow) / density).toDouble())
            result.putDouble("left", (insets.left / density).toDouble())
        } else {
            result.putDouble("top", 0.0)
            result.putDouble("right", 0.0)
            result.putDouble("bottom", 0.0)
            result.putDouble("left", 0.0)
        }
        return result
    }

    override fun getRandomHex(): String {
        val bytes = ByteArray(32)
        SecureRandom().nextBytes(bytes)
        return bytes.joinToString("") { "%02x".format(it) }
    }

    override fun setComposerActive(active: Boolean) {
        UiThreadUtil.runOnUiThread {
            activeComposers += if (active) 1 else -1
            if (activeComposers == 0) releaseWindow() else holdWindow()
        }
    }

    private fun holdWindow() {
        val window = reactApplicationContext.currentActivity?.window ?: return
        if (window === heldWindow) return
        releaseWindow()
        val adjust = window.attributes.softInputMode and LayoutParams.SOFT_INPUT_MASK_ADJUST
        // The mode the system then picks for the window cannot be read, so it could not be restored.
        if (adjust == LayoutParams.SOFT_INPUT_ADJUST_UNSPECIFIED) return
        hostAdjust = adjust
        heldWindow = window
        setAdjust(window, COMPOSER_ADJUST)
    }

    private fun releaseWindow() {
        val window = heldWindow ?: return
        heldWindow = null
        val adjust = window.attributes.softInputMode and LayoutParams.SOFT_INPUT_MASK_ADJUST
        // Otherwise the host app has set its own mode in the meantime.
        if (adjust == COMPOSER_ADJUST) setAdjust(window, hostAdjust)
    }

    /** Leaves the keyboard state bits alone, the system changes them on its own. */
    private fun setAdjust(window: Window, adjust: Int) {
        val state = window.attributes.softInputMode and LayoutParams.SOFT_INPUT_MASK_ADJUST.inv()
        window.setSoftInputMode(state or adjust)
    }

    /** Holds the new window when the activity was recreated below an open composer. */
    override fun onHostResume() {
        if (activeComposers > 0) holdWindow()
    }

    override fun onHostPause() = Unit

    override fun onHostDestroy() = releaseWindow()

    override fun invalidate() {
        reactApplicationContext.removeLifecycleEventListener(this)
        UiThreadUtil.runOnUiThread { releaseWindow() }
        super.invalidate()
    }

    override fun getTypedExportedConstants(): Map<String, Any> {
        val insets = getSafeAreaInsets()
        return mapOf("initialInsets" to insets.toHashMap())
    }
}
