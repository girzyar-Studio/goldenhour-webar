v3.9 changes: (a) loading screen (navy panel, coaster, progress bar, Start AR) replaces the black screen, like the Unity build; it stays until the camera is live. (b) soundtrack = client's mix (theme + 'Adding ice in glass' 2.8 s + 'Pouring_Ice' 4.1 s + 'Pouring only' 9.5 s, already in the mix) PLUS 'Pouring _ Soda' added at 19.9 s with the last pour (it was missing from the client's mix).

v3.8 changes: (a) glass leans toward the viewer as the phone looks down (no more thin panel between side and top view); (b) audio = client's full soundtrack (music + ice + pour effects, audio/soundtrack.mp3) locked to the video; drift >0.25 s corrected.

v3.8 = v3.1 (stability code untouched) + MUSIC + CLIENT LOGO (sticks to glass, whole, while filling) + TOP VIEW + GLASS TURNS WITH THE USER
=================================
Unchanged from v3.1: FOV fix, stability filter, camera startup, tracking, quad. Added only:
 - logo-overlay.png: client logo layer, card-aligned (same geometry as the drink), visible only where the video shows glass.
 - audio/theme.mp3 background music (see below).
- top.mp4: client top-down pour video, shown only when the phone looks nearly straight down (crossfade 66-80 deg elevation). The glass front/logo turns with the user (yaw only, base fixed).

v3.1 + MUSIC ONLY
=================
Identical to v3.1 (FOV fix + stability filter, no other changes). Added: audio/theme.mp3 (client SUMMER IS BLONDE theme, loops), started from the Start tap,
plays while the coaster is tracked, pauses when lost/hidden, restarts on Replay, "Sound on/off" button.

Golden Hour - MindAR fixed quad - v3 (camera-FOV fix)
=======================================================
Still direct MindAR 1.2.5 + Three.js. Muted. Fixed upright side-view card only (no top-view transition,
no camera-facing rotation). Camera startup, canvas/video stacking, error messages, tracking settings
(filterMinCF .001, filterBeta 1000, warmupTolerance 3, missTolerance 1) and the quad geometry are UNCHANGED from v2.

WHAT CHANGED (one cause, one patch)
  MindAR 1.2.5 hard-codes a 45 degree vertical field of view for the *frame height*. In portrait the frame height is the
  long side, so a phone was treated as a 45 degree camera (focal ~773 px at 640 px tall); the same camera in landscape got
  ~58 degrees. Real phone main cameras are ~63-67 degrees across the long side. The coaster is registered correctly either
  way (it lies in the image plane) but anything standing OFF the plane - the glass - is scaled and leaned wrongly, and the
  error changes as you move closer, which reads as "the glass changes size".
  v3 uses one orientation-independent focal length from the frame's long side. Default 65 degrees.
  Patch location: vendor/mindar/controller-mGt1s8dJ.js, search "JWB PATCH". Both pose estimation and the render camera
  derive from that one value, so they stay consistent.

CALIBRATING FOR A PHONE (30 seconds)
  Open the page with ?fov=65&debug=1 (try 58, 65, 70). Hold the phone ~2 coaster-widths away, paused/steady, then move in
  slowly to ~1.3 widths. Pick the value where the glass keeps the same height relative to the coaster:
    glass looks too SHORT / shrinks when you get close  -> raise fov (e.g. 70)
    glass looks too TALL / stretches when you get close -> lower fov (e.g. 58)
  ?fov=57.9 reproduces the stock MindAR landscape value exactly. Valid range 35-100.

STILL-FRAME CHECK (?freeze=14.5)
  Holds the drink on one full-glass frame once tracking starts, so anchoring and scale can be judged without animation.
  Replay resumes normal playback.

DIAGNOSTICS (?debug=1, or window.quadDiagnostics() in the console)
  Distance in coaster-widths, camera elevation, how much of the card faces you ("card visible %", EDGE-ON below 35%, BACK
  when you are behind it), largest frame-to-frame size step, steps >15%, and a log of every reacquisition with the distance
  before/after. Read-only: it does not change rendering.

STABILITY FILTER (v3.1, ?smooth=0 turns it off)
  MindAR's own filter never smooths distance (its translation values are in ~1000 px units against a beta tuned for ~1), so
  per-frame depth noise made the glass pulse. v3.1 adds a median-of-3 + velocity-adaptive One-Euro filter on distance, direction
  and orientation, reset on every (re)acquisition. HUD/quadDiagnostics show 'raw' step stats (before filter) vs 'shown'.
  If the glass still pulses, send quadDiagnostics() from ?debug=1 (raw vs shown max step) - it tells which side the jitter is on.

KNOWN LIMITS (not fixed, by design)
  * Upright flat card: from straight overhead (elevation > ~70 degrees) or from the side (azimuth ~90 degrees) it is edge-on.
    From behind it is mirrored. See the viewing-range table in the report.
  * When part of the coaster leaves the frame (closer than ~1.5 coaster-widths) MindAR's pose is biased (about 7-9% in
    depth in synthetic tests) until the whole coaster is visible again.
  * The video keeps playing while tracking is lost (unchanged).
  * Tested synthetically on desktop Chrome only. Real-phone behaviour, printed vs phone-screen artwork, and zero-jitter are
    NOT verified.

