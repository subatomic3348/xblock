# Deep Focus Shield (Chrome Extension)

A browser extension for intentional focus:

- Block custom distracting sites.
- Require a **high-friction unlock** (longer challenge) before temporary access.
- Keep a modern floating focus HUD visible across tabs.
- Manage todos and launch a timed focus task that appears everywhere.

## Load locally

1. Open Chrome and go to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select this project folder.

## Current behavior

- Removing blocked sites in settings opens a 2-minute cooldown + 10-in-a-row math + exact reflection typing challenge.
- Starting a task sets a timed focus session and shows a persistent task/time overlay on every tab.
- Unlocking blocked sites from block page allows access for 10 minutes per host.
