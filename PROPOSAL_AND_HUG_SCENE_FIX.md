# Proposal + hug scene fix

- The `From` name (`names.first`) and recipient name (`names.second`) are now shown as
  floating name tags above the corresponding 3D characters.
- When the proposal starts, the male character performs a kneeling proposal pose while
  `proposal.mp4` plays on the room's LED screen.
- When YES is selected, the couple performs a lift-and-embrace animation while
  `yes-hug.mp4` plays on the same LED screen.
- Restarting the story resets both characters to their starting positions and idle poses.
- The external HTML video panel remains hidden; the videos are shown in the in-room LED.

Validation: Node syntax checks passed for the server, routes, admin auth, app, admin,
viewer, and both 3D modules. The live Render/browser/WebGL interaction still needs a
real-device smoke test after deployment.
