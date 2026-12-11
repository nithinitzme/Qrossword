# Contributing to Qrossword

Thank you for helping make quantum science accessible. This is a small, maintenance-focused community project.

## What helps most

- Report an unclear or scientifically incorrect clue, preferably with a reliable reference.
- Nominate influential papers (including classic work) for Beyond the Abstract.
- Suggest original scientific vocabulary with a clue, hint, short explanation, difficulty and source.
- Report reproducible bugs or accessibility barriers. Large redesigns or new game modes are not a current priority.

Use [GitHub Issues](https://github.com/nithinitzme/Qrossword/issues/new/choose). Issues are public. Do not post personal information, confidential research, credentials or unreleased solutions. For a published puzzle correction, use a spoiler warning before identifying an answer.

## Editorial and technical review

Start with an issue describing the proposed change. For code changes, keep the PR small, explain the behavior and run `node --test tests/*.test.cjs` using Node.js 22. Preserve published puzzle IDs, grids, player history, privacy and the paper calendar.

Vocabulary lives in `data/terms.json`; paper candidates and editions are in `data/papers.json`. Do not edit the approval files merely to bypass checks. A maintainer records the actual reviewer type and exact-content approval after reviewing contributions. Cite original sources where possible, distinguish theory, simulation and experiments, and avoid copying published clues or figures. Submit only material you have the right to share.

Software code contributions are submitted under the [MIT License](LICENSE). By submitting a code contribution, confirm you have authority to license it. See [license scope](LICENSE-SCOPE.md) for puzzle content, branding and third-party material. Discuss substantial scientific-content contributions with maintainers before submission.

## Community expectations

Be respectful, constructive and precise. Disagreements about science are welcome when supported by evidence. Harassment, discrimination, spam and disclosure of others' private information are not acceptable. Maintainers may moderate disruptive issues and pull requests.

Feedback and contributions are voluntary; maintenance is best effort, without a guaranteed response time.
