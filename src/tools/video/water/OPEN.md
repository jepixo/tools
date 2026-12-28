# Water: what is still open

- Without WebGPU (the WebGL2 fallback) the Ocean tornado draws, but its whirl does not turn the simulated water.
- A tap stream with air in it and solids shaped like a picture still run on the older engine.
- Ocean tornado: its live speed on a phone is not measured. "Sea climbs" has not been tried at both ends.
- Waves on a beach: the next wave can show briefly as a green curtain at the far end.
- The WebGPU engine cannot save and load its whole state yet, so a cache keeps pictures, not the simulation.
- The handles in the preview have no test of their own.
- Compared with LiquiGen: no two-way mixing with fire and smoke, no export of the water as a mesh.
