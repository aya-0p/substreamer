package expo.modules.kanareading

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Android has no system dictionary that gives a Japanese reading for kanji, so this always
 * answers null. Stubbed so the JS surface is identical on both platforms and callers need no
 * platform checks.
 */
class ExpoKanaReadingModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ExpoKanaReading")

    Function("readingOf") { _: String -> null as String? }
  }
}
