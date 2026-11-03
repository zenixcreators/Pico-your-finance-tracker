/**
 * OCR boundary for image imports.
 *
 * The native implementation is intentionally kept behind this small adapter so
 * the import pipeline never has to know which OCR provider is used. The app
 * must be built with @infinitered/react-native-mlkit-text-recognition for image scanning
 * to be available on device.
 */
export type OcrResult = { text: string };

type NativeTextRecognition = {
  recognizeText: (uri: string) => Promise<{ text?: string }>;
};

export async function recognizeImageText(uri: string): Promise<OcrResult> {
  if (!uri) throw new Error("The selected image has no readable URI.");

  let recognizer: NativeTextRecognition;
  try {
    // Optional at bundle time: Expo web/Jest can still load the import utilities.
    // Native builds must include the ML Kit package and be rebuilt.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const module = require("@infinitered/react-native-mlkit-text-recognition");
    recognizer = module.default || module;
  } catch {
    throw new Error(
      "On-device OCR is not available in this build. Install @infinitered/react-native-mlkit-text-recognition and rebuild the native app."
    );
  }

  const result = await recognizer.recognizeText(uri);
  const text = String(result?.text || "").trim();
  if (!text) throw new Error("No readable text was found in this image.");
  return { text };
}
