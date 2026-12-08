import React from "react";
import { TabScreen } from "../../../navigation/TabScreen";
import { useSync } from "../../../SyncProvider";
import { describeSyncEntry } from "../../../syncCopy";
import { AppText as Text, Button } from "../../../ui";
import { useWalkSession } from "../../../WalkSession";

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
    <TabScreen title="Activity">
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
        <Button
          variant="secondary"
          label="Retry saving walk"
          disabled={saving}
          onPress={() => void finish()}
        />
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
        <Button
          variant="secondary"
          label="Retry saved walks"
          onPress={() => void walks.refresh()}
        />
      )}
      {walks.status === "failed" && (
        <Button
          variant="secondary"
          label="Retry storage"
          onPress={() => void walks.retry()}
        />
      )}
      {drafts
        .filter((draft) => draft.id !== activeWalkId)
        .map((draft) => (
          <React.Fragment key={draft.id}>
            <Text>Unfinished walk from {when(draft.at)}</Text>
            <Button
              variant="secondary"
              label="Keep this walk"
              disabled={walks.busy}
              onPress={() => void settle("recover", draft.id)}
            />
            <Button
              variant="secondary"
              label="Discard"
              disabled={walks.busy}
              onPress={() => void settle("discard", draft.id)}
            />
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
        <Button
          variant="secondary"
          label={syncing ? "Syncing…" : "Sync now"}
          disabled={syncing}
          onPress={() => sync.trigger("manual")}
        />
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
              <Button
                variant="secondary"
                label="Discard this walk"
                disabled={walks.busy}
                onPress={() => void walks.discardRejected(entry.id)}
              />
            )}
          </React.Fragment>
        );
      })}
    </TabScreen>
  );
}
