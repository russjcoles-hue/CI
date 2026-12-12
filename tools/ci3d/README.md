# 3D art for the CI Game

The 3D characters and board pieces are modelled in code (signed distance functions), meshed and rendered in Blender,
then cut into layers the game stacks and tints. Nothing here runs when the game builds: the finished images live in
`skin/3d`, and these scripts are only needed to change or add art.

Needs Blender's Python module (`pip install bpy`), numpy, scikit-image, scipy, OpenEXR and Pillow.
Renders and caches go in `tools/ci3d/work` (or `$CI3D_WORK`), which isn't kept in git.

    python build.py heads body:average body:slim body:broad    # one job per argument
    python build.py hair:round extras:round hats:round           # ...and the same for oval, wide, square, long
    python post.py                                               # raw renders -> layers (tint layers keep shade and shine)
    python ship.py                                               # layers -> skin/3d/*.webp and skin/3d/layers.js
    python props.py dice notes tile tray && python ship_props.py # board pieces -> skin/3d/props
    python counters.py && python ctr_post.py                    # the 12 counters -> skin/3d/ctr and counters.js
    python scenes.py && python ship_scenes.py                    # the improvement scenes -> skin/3d/scenes
    python hs_scenes.py && python sl_scenes.py && python ship_scenes.py   # ...and the HSEQ and Senior Leadership boards' scenes
    python menu_rooms.py && python ship_menu.py                 # the main menu's three rooms -> skin/3d/menu
    python menu_anim.py && python ship_menu_anim.py             # ...and what moves in them -> skin/3d/menu/mv_*, menu3d.js

- `models.py` has every head, hairstyle, top, bottom, shoe, hat and pair of glasses.
- `counters.py` has the counters (signed distance shapes, like the characters); `scenes.py` builds each square's scene from
  bevelled blocks, one function per square, with a stage number for how far up the ladder it is.
- `hs_scenes.py` and `sl_scenes.py` do the same for the HSEQ and Senior Leadership boards, reusing `scenes.py`'s blocks;
  `sl_kit.py` is the office kit (furniture and wall boards with real structure), `hs_dress.py` the site and room kit
  that fills each HSEQ scene out round its story;
  `menu_rooms.py` renders the main menu's rooms with a perspective camera; `menu_anim.py` renders what moves in them
  (forklifts, the things people hold, the HSEQ barrier on its own to draw over the forklift) from the same camera,
  and works out where the desk monitor, days-safe board and boardroom screen sit so the menu can draw on them.
- `build.py` skips anything already rendered; delete its files in `work/raw` (or set `FORCE=1`) to redo it.
- Tint layers store shading in red and shine in green, so the game can recolour them to any skin, hair or clothes colour.
