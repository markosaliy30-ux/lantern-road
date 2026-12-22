# Lantern Road

A 3D medieval game in one web page: walk a lantern-lit road, visit two towns, earn or ruin your honour, change your looks at the barber-surgeon's, and fight the Ashen Warden at the Last Gate.

Plays in Chrome on a computer, with on-screen buttons on phones and tablets. Up to four friends can play together with a room code. It needs an internet connection to load. Contains cartoon blood and dismemberment.

| Key | What it does |
| --- | --- |
| WASD or arrows | Move (hold Shift to run) |
| Mouse drag, scroll | Look, zoom |
| Space | Jump |
| C or E | Roll |
| R | Draw or put away the sword |
| Click or F | Slash |
| V | Stab |
| G | Jump slash |
| Q or right mouse button | Guard |
| T | Greet, kneel at a grave, or sit in the barber's chair |
| M | Map |
| Esc | Menu and settings |

If it runs slowly, press Esc and lower **Quality** in Settings.

## Playing with friends

One player opens **Multiplayer**, presses **Host a room** and shares the five-letter code. The others open **Multiplayer** and type it in. The host's game runs the world, so the host should keep the page open and in front.

Players connect directly to each other, so their computers can see each other's internet address. Only share codes with people you know. A public PeerJS server introduces the players.

## Changing the game

Edit the files in `source/`, then run `python3 build.py` to remake `index.html`.

## Credits

- 3D library: [three.js](https://threejs.org) (MIT)
- Connecting players: [PeerJS](https://peerjs.com) (MIT)
- Sounds and music: Kenney, SFX Kit by Wyzowl and cynicmusic (all CC0), plus some made for this game
- Voices: made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0)
- Map lettering: IM Fell English SC (SIL Open Font License, in `source/fonts`)
