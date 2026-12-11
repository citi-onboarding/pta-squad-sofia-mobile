## Context

The screen recording defines the visual sequence. The web S3-X1 implementation supplies geometry and timing references. The mobile drawing already contains bars, bolt and resting rings.

## Goals / Non-Goals

Reproduce the sequence in the measured app frame on web and native. Keep stationary form layout in `add-manager-sign-in`. Session and offline policies remain with their existing owners.

## Decisions

Use the existing drawing coordinates for the transition into the final artwork. Keep opening lifetime independent of form renders and routing. Read platform motion preference, expose an accessible skip action and cancel animation work on exit. Restore the session concurrently.

## Risks / Trade-offs

Native style assertions cannot detect intrinsic image sizing in the browser. Measure the rendered bounds and compare actual frames at 320×568, 390×844, 430×932 and 1920×1080 against the recording.
