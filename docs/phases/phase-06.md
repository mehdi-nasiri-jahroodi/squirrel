# Phase 6: Install and offline entry

**Status:** outline only. Do not build from this file yet.

The web app can be installed on a phone. New expenses can be entered without a connection; they wait on the phone and are sent once, when the app is next open and online.

**Overview:** the section "Phase 6: Install and offline entry" in `docs/plan.md`.

**Rules already decided:** "Entering expenses offline" in `docs/plan.md`.

**From Phase 5:** a waiting entry can come back with `edit_conflict`, if an earlier try was saved, its answer was lost, and the entry was changed on the phone since. The saved expense is in `details`. The form avoids this since 2027-01-02: after a lost answer it is locked and sends exactly the same again. Decide with the owner whether a waiting entry that was sent once without an answer is locked too. `UnclearSaveError` in `packages/api-client` tells the two kinds of failure apart.

**From Phase 4:** one login can have several homes, so a waiting entry remembers its home.

**Details:** to be written after Phase 5 is complete, based on the code that exists then and what was learned. Follow the format of `phase-01.md`, and let the owner approve it before building starts.
