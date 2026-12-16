# Wayborn · Backdrops

[Try the picker](review.html) · [OpenPencil screens](Backdrops.fig) · [Layered landscapes](Landscapes.fig) · [Updated M10.1](../m10-1/Mastery.fig) · [Original M10.1](../m10-1/Mastery-before-backdrops.fig)

**Approved design · 15 December 2026.** Backdrops are a global cosmetic category. Sunward Vale is free to every player. Additional environments are earned through progression and mastery. See the [implementation handoff](../m10-1/HANDOFF.md) for proposed thresholds, the approval boundary and release checks. No new sale, currency or gameplay advantage is part of this package.

## Try it

Open review.html locally. Select an environment, then **Save appearance**. Use the screen selector to see the saved look on Profile, a shop try-on, a mastery path, level-up and seasonal gear. Preview a different scene without saving. The second screen should still show the last saved choice. Choose **Reset preview** to return. Changes last only until reload.

**Try all as owned** is a review control. Clear it to see the locked variants. The gallery demonstrates selection and saving. The linked OpenPencil frames are authoritative for the native buttons, pending state, unlock navigation and failure sheet. The gallery uses a browser font fallback for controls. The 2× design exports use Nunito and Pixelify Sans.

## Six environments

| Scene | Landscape and motion | Source · thresholds pending |
| --- | --- | --- |
| Sunward Vale | Warm light behind a lookout above an alpine lake. Fireflies at the edges. | Included starter and local fallback |
| Beacon Bay | Moonlit sea stacks, lighthouse and short glints on the water. | Progression, already owned in the example |
| Frostveil | A mountain cabin under the aurora with sparse snow. | Progression |
| Petal Crossing | Blossoming trees above a red bridge with drifting petals. | Pathfinder |
| Honeywind Hill | A windmill and golden orchard with windblown leaves. | Wayfarer |
| Prism Hollow | Twin falls, violet crystals and cave lights. | Loopkeeper |

B07 uses the existing locked mastery state for Honeywind Hill. The earlier shop label is superseded. No purchase action belongs on these six scenes. No backdrop changes visibility, scoring, rewards or map geometry.

## Shared character showcase

Use one equipped backdrop per saved appearance, independent of head, outfit and pack. Resolve the subject's authorized appearance, never the viewer's backdrop on somebody else's character. A legacy or missing asset uses the local starter without rewriting the saved preference. When identity is unavailable or blocked, suppress the entire subject. Keep acquisition history and ownership details private. Whether a saved backdrop is included in the authorized social appearance needs explicit approval before integration.

| Design references | Treatment |
| --- | --- |
| B01–B08 | Customize → Backdrops, beside Appearance and Equipment. Selection, preview, pending, confirmed, locked level and mastery previews, and retry. The saved check and preview outline have text equivalents. |
| V01–V06 | Full scene, character and compact crop for every landscape. |
| V07, SOC-14 | Single-character social profile. V07 follows the current friend view. The older SOC-14 composition is a visual reference only. Existing access rules win. |
| V08 | Individual seasonal gear preview using the current season artwork. Multi-person podiums retain the event environment. |
| PRF-01, COS-01, COS-01b, COS-04–08 | Profile, wardrobe, body, hair, face, shop and equipment previews. The current three-section control is shown on the extended customization frames. COS-01 retains the historical compact slot view. Founder-only frames remain entitlement-specific. |
| ENT-04, ENT-11, ENT-16 | Intro and identity stages use the starter before a saved appearance is available. |
| GOL-01, GOL-03, GOL-04 and M10.1 | Goals, claim, collection, progression, path, trial, honor, recovery and reward stages. The M10.1 sample account wears Sunward Vale throughout. |
| Map, mini tile, face chips, product grid and grouped standings | Preserve map context, gameplay scale, item isolation, shop awning and shared scenery. The shop character showcase is its try-on sheet. |

The companion document reuses source frames from [wayborn.pen](../wayborn.pen) and the existing shared component library. Earlier screens retain illustrative or superseded copy unrelated to this change. Follow the current contracts for goal rules, prices and profile access. [Screen index](screens.json) lists 31 separate native design frames. [Mastery](../m10-1/README.md) retains all 64 approved frame names. No original canonical or imported reference file was overwritten.

### Interaction checks for implementation

- Given a saved backdrop, selecting a different owned scene changes only the preview. Comparing, canceling or leaving restores the saved appearance. Previewing clothing or changing body features preserves the backdrop.
- Given a save in flight, leave other showcases unchanged. On confirmation, update the subject’s authorized showcases together. If saving fails, keep the last confirmed appearance, offer retry and retain the draft until dismissed. Never auto-save on reconnect. A stale selection needs revalidation. Clear previews and private data on account changes.
- Given a locked scene, allow a visual preview and show its approved source. Do not expose Save. A known but unavailable asset keeps its entitlement and uses the starter fallback.
- Given a cached appearance offline, keep its still available. Without confirmed ownership, disable changes. A missing image must never erase equipment or hide the character. While loading, avoid a false equipped or owned state.
- Read the category, scene name, ownership, selection and save result. Example announcement is “Beacon Bay, owned, preview. Sunward Vale remains equipped.” Keep landscapes and particles out of the focus order. Provide 44 pt targets and reflow tiles and text at larger sizes. Use selection haptics for preview and one confirmation haptic on a successful change. Never announce decorative motion as a reward.

### Art and motion

[Landscapes.fig](Landscapes.fig) contains six full-size OpenPencil components. Each has named editable scenery layers and color paths on a 160 × 100 grid at 4×. The shared screen components embed raster variants to keep the large documents responsive. The library copies in separate files are independent. Changing a vector master requires re-exporting affected crops. The pixel source is [landscapes.mjs](landscapes.mjs). Run `node design/backdrops/landscapes.mjs <working-directory>` with Node 24 to regenerate the art files and a working OpenPencil import. Preserve manual master edits before rebuilding.

[Placement records](placements.json) specify the frame variants. The [catalog](art/catalog.json) gives each artwork key, layer order, frame count and timing. Use the named still, separate transparent 160 × 100 `-shadow.png` and corresponding transparent 1920 × 100 ambient strip. Each of the 12 frames is 160 × 100. Render at integer pixel scale, nearest neighbor, within the clipped stage. Keep the shadow aligned to the avatar's feet at grid position 80,87 on the standard scene. Translate for compact layouts and darken behind text. No contact shadow for a floating item. Keep the saved avatar palette, outlines and anchors intact.

Draw terrain, restrained ambient effects, contact shadow, existing item effects and then the character. Put native controls above them. Pause ambient motion for an entrance, active recording, low power, hidden surfaces or Reduce Motion. Use stills in lists and small previews. Motion has no sound or flashes. OpenPencil frames show stills. The offline review runs the ambient strips.

### Verification

OpenPencil 0.18.0 reopened the art, picker and updated Mastery documents over MCP. The 2× comparison found 50 changed stage regions on 46 M10.1 frames and zero changed pixels outside them. The 18 other frames were unchanged. The gallery loaded 31 full-size frames and 30 scene/screen combinations. Sample save, lock and reset behavior were checked in a browser. These checks cover designs only. Device accessibility, rendering performance and any future persistence, permissions and synchronization still require implementation evidence.
