# Activity artwork generators

Recovered on 7 December 2026 from the temporary working directory `/tmp/act`, where they were created,
and stored here unchanged so the artwork can be regenerated.

- `gen.py` renders the journal previews, detail hero and friend snapshots in `assets/activity/` with `render.py`.
- `render2.py` is the later revision of `render.py`. `assets/guilds/source/terr.py` and
  `assets/social/loss.py` import it as `render2`.

Known portability issues (FINAL_DESIGN_AUDIT.md A-65, not fixed here): the scripts insert `/tmp/act` and
`/tmp/gld` into `sys.path`, and they use absolute paths to the original worktree. Adjust both before re-running.
Requires Python 3 with Pillow (`assets/cosmetics/source/grid.py` also uses NumPy).
