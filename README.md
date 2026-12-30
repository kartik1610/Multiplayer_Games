# Multiplayer Games

**Play:** https://kartik1610.github.io/Multiplayer_Games/

## Slice Squad, Street Sprint and Hole in the Wall

Three party games for one to four people, with a phone camera as the controller. Made to be mirrored to a TV. Pick the game on the first page.

- **Slice Squad**: slice flying fruit with your hands and dodge the bombs.
- **Street Sprint**: run on the spot to race a runner who carries a car round the waist. Knees drive it, pumping your arms adds speed, and raising both hands with a full meter gives a turbo. 250 metres, and the race ends 30 seconds after the first finisher.
- **Hole in the Wall**: pick 5, 10, 15 or 20 walls. Each slides at you with a pose cut out, a little faster than the last, and the poses move from simple arms to legs, squats and leaning. Copy the pose and hold it to get through. Better matches and clean runs score more. With three or more people on one camera, only poses that need little elbow room come up.

## Run it

Browsers only allow the camera on `https://` or `localhost`, so serve the folder instead of opening the file directly:

    python3 -m http.server 8000

Then open `http://localhost:8000`. To play on a phone, host the folder on any static HTTPS host.

## Play

1. Mirror the phone to the TV and turn it sideways, back camera facing the players.
2. Tap **Start camera**, then stand side by side about 3 metres back.
3. Raise a hand to join. A game takes about a minute.
4. Raise both hands on the results screen to play again.

Set names with **Player names**. People get them in the order they raise a hand, and keep the same colour for the whole session.

## Play with another home

1. One phone taps **Play online**, then **Create room**, and shares the six-character code (or uses **Invite**).
2. The other phone taps **Play online**, enters the code and taps **Join room**.
3. Someone in each home raises a hand. Up to four players in total.

Both homes see and hear each other. Each phone judges its own players, so a slow connection doesn't cost anyone a slice. Phones find each other through the public PeerJS service, then connect directly, or through a relay when a network blocks that.

If joining says the networks don't allow a direct call, add a TURN relay under **Play online > Relay settings**. Only one of the two phones needs it. The login is stored in that browser, never in this repository.

Fruit is worth 10 points, a glowing mango 50, and a bomb costs 30. Quick slices in a row add combo points.

**Fast mode** plays Slice Squad and Street Sprint with any movement, for phones that can't run hand tracking. Hole in the Wall needs tracking or touch. **Play by touch** needs no camera.

## Files

- `index.html`: the first page, shared parts and Slice Squad
- `run.js`: Street Sprint
- `street.js`: the painted street, crowd, cars and runners for Street Sprint
- `wall.js`: Hole in the Wall, its poses and its painted stage
- `online/room.js`: rooms, video and voice between two phones
- `online/peerjs.min.js`: PeerJS 1.5.4 (MIT)
- `tracker/worker.js`: finds people in each camera frame, on the device
- `tracker/people.*`: Google's MoveNet MultiPose model (Apache 2.0), as packaged in `@vladmandic/human-models` (MIT)
- other files in `tracker/`: TensorFlow.js 4.22.0 (Apache 2.0)

Nothing is recorded. Camera video stays on the device unless you play online, when video and voice are sent, encrypted, to the other home only.
