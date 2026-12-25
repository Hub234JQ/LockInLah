# Sounds

All sounds on LockInLah are made live in the browser. There are no audio files to download or credit.

| What | Where |
|---|---|
| Anime Jutsu (charge, throw, hit, domains, battle points) | `frontend/js/jutsu-sound.js` |
| Revi (wake, listen, send, answer, stop, error, room) | the Sound part of `frontend/js/noema.js` |

## Rules for a new sound

1. **Three layers.** A sharp start (under 30 ms), a body, and a tail in the shared room. One lonely tone is not a sound effect.
2. **Never the same twice.** Vary pitch, loudness and timing a little each time. If a sound is heard often, make a few versions and take turns.
3. **It follows the picture.** The charge sound follows the charge. A throw moves to the side it was thrown to. A hit plays when the hit is seen, not when the hand lets go.
4. **Leave space.** Quiet things step back when something big hits. Set a shortest time between repeats, and a limit on how many play at once.
5. **One material each.** Revi is paper and a small wooden harp. Rasengan is spinning wind. Chidori is chirps and cracks. Fireball is a fire being blown on. Hollow Purple is two drones that meet. Unlimited Void is bowed glass far away. Malevolent Shrine is a temple bell, a drum and steel.
6. **Small speakers.** Nothing important under 60 Hz. Keep the peak under 0.95.

## Do not use

- Rising glassy arpeggios, sparkles and "magic chime" runs
- A plain noise sweep as the whole sound
- A single sine or sawtooth sliding up or down
- Laser "pew", 8-bit coin, or a lone sub-bass boom
- Dark synth drones under a page

## Checking

Render the sound with an `OfflineAudioContext`, look at the peak and the picture of the sound, then listen on laptop speakers and on a phone.
