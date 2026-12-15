# YOLO27 home-screen icons, 3D versions (kept aside)

The four icons of johnnie/public/trips/yolo/icons (palm, plane, pin, suitcase) rebuilt in Blender with the same
compositions, each in the four app colours (t teal, r red, g green, p purple). The coloured part is a material,
so nothing else in the picture changes between colours. Not used by the app: the painted originals are.

- `renders/<name><c>-512.png`: finished renders. `renders/<name>-sheet.png`: the four colours side by side.
- `studio2.py`: shared backdrop, lights, camera and colour values.
- `<name>.py <colour> <resolution> <samples> <out.png>`: one scene each. They expect `studio2.py` on the import
  path (they add a scratch folder to `sys.path`; point that at this folder). `pin.py` uses `maptex2.py` for its map.
- `post.py <name>`: downscales 1024px masters to 512, 192 and 180 and builds the sheet.

Needs Blender as a Python module (`pip install bpy`, 5.3 used), Cycles on CPU, about 2 to 6 minutes per 1024px image.
