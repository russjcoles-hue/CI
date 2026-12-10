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

- `models.py` has every head, hairstyle, top, bottom, shoe, hat and pair of glasses.
- `build.py` skips anything already rendered; delete its files in `work/raw` (or set `FORCE=1`) to redo it.
- Tint layers store shading in red and shine in green, so the game can recolour them to any skin, hair or clothes colour.
