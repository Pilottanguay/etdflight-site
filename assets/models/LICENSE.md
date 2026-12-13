# 3D models

## jet.glb

- Model: "Bombardier_Challenger_300_final"
- Author: SnowCrow (https://sketchfab.com/SnowCrow)
- Source: https://sketchfab.com/3d-models/bombardier-challenger-300-final-2aa5c1d1004940909f13b184b02ea612
- License: Creative Commons Attribution 4.0 International (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/
  Commercial use allowed; the author must be credited (footer of every page: "3D model: … by SnowCrow, CC BY 4.0").
- Downloaded: 2026-12-12 (glTF from Sketchfab, original files and the author's license.txt in `source/`).

Changes from the original: parts renamed (fuselage, wing, fin, gear_*, …; landing-gear nodes carry `extras.gear = true`
so the gear can be hidden), duplicate data removed, vertices welded and quantized, meshopt compression
(EXT_meshopt_compression + KHR_mesh_quantization: load with GLTFLoader + MeshoptDecoder).
Geometry unchanged: 61,421 triangles, 47 meshes, 1 material, no textures. Size 636 KB (original 2.1 MB).
Units: metres, Y up, nose towards +Z, wheels on y = 0. The ETD livery is applied in the page, not in the file.
