import * as Crypto from "expo-crypto";

/** SHA-256 as lowercase hex, as the submission contract requires. Native and web (web needs HTTPS or localhost). */
export const sha256Hex = (text: string): Promise<string> =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text);
