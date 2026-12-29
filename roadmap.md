# Security fixes

- [x] Protect profile emails and keep public author information available.
- [x] Bind collection writes to the collection owner.
- [x] Protect report identity and review state.
- [x] Protect document certification, computed statistics, conversation counters and comment dates from direct client writes.
- [x] Restrict individual ratings and likes to their owner; preserve aggregate totals.
- [x] Restrict role lookups to the caller.
- [x] Neutralize formulas in bibliography CSV exports.
- [ ] Public documents, comments and conversations: awaiting owner's decision about requiring sign-in or preserving public access.
- [ ] Moderator email verification: awaiting approval to require mailbox confirmation rather than the existing auto-confirmed registration.
- [ ] View/download counting: awaiting decision about unique authenticated counts versus current anonymous totals.
- [ ] File URL validation: awaiting decision on whether official documents may link to external sources.
- [ ] Removing stored PDFs with document deletion: awaiting approval for permanent file removal and handling shared file references.