# Shoebox Racers

Toy cars on plastic track, racing around twelve giant rooms. Win races, open prize boxes, and build a car out of more than 150 parts.

**Play: https://daysanew.github.io/shoebox-racers/**

Made for phones, held either way up. No app store, accounts, ads or purchases. The corner-arrows button at the top plays full screen. iPhones only allow that from the home screen, so there the button shows how to add it. After the first visit it also works offline. The button with four colored tiles on the first screen goes back to the page with all the games, https://daysanew.github.io/.

## Playing

- The car drives itself forward. Steer with the arrows, tap the item button to use what you picked up.
- Hold **Drift** through a corner and let go for a boost. A longer drift gives a bigger one.
- On Easy, a steering helper keeps you on the road. It can be switched off, and Medium and Hard start with it off.
- Two rooms are open at the start. Finish in the top three to open more. Win a room and you can race it backwards.
- Cups are three or four rooms in a row, with points for each race. You can stop half way and finish later.
- The sticker book has 29 small goals that pay coins.
- Some rooms have their own tricks: slippery ice, springs to bounce on, and low gravity on the moon.
- Time Trial has medals to beat, and lets you send a friend a link to race against your ghost.
- Up to four drivers can share a phone, each with their own garage.

On a computer: arrow keys or A/D to steer, Space to drift, Enter or the up arrow for items, H to honk, P to pause.

Progress is saved in the browser on that phone. Clearing the browser's site data clears it.

## Working on it

Plain JavaScript modules, no build step. Serve the folder with any static web server and open it.

- `npm test` checks the tracks, handling, difficulty, saves, cups, stickers and ghost links (Node 20 or later).
- `node test/bots.js` prints how simulated players of different skill get on in every room, both ways round. It takes about two minutes.
- `node test/handling.js` puts numbers on how the car steers.
- `test/gallery.html` shows every car part.
- Add new parts at the **end** of the lists in `js/parts.js`, and new rooms at the end of `js/tracks.js`; ghost links store their positions.

Uses [three.js](https://threejs.org) (MIT) and the fonts Bowlby One and Atkinson Hyperlegible (OFL). Licences sit beside the files.
