# Roadmap

## ✅ Step 1 — Real project
Prototype split into a repo: game sources, platform layer, tools, smoke test.

## ✅ Step 2 — Desktop app (Electron)
Window, fullscreen, saves on disk. To verify on Joseph's Mac: `npm install && npm start`.

## Step 3 — Steam
Needs: Steamworks partner account + app fee ($100), App ID.
- Boot through Steam (use test App ID 480 "Spacewar" until ours exists)
- Achievements, Steam Cloud saves, rich presence
- Multiplayer: Steam lobbies + invites, P2P messages relayed over Steam's network (no servers to run)
  - Host-authoritative: host simulates the world; guests send input and receive snapshots
  - Up to 4 players
- Steam Input / Steam Deck controls + "Deck Verified" checklist (UI scale, text size, no launcher)

## Step 4 — Builds & testing
- Mac (universal, signed + notarized), Windows x64, Linux x64 (Steam Deck)
- Upload with SteamPipe; test on real Windows PC and Deck

## Step 5 — Content
- Model changes + new models
- UI revamp
- Dynamic camera controls
- New planet + race
- Expanded final boss (Great Squid Chef) and story tweaks
