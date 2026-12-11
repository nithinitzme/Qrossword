# Editorial release process

All nine editorial criteria are tracked per answer in [data/editorial-review.json](../data/editorial-review.json). The 166 entries have undergone model-assisted review. 45 terms were assigned a new provisional difficulty level for future generation. Existing published and pre-generated grids remain unchanged; new levels take effect as the buffer rolls forward. No solve-time calibration has yet been performed.

Source verification: retrieved primary-paper abstracts, textbook sections, IBM course pages, and bibliographic records. 99 entries are tagged concept_matched (subject or principal concept checked), 67 are tagged background_or_indirect; not every sentence was verified against a full paper. Historical names and experimental versus theoretical claims were separately assessed. Do not equate a reachable link or matching abstract with independent peer review. Source-specific improvements include Nobel 2022 official announcement, AMD FPGA glossary, OpenStax physics sections, IBM fidelity and Bernstein–Vazirani lessons, and direct Nature/arXiv landing pages for papers.

## Human approval gate
1. Review the ledger and terms, resolve or explicitly accept the outstanding indirect references and difficulty limitations. Use the GitHub PR review interface for discussion.
2. After merging, run `node scripts/editorial.cjs --digest` on the exact main revision (or inspect the failed workflow's expected digest). Only a human reviewer who accepts the review may use that digest.
3. On the Qrossword daily generation and Pages workflow, choose Run workflow on main and enter the exact digest under approve_digest. GitHub actor, time and digest are recorded in data/editorial-approval.json, and the same run proceeds with validated generation and deployment. Alternatively, a human can run `node scripts/editorial.cjs --approve 'Reviewer name' '<digest>'` and commit the approval file.
4. Any edit to terms or ledger changes the digest and blocks deployment until new approval. Ordinary daily puzzle generation does not require repeat sign-off. GitHub branch protection and restricted workflow permissions are recommended; the gate is an application-level policy, not cryptographic identity verification or a protection against repository admins bypassing it.

No approval has been recorded by the assistant. The pending approval file intentionally blocks production publication after this PR is merged until a human signs off. Keep the previous deployment available until review is complete. CI independently checks metadata, synchronization and the fail-closed behavior.

## Delegated editorial authority (supersedes pending-human-only policy above)
See [delegated review](delegated-review-2026-12-10.md). The owner has authorized AI-assisted editorial approval; `reviewerType` records `delegated_ai` or `human` truthfully. Approval still requires the exact content digest. A new human workflow approval records `human`.
