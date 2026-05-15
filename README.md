# Robot Stage - Technical Notes

This project is a compact 3D scene built with Three.js, inspired by the assignment template architecture (`App` class + `Resources` loader + render loop + optional post-processing).

## Architecture alignment with `assignmenttemplate`

I refactored the app to follow the same modular pattern:

- `src/App/index.js`: app bootstrap, renderer setup, global events, loop.
- `src/App/store/index.js`: shared runtime state (`gl`, `scene`, `camera`, `size`, `uniforms`, helpers).
- `src/App/Time/index.js`: centralized delta/elapsed update.
- `src/App/Mouse/index.js`: static/smoothed normalized mouse values.
- `src/App/Camera/index.js`: camera class with `resize()` helper.
- `src/App/Postprocessing/index.js`: composer + passes wrapper.
- `src/App/Stage/index.js`: scene content (model, shader mesh, lights, interactions).
- `src/App/Stage/shaders/energy/vertex.js` and `src/App/Stage/shaders/energy/frag.js`: separated GLSL modules (template-style shader split).
- `src/App/Resources/index.js`: asset map + async loader pipeline.

Minor convention alignment:

- `store.resouces` key is present (same typo as template for compatibility), and `store.resources` is also kept as alias.
- `App` now exposes template-like proxy methods `onMouseMove(v)` and `onWheel(state)`.

## What I implemented

- HDRI-based environment lighting (`royal_esplanade_1k.hdr`) plus explicit direct lights.
- One real shadow-casting light (`DirectionalLight`) with meshes configured for shadowing.
- Multiple interactions:
  - Button click triggers robot animation + scene mode switch.
  - Raycast click on the floor ring toggles a cinematic focus mode (camera + light + bloom animated with GSAP).
  - Mouse move drives subtle parallax and key-light movement.
  - Mouse wheel adjusts bloom intensity in a clamped range.
- One custom `ShaderMaterial` (animated energy sphere around the robot) with custom vertex displacement and fresnel/scanline logic.
- Coherent post-processing (`UnrealBloomPass`) to support emissive ring/shader glow style.

## Lighting choice: HDRI + lights (and why)

I kept the HDRI because it gives quick, physically plausible reflections and broad ambient detail on metallic surfaces. Using only manual lights would need more setup for the same "studio" feel.

I still added direct lights because HDRI alone does not give controlled hero shadows and dramatic key/fill shaping.

- `HDRI` role: believable global reflections + ambient mood.
- `DirectionalLight` role: strong readable shadow and art-directed directionality.
- `AmbientLight` role: lift very dark areas slightly to avoid crushed blacks.

## Filesize decisions

- Current HDRI is `royal_esplanade_1k.hdr` (~1.6 MB in `public/`), which is a practical balance:
  - 2k/4k would look slightly sharper in reflections but cost more bandwidth and memory.
  - 1k is enough for this scene scale and camera distance.
- Shadow map set to `1024` instead of `2048` to reduce GPU cost while keeping acceptable softness.
- DPR is clamped to `[1, 2]` for predictable performance on high-density screens.

## Color management and render correctness

- Renderer output color space set to `SRGBColorSpace`.
- Tone mapping set to `ACESFilmicToneMapping` with adjustable exposure.
- Proper resize handling updates renderer/composer/camera.
- Antialiasing enabled.
- Post-processing is used intentionally (bloom for emissive objects), not random.
- Shader mesh uses `DoubleSide` because the shell is semi-transparent and should read from all angles.

## Shadows

Shadows are enabled and intentionally used:

- Light: `DirectionalLight.castShadow = true`.
- Meshes: robot + ring + ground are marked with `castShadow` / `receiveShadow` where relevant.
- Ground receives shadow to anchor the subject and improve depth perception.

## Notes about simplicity

I kept the scene intentionally small and readable:

- one hero model,
- one custom shader effect,
- one coherent post-effect,
- and a few interactions that clearly demonstrate event handling + GSAP animation.

This keeps the project easy to understand while still covering many assignment concepts.
