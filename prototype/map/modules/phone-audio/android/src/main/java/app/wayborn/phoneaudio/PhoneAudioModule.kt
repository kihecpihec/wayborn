package app.wayborn.phoneaudio

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioAttributes
import android.media.AudioManager
import androidx.core.content.ContextCompat
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Says what else the phone is playing, so Wayborn's music can wait. It only reads; it never asks for audio focus. */
class PhoneAudioModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val audio: AudioManager
    get() = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager

  private val unplugged = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      sendEvent("onUnplugged")
    }
  }

  override fun definition() = ModuleDefinition {
    Name("PhoneAudio")

    Events("onUnplugged")

    OnCreate {
      ContextCompat.registerReceiver(context, unplugged, IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY), ContextCompat.RECEIVER_NOT_EXPORTED)
    }

    OnDestroy {
      runCatching { appContext.reactContext?.unregisterReceiver(unplugged) }
    }

    // Android doesn't say who is playing, only how many are. `ours` of them are Wayborn's own.
    Function("state") { ours: Int ->
      if (audio.mode != AudioManager.MODE_NORMAL) {
        return@Function "call"
      }
      val playing = audio.activePlaybackConfigurations.count {
        it.audioAttributes.usage == AudioAttributes.USAGE_MEDIA || it.audioAttributes.usage == AudioAttributes.USAGE_GAME
      }
      return@Function if (playing > ours) "music" else "free"
    }
  }
}
