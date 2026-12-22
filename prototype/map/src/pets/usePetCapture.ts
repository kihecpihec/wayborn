// One capture from the question to its receipt (PET_CAPTURE). The server decides; a request whose answer went missing
// is asked for again under the same key before anything new is offered, so it can never be used twice.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { randomUUID } from "expo-crypto";
import { useAccountId } from "../AccountContext";
import type { TerritoryCell } from "../contracts/expedition";
import { useEconomy } from "../economy/EconomyProvider";
import { useSync } from "../SyncProvider";
import { haptics } from "../ui/haptics";
import { petApi } from "./api";
import { capturesLeft, previewCapture, sheetState, type CapturePreview, type PetFix, type SheetState } from "./model";
import type { CaptureReceipt } from "./types";
import { usePetFix } from "./usePetFix";
import { useServerNow } from "./useServerNow";

type Pending = { key: string; pet: string; fix: PetFix };
/** Seconds before each further question about a capture with no answer; the last one repeats while the sheet is open. */
const RETRY_S = [2, 4, 8, 15];

export type PetCapture = {
  open: boolean;
  state: SheetState;
  sending: boolean;
  fix: PetFix | null;
  preview: CapturePreview | null;
  receipt: CaptureReceipt | null;
  left: number;
  limit: number;
  resetsAt: number;
  show: () => void;
  close: () => void;
  confirm: () => void;
  retry: () => void;
};

export function usePetCapture({ online, territory, guildNames, revealed }: {
  online: boolean; territory: readonly TerritoryCell[]; guildNames: ReadonlySet<string>; revealed: ReadonlySet<string>;
}): PetCapture | null {
  const account = useAccountId();
  const api = useMemo(() => petApi(account), [account]);
  const { pet, petCapture, noteCapture, refresh } = useEconomy();
  const { trigger } = useSync();
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [receipt, setReceipt] = useState<CaptureReceipt | null>(null);
  const pending = useRef<Pending | null>(null);
  const attempts = useRef(0);
  const busy = useRef(false);
  const [round, setRound] = useState(0);
  const reading = usePetFix(open && !receipt && !!pet && !!petCapture);
  // The question stays on the position it was asked for while the answer is on its way.
  const [asked, setAsked] = useState<PetFix | null>(null);
  const fix = asked ?? reading;
  const now = useServerNow(petCapture?.offset ?? 0);

  const settle = useCallback(
    async (request: Pending) => {
      if (busy.current) return;
      busy.current = true;
      const { latitude, longitude, accuracyM, at } = request.fix;
      const answer = await api.capture({ key: request.key, pet: request.pet, latitude, longitude, accuracyM, ageMs: Math.round(Date.now() - at) });
      busy.current = false;
      setSending(false);
      if (answer.status === "lost") {
        // Unknown, so it may have happened: keep the key and ask again.
        attempts.current += 1;
        setChecking(true);
        setRound((n) => n + 1);
        return;
      }
      pending.current = null;
      attempts.current = 0;
      setChecking(false);
      if (answer.status === "ok") {
        haptics.confirmed();
        noteCapture(answer.receipt.capture);
        setReceipt(answer.receipt);
        // The new ground reaches this phone with the next page, like any capture.
        trigger("manual");
        void refresh();
        return;
      }
      setAsked(null);
      if (answer.status === "limit" || answer.status === "nothing") noteCapture(answer.capture);
      // Someone changed the ground meanwhile: load it, and the sheet says what is true now.
      if (answer.status === "nothing") trigger("manual");
      if (answer.status === "weak_fix" || answer.status === "stale_fix" || answer.status === "limit" || answer.status === "nothing") return;
      haptics.failure();
      setFailed(true);
      void refresh();
    },
    [api, noteCapture, refresh, trigger],
  );

  useEffect(() => {
    if (!checking || !pending.current) return;
    const step = attempts.current - 1;
    // With the sheet closed only the first few questions follow; opening it again continues.
    if (!open && step >= RETRY_S.length) return;
    const timer = setTimeout(() => pending.current && void settle(pending.current), RETRY_S[Math.min(step, RETRY_S.length - 1)] * 1000);
    return () => clearTimeout(timer);
  }, [checking, round, open, settle]);

  const cells = useMemo(() => (fix ? previewCapture(fix, territory, guildNames, revealed) : null), [fix, territory, guildNames, revealed]);
  const show = useCallback(() => {
    setFailed(false);
    if (!pending.current) {
      setAsked(null);
      setReceipt(null);
    }
    setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);
  const confirm = useCallback(() => {
    if (!pet || !reading || pending.current) return;
    pending.current = { key: randomUUID(), pet, fix: reading };
    setAsked(reading);
    setSending(true);
    void settle(pending.current);
  }, [pet, reading, settle]);
  const retry = useCallback(() => {
    setFailed(false);
    void refresh();
  }, [refresh]);

  if (!pet || !petCapture) return null;
  const { state: capture } = petCapture;
  const left = capturesLeft(capture, now);
  return {
    open, sending, fix, receipt, left, limit: capture.limit, resetsAt: capture.resetsAt, preview: cells,
    state: sheetState({ captured: !!receipt, pending: checking, failed, online: online || sending, left: sending ? 1 : left, fix: !!fix, targets: cells?.targets.length ?? 0 }),
    show, close, confirm, retry,
  };
}
