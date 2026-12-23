# Editable source

The Places designs, exported from OpenPencil on 23 December 2026. OpenPencil can't save its own `.fig` file into this worktree, because the folder is inside a hidden one.

- **`goals-*`, `profile-*`, `activity-*`, `guild-*`, `frontier-*`, `shop-*`**: every approved frame, one file per row of the page, and the motion boards.
- **`mockup-*`**: the earlier mockups that the guild hall, the summit podium and the market stall start from.
- **`images.json`**: which artwork each image hash stands for. Paths start at the repository root.

To rebuild a row, load its images into an OpenPencil document, then render the file with the `render` tool. The guild hall was rebuilt this way, in the document that already held its images, and matched the original pixel for pixel. The other files have not been rebuilt.
