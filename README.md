# Leafquill, Ceylon tea and spices (Compass Digital concept)

A sample landing page for a fictional tea and spice counter. Scrolling orbits a 3D tea chest
(three.js) through five chapters, then a tasting-tray gallery and a sentence-style order note that
turns into a packing slip sent to Compass Digital.

Live: https://compass-tea-spice.vercel.app/

## Run it

Static files, no build. Serve the folder with any static server, for example:

```
python3 -m http.server 4173
```

## Test

```
npm test
```

The tests check the HTML basics (title, description, canonical, images, contacts) and build the
3D scene in Node to check the camera path stays finite and clear of the chest.

## Files

- `index.html`, `style.css`, `script.js` (CONFIG with the contacts at the top)
- `path.js` camera path and story state, `world.js` the 3D scene
- `assets/vendor` three.js bundle, GSAP; `assets/fonts` self-hosted fonts
- `DESIGN.md`, `CREDITS.md`, `PROJECT-HANDOVER.md`
