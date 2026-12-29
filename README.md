# Slice Squad

A party game for one to four people. A phone camera tracks everyone's hands, and each player slices fruit in their own part of the screen. Made to be mirrored to a TV.

## Run it

Browsers only allow the camera on `https://` or `localhost`, so serve the folder instead of opening the file directly:

    python3 -m http.server 8000

Then open `http://localhost:8000`. To play on a phone, host the folder on any static HTTPS host.

## Play

1. Mirror the phone to the TV and turn it sideways, back camera facing the players.
2. Tap **Start camera**, then stand side by side about 3 metres back.
3. Raise a hand to join. Rounds last 60 seconds.
4. Raise both hands on the results screen to play again.

Fruit is worth 10 points, a glowing mango 50, and a bomb costs 30. Quick slices in a row add combo points.

**Fast mode** slices with any movement, for phones that can't run hand tracking. **Play by touch** needs no camera.

## Files

- `index.html`: the game
- `tracker/worker.js`: finds people in each camera frame, on the device
- `tracker/people.*`: Google's MoveNet MultiPose model (Apache 2.0), as packaged in `@vladmandic/human-models` (MIT)
- other files in `tracker/`: TensorFlow.js 4.22.0 (Apache 2.0)

Camera video is processed on the device. It is not recorded or uploaded.
