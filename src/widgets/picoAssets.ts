export type PicoMood =
  | "happy"
  | "satisfied"
  | "calm"
  | "worried"
  | "surprised"
  | "exhausted"
  | "proud"
  | "celebrating"
  | "curious"
  | "confused";

const MOOD_TO_ASSET: Record<PicoMood, string> = {
  happy: "pico_happy",
  satisfied: "pico_satisfied",
  calm: "pico_calm",
  worried: "pico_worried",
  surprised: "pico_surprised",
  exhausted: "pico_exhausted",
  proud: "pico_proud",
  celebrating: "pico_celebrating",
  curious: "pico_curious",
  confused: "pico_confused",
};

export function resolvePicoAsset(mood: string): string {
  if (mood && mood in MOOD_TO_ASSET) {
    return MOOD_TO_ASSET[mood as PicoMood];
  }
  return MOOD_TO_ASSET.happy;
}