v3.10 (stability)
- Everything from v3.9 kept (logo, yaw turn + lean, top view, soundtrack, loading screen).
- Added: render-rate follower after the v3.1 filter. The glass glides between tracker updates (about 45 ms, auto-shortens on fast moves) instead of hopping.
- ?disp=0 turns the follower off (A/B test). ?smooth=0 turns the v3.1 filter off. Version label top-right: v3.10.

v4.0 (three products)
- One page, three products. Each is found by its own tracking target and plays its own video + soundtrack:
    target 0 = Pineapple cocktail (the real coaster, unchanged, with the top-view video)
    target 1 = T-Blonde   (videos/tblonde.mp4, audio/tblonde.mp3)  - DUMMY target: dummy-target-tblonde.png
    target 2 = B-Tamarin  (videos/btamarin.mp4, audio/btamarin.mp3) - DUMMY target: dummy-target-btamarin.png
- Everything from v3.10 is untouched: v3.1 stability filter, render-rate follower, logo on the glass, glass turns with the user, lean, loading screen, music sync.
- Top-view video: only the Pineapple product has one. T-Blonde / B-Tamarin keep the side glass (leaning) when looking down until the client sends top-view clips.
- To use the real images later: send the real target images (same square format), recompile with the MindAR compiler keeping target 0, replace targets.mind (order: coaster, T-Blonde, B-Tamarin).
- Soundtracks for the new products are built from the client theme + Pouring+Ice, Pouring only (x3) and Pouring+Soda placed on each video's timeline (README beats). The theme is 30 s, so it loops with a short crossfade and fades out at the end.

v4.1 (stability)
- v3.1 filter retuned: stronger smoothing when the phone is steady (still-cutoffs x0.5) and faster follow on real movement (speed gains x2). On the noisy test clip the shown size/position jitter dropped about 35% (0.43% -> 0.28%).
- ?smk=1&smb=1 in the URL restores the v4.0 filter values for A/B testing. Everything else (products, logo, turn, lean, top view, audio, loading screen) unchanged.

================ v4.2 ================
- Real client targets: 4 targets in targets.mind (0 original coaster, 1 T-Blonde, 2 B-Tamarin, 3 new Golden Hour design). targets_src/*.png = printable/reference images.
- Top-view videos for T-Blonde and B-Tamarin (videos/top-*.mp4); timing maps are estimates and can be tuned in app.js (topMap).
- Client audio mixes for T-Blonde / B-Tamarin (audio/*.mp3), synced to video.
- Look-alike coasters: matcher now picks the best-inlier target (vendor patch "JWB PATCH") instead of first match.
- Test only: ?forcetop forces the top view.
- Everything from v4.1 retained (filter, logo, yaw/lean, loading screen, sound button).

================ v4.3 ================
- Logo is now always visible while the coaster is tracked (all products, any time, side or top view). Nothing else changed.

================ v4.4 ================
- T-Blonde top view replaced with the new client top video (vanilla pod + dried lemon garnish); timing map re-aligned to the side video. Nothing else changed.

================ v4.5 (client feedback, 4 Dec) ================
- Recipe text for each cocktail appears (top-left) as each ingredient is poured; method line at the end.
- Glass kept upright: the lean-back was removed except a few degrees when almost top-down.
- Wobble: glass-turn follows the camera more calmly (bigger dead-zone, slower follow).
- Music: no longer pauses/seeks on every tracking drop; keeps playing up to 2.5 s without the coaster, small drift is corrected by speed not by jumping.
- Top view kept (client allowed removing it only if needed).

================ v4.6 (client feedback, 7 Dec) ================
- Music gate: the soundtrack plays only while the drink is visible (coaster tracked and glass/top view facing the camera); stops 0.35 s after it disappears, resumes in sync.
- Optional product lock: ?p=golden | ?p=b | ?p=t looks only for that coaster (use a different QR link on each coaster) so look-alike coasters cannot be mixed. Without ?p= all coasters are recognised.

================ v4.7 ================
- Video guard: after a product switch the glass stays hidden until the new product video has loaded, so frames of the previous product can never show under the new recipe text.

================ v4.8 (client feedback, 8 Dec) ================
- Music keeps playing from side angles (visibility threshold lowered, tracking drops bridged for 1 s).
- Glass held exactly upright (90 degrees to the coaster); lean removed.
- Recipe card has a minimise (-) / maximise (+) button so the video can show full.

v4.9 - Recipe card restyle
- Recipe card now matches the coaster theme: navy header (RECIPE kicker in yellow, product name in white condensed caps), cream body, yellow rule, amount in bold navy with ingredient name, dashed row separators, italic method line with yellow accent.
- Minimise button: 30px yellow circle with navy chevron, vertically centred and right-aligned in the header; chevron flips when minimised.
- Nothing else changed (tracking, music, glass, logo, top view untouched).
