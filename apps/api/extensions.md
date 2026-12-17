# Candidate extensions to the API

These proposals describe how the web prototype could evolve after the [baseline](README.md) is verified. They change scope and need review. The examples below define decisions and acceptance checks, without reserving routes or schema names.

## Club submissions and publication

Keep editorial content separate from the operational state of the club.

1. An authenticated applicant submits a proposal for a new club. An assigned administrator may prepare a revision for an existing club. Store the author, target, source version and proposed public fields.
2. A submitted revision is frozen. Public reads keep returning the last approved version. A rejected revision returns to its author with a reason. A corrected submission gets a fresh revision.
3. A proposed platform review permission allows a reviewer to decide on the submitted revision. Disallow self-approval. Recheck the author's entitlement and the source version before accepting an edit. Record the reviewer, decision and timestamp. A stale decision requires a fresh review.
4. Only approved content can replace the public listing. A new club still requires the superadministrator's creation and activation steps. Approval alone grants no club assignments, reservation access or operational rights.

Catalogue owns listing versions. Identity checks the proposed review permission. Administration and the booking coordinator still control operational changes such as station state and schedules. An editorial payload must never overwrite these fields.

**Review test.** Submit a proposed address change, revise the active listing separately, then approve the old submission. The public listing must retain the newer address and the audit trail must explain the conflict.

## Reserving adjacent PCs

The [baseline](../../docs/requirements/booking-and-nfr.md) commits one reservation per logical creation operation. Do not reuse a single-station operation key across independent writes for a party.

- Catalogue would supply stable station IDs, room IDs and physical adjacency. Neither consecutive labels nor screen coordinates guarantee adjacent desks.
- A group command would contain one club, a distinct set of station IDs, one interval and one operation key. The authenticated organiser owns the booking. Invited participants cannot cancel it by possessing an invite link.
- Canonicalise the station set before comparing payload fingerprints. Acquire the club guard and all station guards in ascending order. Validate every seat and the requested adjacency under those guards.
- One transaction would write one group identity, one occupancy record per station, one replay result and the audit trail. A conflict on any station rolls back the group. Start with whole-group cancellation before the start time. Partial cancellation needs a separate policy.

**Review test.** If one visitor wins PC 04 while another requests PCs 01–05, the losing group request must leave zero reserved seats. If the group wins, retrying with the same key and reordered IDs must return that same group.

## Teammate discovery

A future community module could own public posts, invitations and accepted memberships. Publish only an explicit opt-in post for a club, game and time window. Hide withdrawn and expired posts. Never use booking history to populate the player directory. Accepting an invitation requires the invited player's consent and a fresh capacity check.

**Review test.** Two players accept the last open spot concurrently. Exactly one joins. The other sees that the team is full. Neither request changes a reservation.

## Tournament registration

Keep the [events calendar](app/modules/events/README.md) informational. A separate proposed competition module would own entries, roster snapshots, brackets and results. It can reference a published event and an accepted team. Joining a tournament never claims PCs implicitly.

Validate registration capacity, roster size and unique membership before accepting the snapshot. Freeze it once competition begins. Limit result edits to authorised tournament staff for that club. Repeating a result preserves later rounds. Changing an earlier winner invalidates dependent results with an audit entry.

**Review test.** Replaying an unchanged semifinal preserves the final. Changing the semifinal winner clears only the results depending on that match and preserves unrelated fixtures.
