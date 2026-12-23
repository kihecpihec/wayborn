// Opens the receipt once per batch, only from a tab's own screen and never while an adventure is recording.
// A batch of level Coins alone needs no screen: it is in Coin history and on the adventure result.
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "expo-router";
import { useEconomy } from "../economy/EconomyProvider";
import { useRecording } from "../WalkSession";
import { grownPet } from "../pets/model";
import { buildReceipt } from "./model";

const CALM = ["/", "/activity", "/goals", "/profile", "/guild"];

export function ReceiptHost() {
  const router = useRouter();
  const path = usePathname();
  const recording = useRecording();
  const { progression, acknowledge, pets, collecting } = useEconomy();
  const receipt = buildReceipt(progression?.receipts ?? []);
  const shown = useRef(0);
  const through = receipt?.through ?? 0;
  const compact = !!receipt?.compact;
  const calm = CALM.includes(path) && !recording && !collecting;
  useEffect(() => {
    if (!through || through <= shown.current || !calm) return;
    shown.current = through;
    if (compact) void acknowledge(through);
    else router.push("/reward");
  }, [through, compact, calm, acknowledge, router]);
  // design/pets T12: a wider reach has its own screen, after any receipt.
  const grown = grownPet(pets)?.reachM ?? 0;
  const seen = useRef(0);
  useEffect(() => {
    if (!grown || grown <= seen.current || !calm || through) return;
    seen.current = grown;
    router.push("/pet-grew");
  }, [grown, calm, through, router]);
  return null;
}
