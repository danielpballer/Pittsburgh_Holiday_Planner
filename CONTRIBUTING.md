# Updating the planner

Open a pull request into main. Wait for **Protect saved events** to pass before merging. Direct pushes start Pages independently of the check. For mandatory enforcement, require pull requests and the **Protect saved events** status check in a main branch ruleset.

- Keep each published event ID permanently assigned to the same event, even when changing its title. Never recycle IDs. Give new events new IDs.
- Keep published dates for existing itinerary records. For cancellations, make the cancellation clear in the event details. A date removal or a simultaneous title and URL change requires review.
- Keep the edition storage key and list formats stable. Write and test a migration before making an incompatible change. A new city or season should use its own key and compatibility baseline.
- The check compares changes against the base revision and the v1.2.0 release. To run locally from the repository root, use `python3 scripts/check_planner.py origin/main ce719b68bdf4f1c53532ec87f4c3e0ffc17b0d5d` and `node scripts/test_backup.cjs`.

## Moving a plan

Open Saved → Backup & restore → Download backup. Keep the JSON file private. On the destination device choose the backup and review the counts. Merge keeps existing visit times and combines hidden lists. Replace overwrites all three lists after confirmation. No files are sent to a server. Weather and temporary filters are excluded.

### Browser security policy

After editing embedded JavaScript or CSS, run `python3 scripts/security.py --update` from the repository root. Review the updated hashes and commit index.html with your changes. Event-only edits to the edition JSON do not require new hashes. Run `python3 scripts/security.py` and `node scripts/test_backup.cjs` before publishing through a pull request. A stale hash can prevent the app from loading.
