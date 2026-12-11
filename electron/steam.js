// Steam integration lives here (Step 3 of the roadmap).
// Plan: steamworks-ffi-node (or steamworks.js) → init with our App ID, then expose to the game through preload:
//   achievements, cloud saves, rich presence, lobbies (invite friends) and P2P messages for co-op.
// Until we have a Steamworks App ID this returns null and the game runs fine without Steam.
function initSteam() { return null; }
module.exports = { initSteam };
