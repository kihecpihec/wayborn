# GEO-06 walking accuracy thresholds

**Field status pending.** Use the [walk protocol](m2-geography-field-test.md)
and replay the same private trace at 20, 30 and 50 m. The 50 m provisional
rule remains the production reference.

| Case | 20 m | 30 m | 50 m | Device evidence |
| --- | --- | --- | --- | --- |
| Open area | Pending | Pending | Pending | Pending |
| Dense urban street | Pending | Pending | Pending | Pending |
| Stationary jitter | Pending | Pending | Pending | Pending |
| Signal interruption | Pending | Pending | Pending | Pending |
| Turn and loop | Pending | Pending | Pending | Pending |

For each row record distance, cells, cells per 100 m, counts unique to the
50 m replay, and the device, OS, build, date and conditions. Check interruptions
and revisits against the local trace and document the observation without
copying cell IDs or coordinates. Review results with Ismar and Hanan before
choosing whether to keep the 50 m rule.

## Replay contract

- Given the same sample sequence with fixes on both sides of a threshold,
  when replaying it at three limits, then an ineligible fix breaks continuity,
  and the report counts the actual set difference from the 50 m replay.
- Given a segment break or a gap over 15 s, when the trace is replayed, then
  discovery never connects across the interruption at any threshold.
- Given a stationary trace, when accepted distance is zero, then the report
  retains the cell count and reports cells per 100 m as unavailable.

Run the replay locally and attach only aggregate counts. Record fixes before
the gameplay filter so that weak fixes and signal gaps remain observable.

From `prototype/map` after `npm ci`:

```sh
node --import tsx tools/replayGeography.ts < /private/path/geo-06-trace.json
```

The private input is a JSON object with a `samples` array. Each sample is
`[sequence, segment, latitude, longitude, accuracyM, recordedAt]`. Use sequence
numbers starting at zero, increasing UTC epoch milliseconds, nondecreasing
segment numbers, and `null` for missing accuracy. Increment the segment for
explicit interruptions even if the elapsed gap is short. Use one trace per case.
Keep these files outside the repository. An on-device trace export is a separate
step. A path exported after the gameplay filter can omit the very fixes this
comparison needs.

The replay applies each cutoff to the raw accuracy, then uses submission
precision for evaluation. It reports accuracy bands, segment and time gaps,
accepted distance, and the number of cells in the
50 m set absent from each stricter set. Cells per 100 m use the accepted
distance at that threshold. Compare the rate with both cells and distance,
since stricter filtering can shorten the accepted route.

## Synthetic verification

The replay regression trace includes a continuous crossing, a segment change
and a 15,001 ms gap. It checks the following results within the recorded rounding:

| Limit | Cells | Distance | Cells per 100 m | Cells exclusive to 50 m |
| --- | ---: | ---: | ---: | ---: |
| 20 m | 3 | 0 m | Unavailable | 2 |
| 30 m | 4 | 27.8 m | 14.39 | 1 |
| 50 m | 5 | 55.6 m | 8.99 | 0 |

These measurements verify the replay calculation. Device evidence determines
whether the 50 m threshold should change.
