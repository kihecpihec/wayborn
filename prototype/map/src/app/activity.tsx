import React from "react";
import { Pressable, Text } from "react-native";
import Destination from "../Destination";
import { useSync } from "../SyncProvider";
import { describeSyncEntry } from "../syncCopy";
import { useWalkSession } from "../WalkSession";

const labels = {
  idle: "No walk this session.",
  waiting: "Waiting for GPS",
  active: "Recording walk",
  paused: "Walk paused",
  interrupted: "Walk interrupted",
  finished: "Walk finished",
};

const when = (at: number) => new Date(at).toLocaleString();
const clock = (at: number) =>
  new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const button = { minHeight: 44, justifyContent: "center" } as const;

export default function Activity() {
  const {
    session: { phase, track, completed },
    walks,
    saveError,
    activeWalkId,
    saving,
    finish,
  } = useWalkSession();
  const { drafts, settle } = walks;
  const sync = useSync();
  const syncing = sync.snapshot.running;
  return (
    <Destination title="Activity">
      <Text accessibilityLiveRegion="polite">
        {saving ? "Saving walk…" : labels[phase]}
      </Text>
      {track.position && (
        <Text>
          {Math.round(track.meters)} m · {Math.floor(track.elapsed)} s active
        </Text>
      )}
      {completed
        .map((walk) => (
          <Text key={walk.number} accessibilityRole="header">
            Walk {walk.number}
          </Text>
        ))
        .flatMap((title, index) => [
          title,
          <Text key={"summary" + index}>
            Completed · {Math.round(completed[index].meters)} m ·{" "}
            {Math.floor(completed[index].elapsed)} s active
          </Text>,
        ])}
      {saveError !== "" && <Text accessibilityRole="alert">{saveError}</Text>}
      {saveError !== "" && phase !== "finished" && (
        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={() => void finish()}
        >
          <Text>Retry saving walk</Text>
        </Pressable>
      )}
      {walks.status === "loading" && <Text>Opening saved walks…</Text>}
      {walks.status === "unavailable" && (
        <Text>
          Walks are not saved in the browser. Use the mobile app to keep them.
        </Text>
      )}
      {walks.error !== "" && (
        <Text accessibilityRole="alert">{walks.error}</Text>
      )}
      {walks.refreshFailed && (
        <Pressable
          accessibilityRole="button"
          onPress={() => void walks.refresh()}
        >
          <Text>Retry saved walks</Text>
        </Pressable>
      )}
      {walks.status === "failed" && (
        <Pressable
          accessibilityRole="button"
          onPress={() => void walks.retry()}
        >
          <Text>Retry storage</Text>
        </Pressable>
      )}
      {drafts
        .filter((draft) => draft.id !== activeWalkId)
        .map((draft) => (
          <React.Fragment key={draft.id}>
            <Text>Unfinished walk from {when(draft.at)}</Text>
            <Pressable
              accessibilityRole="button"
              disabled={walks.busy}
              onPress={() => void settle("recover", draft.id)}
            >
              <Text>Keep this walk</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={walks.busy}
              onPress={() => void settle("discard", draft.id)}
            >
              <Text>Discard</Text>
            </Pressable>
          </React.Fragment>
        ))}
      {walks.progress.cursor > 0 && (
        <Text>
          Confirmed so far: {walks.progress.xp} XP · level{" "}
          {walks.progress.level}
        </Text>
      )}
      {syncing && <Text accessibilityLiveRegion="polite">Syncing…</Text>}
      {sync.snapshot.error !== "" && (
        <Text accessibilityRole="alert">{sync.snapshot.error}</Text>
      )}
      {sync.snapshot.availability === "available" && (
        <Pressable
          accessibilityRole="button"
          disabled={syncing}
          style={button}
          onPress={() => sync.trigger("manual")}
        >
          <Text>{syncing ? "Syncing…" : "Sync now"}</Text>
        </Pressable>
      )}
      {walks.entries.map((entry) => {
        const copy = describeSyncEntry(entry, {
          available: sync.snapshot.availability !== "unavailable",
          result: walks.results[entry.id],
          formatTime: clock,
        });
        return (
          <React.Fragment key={entry.id}>
            <Text>
              {copy.headline} · {when(entry.finishedAt)}
            </Text>
            {copy.detail !== null && <Text>{copy.detail}</Text>}
            {copy.canDiscard && (
              <Pressable
                accessibilityRole="button"
                disabled={walks.busy}
                style={button}
                onPress={() => void walks.discardRejected(entry.id)}
              >
                <Text>Discard this walk</Text>
              </Pressable>
            )}
          </React.Fragment>
        );
      })}
    </Destination>
  );
}
