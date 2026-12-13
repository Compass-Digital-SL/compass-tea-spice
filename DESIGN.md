# Leafquill design

**Brand.** Leafquill, a fictional Ceylon tea and spice counter (Compass Digital concept). Character:
unhurried, fragrant, exact. Signature: a cinnamon-quill stroke and the stencilled chest marking.

**World.** A wooden tea chest on a round table in a pale room, with five curved photographs standing
in a ring round it. Light ground, never dark.

**Colour.** Ground `#F3F1E8`, raised `#FBFAF4`, hairline `#D9D8C8`, text `#1E2A1F` / `#4C5A4A` /
`#5E6A5B`. Accent tea-leaf green `#2F6B3A` (5.6:1 on the ground). Second accent cinnamon `#A0522D`
and clove `#6B3A2A`; ribbon `#8A3B26`.

**Type.** Gilda Display (headings, the sentence form), Rethink Sans 400/500 (body), Courier Prime
(the packing slip and figures).

**Scroll: orbit.** The story section pins for about seven screens. The camera orbits the chest; for
each chapter it swings out of the previous photo, holds beside the chest, then pushes straight into
the next photo. Along the way the lid opens (packing), cinnamon quills lift (spices), the lid shuts
and a ribbon ties the chest (gift). Drag turns the chest. The path is one pure function in
`path.js` (`cameraAt`, `storyState`), so it is tested in Node.

**Navigation: compass dial.** No top bar. A round dial in the bottom-left corner (bottom-right on
phones) shows a progress ring and a leaf needle that turns 45° per stop, with the current chapter
beside it. Pressing it fans eight stops out on a quarter arc.

**Gallery: tasting tray.** Six photos on a tilted tray (CSS 3D) that flattens as you scroll to it;
each opens in a viewer with previous/next.

**Form: a sentence with blanks.** "I'd like [250 g] of [Dimbula high-grown] tea, with [cinnamon
quills], packed in [a tea-chest tin] for [date]. The card reads [...]. From [name], on [phone]."
Submitting prints a packing slip (perforated edge, SAMPLE stamp) that goes to Compass Digital on
WhatsApp or by email. No prices, nothing paid.

**Still version.** Without WebGL2, on reduced motion or low-power phones, the chapters stack as
photo-and-text pairs with no pinning.
