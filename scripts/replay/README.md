# Replay viewer

`npm run replay` opens a local page (http://localhost:5199) where you paste a bug report and step through that
player's game in the real client.

- **Load report…**: paste the whole JSON from the Senate archives (or a bare action list, then type the day).
  The faction is not in the report: the viewer tries all three decrees and keeps the one under which the log
  is legal and ends on the report's glory and denarii.
- **◀ Turn / Turn ▶** (← →): start of the previous / next turn. Going forward plays the End turn with its
  animation (untick *Animate turns* to jump).
- **‹ ›** (Shift+← →): one action at a time. The slider scrubs anywhere; Home / End jump to the ends.
- The board is live: tap anything to try another line from that point. The bar then says how many moves are
  yours; **Back to their game** restores theirs.
- The last line shows glory, denarii and legions at that point, the next action, and at the end whether the
  replay matches the numbers in the report.
- **Screen** starts at the reporter's own viewport.

It runs today's code, not the build the player had (shown as "played on …"). A mismatch with the report's
numbers means the engine changed since; a log that no longer replays means a published day changed, which
the golden tests should have caught. Daily reports only; Skirmish reports are not supported. Nothing is sent
anywhere: the server is a stub that answers with an empty day.
