# SurpriseX reference-video update

This update keeps the existing split Render project, API, database models, payment flow,
admin panel, templates, and existing proposal/hug videos.

## Viewer changes
- Reduced the museum viewport size on desktop and mobile.
- Changed the room camera to orbit from inside the room, so the photo walls remain visible
  from different stopping angles.
- Slowed continuous rotation and removed the short auto-stop. Visitors can stop or resume
  rotation at any angle, or drag the room to choose a view.
- Loads the two bundled GLB characters and plays their walk-in and idle animations.
- Replaced the black idle LED panel with a designed museum title card.
- Sized the LED screen for the portrait 9:16 proposal and YES/hug videos.
- Removed floating speech bubbles that covered the room; the message/video stays on the
  in-room screen.
- Added a final-page “Create Your Own Experience” link back to the SurpriseX homepage.

## Verification performed
- Checked the supplied reference video metadata and representative frames.
- Confirmed both bundled GLB files contain Idle, Walk, and Run animation clips.
- Confirmed both project videos are present and are portrait H.264 MP4 files.
- Ran Node syntax checks on the backend, frontend scripts, and 3D modules.

A live browser/WebGL test against the deployed API was not possible in this build environment.
The Render static-site build still runs `npm install && node scripts/build-frontend.js`,
which copies Three.js into `public/vendor/three`.
