# Lantern Road

A 3D medieval game in one web page: walk a lantern-lit road, visit two towns, earn or ruin your honour, change your looks at the barber-surgeon's, and fight the Ashen Warden at the Last Gate. Climb the mountain in the north-west to the wizard's tower and see the whole land from its lookout. Day turns to night, and something in the Dark Wood only comes out after dark. In the south-west lies a great mere with a whirlpool in it. What is underneath is for you to find.

Plays in Chrome on a computer, with on-screen buttons on phones and tablets. Up to four friends can play together with a room code. It needs an internet connection to load. Contains cartoon blood, dismemberment, muffled screams, scary chases, jump scares and a bright flash.

| Key | What it does |
| --- | --- |
| WASD or arrows | Move (hold Shift to run) |
| Mouse drag (either button), scroll | Look, zoom |
| Z | Hold the view over your shoulder, and let it go again |
| Space | Jump; swim up |
| C or E | Roll; dive down |
| R | Draw or put away the sword |
| Click or F | Slash |
| V | Stab |
| G | Jump slash |
| Q | Guard |
| X or L | Light the torch or put it out |
| T | Greet, kneel at a grave, sit in the barber's chair, or look out from the tower |
| N | Talk to friends, or mute your microphone (when voices are on) |
| M | Map (scroll to zoom in on yourself) |
| Esc | Menu and settings |

There are cheat codes too: they are listed under **Settings > Cheats**. When friends play, the host decides whether they may use them.

The game draws at most 60 frames a second; **Frame limit** in Settings lifts that. If it runs slowly, press Esc and lower **Quality** in Settings. The speed test there says what is holding it back. On a laptop, plug it in or turn off Energy Saver in Chrome's Performance settings, which can hold pages to 30 frames a second.

## Playing with friends

One player opens **Multiplayer**, presses **Host a room** and shares the five-letter code. The others open **Multiplayer** and type it in. The host's game runs the world, so the host should keep the page open and in front.

Players connect directly to each other, so their computers can see each other's internet address. Only share codes with people you know. A public PeerJS server introduces the players.

### Voices

In a room, each player can turn on voices from the **Multiplayer** page of the menu. The browser asks to use the microphone. Friends hear you when you are near them, and so do the monsters. Voices are off until you turn them on, go straight between the players, and are never recorded.

## The vale

A signposted path near Brackenford leads through an open gorge to a great mountain lake, 740 metres across and nearly 400 deep: one world, one map, no loading. It is deep, it is darker the deeper you go, and it is not empty. Pick moonbells and brew them in the cauldron on the shore to breathe under water, and look on the islands for a light.

## Changing the game

Edit the files in `source/`, then run `python3 build.py` to remake `index.html`.

## Credits

- 3D library: [three.js](https://threejs.org) (MIT)
- Connecting players: [PeerJS](https://peerjs.com) (MIT)
- Sounds and music: Kenney, SFX Kit by Wyzowl and cynicmusic (all CC0), plus some made for this game
- Monsters, screams, lake and cave: recordings from [freesound.org](https://freesound.org) (all CC0), listed in `source/sounds/SOURCES.md`
- Photograph of Great Britain and Ireland: NASA Goddard Space Flight Center (see `source/images/SOURCES.md`). NASA does not endorse this game
- Voices: made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0)
- Map lettering: IM Fell English SC (SIL Open Font License, in `source/fonts`)
