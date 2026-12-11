# UFTO models — exported from the prototype

96 models in glTF binary format (`.glb`), which Godot 4 imports natively.

## Using them in Godot 4
1. Copy the whole `ufto_models` folder into your Godot project folder (e.g. `res://models/`).
2. Godot imports each `.glb` automatically. Drag one into a 3D scene, or double-click it to open its import settings.
3. Right-click a model → **New Inherited Scene** if you want to edit it or add scripts/collision.

## Conventions
- **Scale:** 1 unit = 1 metre (characters are about 2 m tall; the UFO is about 15 m across).
- **Forward:** models face **+Z** in the prototype. Godot's convention is that −Z is forward, so rotate them 180° on Y in Godot, or flip the forward direction in your movement code.
- **Look:** flat-shaded (faceted) normals are baked in. Materials are plain colours, with a few small textures for signs, faces and the checkered floor.
- **Moving parts:** every model is a hierarchy of separate pieces, not one merged mesh, so arms, legs, wings, the UFO ramp, the chest lid and the squid's tentacles are separate nodes you can rotate. There are no skeletons or animations; those would be added in Godot (or Blender).
- **Not included:** text labels, price tags and the 3D text signs float above models in the game. They're UI, so rebuild them in Godot as Label3D nodes.

## Folders
| Folder | Contents |
|---|---|
| characters | Shefusian (player), Splashiest, Flingling, Robonian, Camflon, Money Muncher, Great Squid Chef |
| creatures | 8 hunting animals + 3 dungeon enemies (Flii, Scowl, Bewmer) |
| plants | 8 fruit plants |
| buildings | houses for each race, General Store, 4 medic clinics, dungeon entrance (normal + conquered) |
| ufo | the UFO with its full kitchen, cockpit seats and ramp |
| props | chests, coin, money bag, rubble, vines, burrow |
| weapons | every weapon at every upgrade tier, plus the bomb |
| hats | all 11 hats |
| upgrades | armor, boots, grill, sign and thrusters at tiers 1–4, plus the radar dish |
