# CABTRIX Free Build — 3D printing phase 1

Use **Import 3D file** to select STL or OBJ from a local Downloads folder or mounted USB drive; no network upload is needed to read the file. Specify source units and up axis before importing. The mesh is represented in millimetres and can be positioned, rotated, resized and saved with the asset. Parametric bores are disabled on imported triangles. Imports are limited to 25 MB and 50,000 triangles each.

Under **3D Print**, select a single solid, set its orientation using the existing rotation controls, check its mesh, and export a binary STL. Export places the selected solid on Z=0 in printer coordinates and rejects open/non-manifold/degenerate geometry and blind bores represented by overlapping preview slices. The basic mesh check does not prove printability or detect self-intersections. Imported textures are not preserved. Multiple solids are not Boolean-unioned.

## Custom printer profiles

In **3D Print → Add custom printer**, give each FDM printer a name, manufacturer, model, usable rectangular X/Y/Z build volume, nozzle/filament diameters, origin, connection method, firmware, and optional serial baud rate. Multiple profiles can be saved, edited, selected and removed. These settings are stored locally on the current device/browser, not synced to accounts. Unknown firmware and connection are allowed; no device is contacted. **Check model** uses the selected profile and the selected component’s actual rotated print dimensions to identify any exceeded axes. This is a geometric envelope test only; brim, support, machine clearances, circular beds and non-FDM processes are not evaluated.

## Next phase: local slicer and printer bridge

After the printer make/model and connection type are confirmed:
- Choose a compatible slicer engine and review its distribution license. Package it locally with the Windows desktop build and invoke it with validated arguments, not shell interpolation.
- Extend the versioned custom printer profile with machine-specific motion limits, verified firmware dialect, material temperatures, feed rates, layer height, infill, support, and manufacturer-specified start/end sequences.
- Validate a model against the actual build volume before invoking the slicer; display generated layer geometry, time/material estimates reported by the engine, and G-code preview before allowing printing.
- Use an explicit, local printer transport adapter for the supported protocol. For USB serial, detect ports, require user selection, implement firmware-specific acknowledgements/error handling, timeouts and disconnect behaviour. Keep hardware I/O out of the web server and use a narrow Electron IPC interface with context isolation, sender validation and explicit user approval for a job.
- Do not stream commands, home, heat, move, or expose a Start button until the printer profile and transport are verified on the actual device. Never assume every USB connection is serial or that every supported printer accepts raw G-code.
- Test first with a simulation and then a small supervised print; check pause/cancel and reconnect behavior.

No slicer or printer driver is bundled in phase 1. No printer is contacted.
