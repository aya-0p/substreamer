import ExpoModulesCore
import Foundation

public class ExpoKanaReadingModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ExpoKanaReading")

    // Synchronous: a library sync calls this once per kanji string, and a promise per call
    // would cost more than the lookup.
    Function("readingOf") { (text: String) -> String? in
      KanaReading.reading(of: text)
    }
  }
}

/**
 * Hiragana reading of Japanese text, from the system dictionary behind CFStringTokenizer.
 *
 * The tokenizer only offers a ROMAJI transcription, so each kanji-bearing token is
 * transcribed and converted to hiragana. Tokens without kanji, and the text between tokens,
 * are copied through unchanged.
 */
enum KanaReading {
  /// CJK unified ideographs (plus extension A) and the iteration mark 々.
  private static func hasHan(_ text: String) -> Bool {
    text.unicodeScalars.contains {
      ($0.value >= 0x3400 && $0.value <= 0x4DBF)
        || ($0.value >= 0x4E00 && $0.value <= 0x9FFF)
        || $0.value == 0x3005
    }
  }

  /// Hepburn long-vowel macrons expanded to the kana sequence they are most often written
  /// with; the romaji cannot tell 'ou' from 'oo' or 'ei' from 'ee'.
  private static func expandMacrons(_ romaji: String) -> String {
    var out = romaji
    for (macron, plain) in [("ā", "aa"), ("ī", "ii"), ("ū", "uu"), ("ē", "ei"), ("ō", "ou"),
                            ("Ā", "aa"), ("Ī", "ii"), ("Ū", "uu"), ("Ē", "ei"), ("Ō", "ou")] {
      out = out.replacingOccurrences(of: macron, with: plain)
    }
    return out
  }

  static func reading(of text: String) -> String? {
    guard hasHan(text) else { return nil }

    let cfText = text as CFString
    let locale = CFLocaleCreate(kCFAllocatorDefault, "ja" as CFString)
    guard let tokenizer = CFStringTokenizerCreate(
      kCFAllocatorDefault,
      cfText,
      CFRangeMake(0, CFStringGetLength(cfText)),
      kCFStringTokenizerUnitWord,
      locale
    ) else { return nil }

    let source = text as NSString
    var output = ""
    var copiedUpTo = 0

    while !CFStringTokenizerAdvanceToNextToken(tokenizer).isEmpty {
      let range = CFStringTokenizerGetCurrentTokenRange(tokenizer)
      if range.location > copiedUpTo {
        output += source.substring(with: NSRange(location: copiedUpTo, length: range.location - copiedUpTo))
      }
      let token = source.substring(with: NSRange(location: range.location, length: range.length))
      copiedUpTo = range.location + range.length

      if hasHan(token),
        let transcription = CFStringTokenizerCopyCurrentTokenAttribute(
          tokenizer, kCFStringTokenizerAttributeLatinTranscription) as? String,
        let kana = expandMacrons(transcription).applyingTransform(.latinToHiragana, reverse: false)
      {
        output += kana
      } else {
        output += token
      }
    }
    if copiedUpTo < source.length {
      output += source.substring(from: copiedUpTo)
    }
    return output
  }
}
