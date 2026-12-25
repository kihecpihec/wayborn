// What else the phone is playing (modules/phone-audio). A browser can't say, and neither can a build without the module.
import { requireOptionalNativeModule } from "expo";
import type { Phone } from "./director";
import { playersNow } from "./speaker";

type PhoneAudio = {
  state: (ours: number) => Phone;
  addListener: (event: "onUnplugged", run: () => void) => { remove: () => void };
};
let module: PhoneAudio | null | undefined;
function phoneAudio() {
  if (module === undefined) {
    try {
      module = requireOptionalNativeModule<PhoneAudio>("PhoneAudio");
    } catch {
      module = null;
    }
  }
  return module;
}

export function phoneState(): Phone {
  try {
    return phoneAudio()?.state(playersNow()) ?? "free";
  } catch {
    return "free";
  }
}
/** The headphones came off, or another way of listening went away. */
export function onUnplugged(run: () => void): () => void {
  try {
    const listener = phoneAudio()?.addListener("onUnplugged", run);
    return () => listener?.remove();
  } catch {
    return () => undefined;
  }
}
