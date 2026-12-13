# M2 geography field test plan

Purpose: decide whether `h3-walk-segments-v1` with the D05 walking thresholds
(see [D02 and D05](../decisions/README.md)) is acceptable, in particular whether
the 50 m accuracy limit causes excessive discovery. Until this is recorded and
reviewed by Ismar and Hanan the thresholds are provisional.

Use real walks on a phone, not synthetic traces. Do not record exact home locations
or attach raw tracks to the repository; keep coordinates out of this file and record
only counts and conditions. Repeat each walk for one fixed length (for example 500 m).

| Case | Where / how | What to record |
| --- | --- | --- |
| Open area | Park or open field, steady walk | Cells discovered, distance, fixes by accuracy band |
| Dense urban street | Street with tall buildings on both sides, steady walk | Same, plus rejected fixes by reason |
| Stationary jitter | Stand still outdoors for 5 minutes, then indoors by a window | Cells discovered while stationary, accuracy range, any distance gained |
| Signal interruption | Walk through a tunnel, underpass or covered passage | Cells between the two fixes (must be undiscovered), segment breaks |
| Turn and loop | Walk a small block and return to the start | Cells discovered on the revisit (must add none) |

For each case compare, from the same recorded samples, the cells discovered under
the accuracy limit of 50 m with the cells that would be discovered under stricter
limits (for example 20 m and 30 m). The number of cells that exist only because of
fixes with accuracy between the stricter limit and 50 m is the measure of excess
discovery. Report cells per 100 m for each case.

Outcome options for review: keep v1 unchanged, or ship a stricter rule as
`h3-walk-segments-v2` before launch. No numeric limit is approved by this plan.
Record results, device, OS, build and date below as they are reported; leave a row
as "Not yet reported" until then.

| Case | Result |
| --- | --- |
| Open area | Not yet reported |
| Dense urban street | Not yet reported |
| Stationary jitter | Not yet reported |
| Signal interruption | Not yet reported |
| Turn and loop | Not yet reported |
