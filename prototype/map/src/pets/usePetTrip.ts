// One trip from the question to what it brought home (PET_CAPTURE). The server decides. A send whose answer went missing
// is asked for again under the same key before anything new is offered, so it can never count twice.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { randomUUID } from "expo-crypto";
import { useAccountId } from "../AccountContext";
import type { TerritoryCell } from "../contracts/expedition";
import { useEconomy } from "../economy/EconomyProvider";
import { useSync } from "../SyncProvider";
import { audio } from "../audio/audio";
import { haptics } from "../ui/haptics";
import { petApi } from "./api";
import { minutesLeft, previewCapture, sheetState, tripShare, tripsLeft, type CapturePreview, type PetFix, type SheetState } from "./model";
import type { TripReceipt, TripState } from "./types";
import { usePetFix } from "./usePetFix";
import { useServerNow } from "./useServerNow";

type Pending = { key: string; pet: string; fix: PetFix };
/** Seconds before each further question about a send with no answer; the last one repeats while the sheet is open. */
const RETRY_S = [2, 4, 8, 15];
/** How often the app asks for a trip whose time is over. */
const DUE_S = 10;

export type PetTrip = {
  open: boolean;
  state: SheetState;
  sending: boolean;
  fix: PetFix | null;
  preview: CapturePreview | null;
  /** The result on screen. */
  result: TripReceipt | null;
  /** A result the player hasn't seen yet. */
  waiting: string | null;
  /** The trip under way, on this phone's clock. */
  away: (NonNullable<TripState["away"]> & { share: number; minutes: number; due: boolean }) | null;
  lastsMs: number;
  reachM: number;
  left: number;
  limit: number;
  resetsAt: number;
  show: () => void;
  close: () => void;
  confirm: () => void;
  retry: () => void;
};

export function usePetTrip({ online, territory, guildNames, revealed }: {
  online: boolean; territory: readonly TerritoryCell[]; guildNames: ReadonlySet<string>; revealed: ReadonlySet<string>;
}): PetTrip | null {
  const account = useAccountId();
  const api = useMemo(() => petApi(account), [account]);
  const { pet, petTrip, noteTrip, seeTrip, refresh } = useEconomy();
  const { trigger } = useSync();
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState(false);
  const [result, setResult] = useState<TripReceipt | null>(null);
  const pending = useRef<Pending | null>(null);
  const attempts = useRef(0);
  const busy = useRef(false);
  const [round, setRound] = useState(0);
  const state = petTrip?.state ?? null;
  const offset = petTrip?.offset ?? 0;
  const now = useServerNow(offset, state?.away ? (open ? 1_000 : 5_000) : undefined);
  const reading = usePetFix(open && !result && !state?.away && !!pet && !!state);
  // The question stays on the position it was asked for, and the sheet on it until it is closed.
  const [asked, setAsked] = useState<PetFix | null>(null);
  const fix = asked ?? reading;

  const back = state?.back ?? null;
  // A trip that ends while the sheet is open shows what it brought in the same sheet, and keeps it until it is closed.
  if (open && back && result?.id !== back.id) setResult(back);
  const shown = open ? (result?.id ?? null) : null;
  const found = !!result?.cells.length;
  useEffect(() => {
    if (!shown) return;
    seeTrip(shown);
    if (found) haptics.confirmed();
    if (found) audio.playOnce(`trip ${shown}`, "unicorn-back");
  }, [shown, found, seeTrip]);
  // The new ground reaches this phone with the next page, like any capture.
  const waiting = back?.id ?? null;
  useEffect(() => {
    if (waiting) trigger("manual");
  }, [waiting, trigger]);

  const due = !!state?.away && now >= state.away.dueAt;
  // The server ends a trip on its own; this asks for the result while the app is open.
  const question = due && online ? Math.floor(now / 1000 / DUE_S) : 0;
  useEffect(() => {
    if (question) void refresh();
  }, [question, refresh]);

  const settle = useCallback(
    async (request: Pending) => {
      if (busy.current) return;
      busy.current = true;
      const { latitude, longitude, accuracyM, at } = request.fix;
      const answer = await api.send({ key: request.key, pet: request.pet, latitude, longitude, accuracyM, ageMs: Math.round(Date.now() - at) });
      busy.current = false;
      setSending(false);
      if (answer.status === "lost") {
        // Unknown, so it may have left: keep the key and ask again.
        attempts.current += 1;
        setChecking(true);
        setRound((n) => n + 1);
        return;
      }
      pending.current = null;
      attempts.current = 0;
      setChecking(false);
      if ("trip" in answer) noteTrip(answer.trip);
      if (answer.status === "ok") {
        haptics.confirmed();
        audio.play("unicorn-goes");
        setSent(true);
        return;
      }
      setAsked(null);
      // Someone changed the ground meanwhile: load it, and the sheet says what is true now.
      if (answer.status === "nothing") trigger("manual");
      if (answer.status !== "failed" && answer.status !== "not_equipped" && answer.status !== "no_username" && answer.status !== "inactive") return;
      haptics.failure();
      audio.play("not-now");
      setFailed(true);
      void refresh();
    },
    [api, noteTrip, refresh, trigger],
  );

  useEffect(() => {
    if (!checking || !pending.current) return;
    const step = attempts.current - 1;
    // With the sheet closed only the first few questions follow; opening it again continues.
    if (!open && step >= RETRY_S.length) return;
    const timer = setTimeout(() => pending.current && void settle(pending.current), RETRY_S[Math.min(step, RETRY_S.length - 1)] * 1000);
    return () => clearTimeout(timer);
  }, [checking, round, open, settle]);

  const reachM = state?.reachM ?? 0;
  const preview = useMemo(
    () => (fix && reachM ? previewCapture(fix, territory, guildNames, revealed, reachM) : null),
    [fix, territory, guildNames, revealed, reachM],
  );
  const show = useCallback(() => {
    setFailed(false);
    setSent(false);
    if (!pending.current) setAsked(null);
    setOpen(true);
    audio.play("voice-unicorn");
  }, []);
  const close = useCallback(() => {
    audio.silence("voice-unicorn");
    setOpen(false);
    setResult(null);
  }, []);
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

  if (!pet || !state) return null;
  const { away } = state;
  const left = tripsLeft(state, now);
  return {
    open, sending, fix, preview, result, waiting, left, reachM, limit: state.limit, resetsAt: state.resetsAt - offset, lastsMs: state.lastsMs,
    away: away && { ...away, sentAt: away.sentAt - offset, dueAt: away.dueAt - offset, share: tripShare(away, now), minutes: minutesLeft(away, now), due },
    state: sheetState({
      back: !!result, pending: checking, away: !!away, due, sent, failed, online: online || sending, left: sending ? 1 : left, fix: !!fix,
      targets: preview?.targets.length ?? 0,
    }),
    show, close, confirm, retry,
  };
}
