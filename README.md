# CookieDelicieux 🍪

A chocolate chip cookie, ray-marched in real time and drawn in ASCII characters,
in a native window. Written in [Axle](https://github.com/Axle-lang/Axle) on top of
[smalt](https://github.com/Axle-lang/smalt), with no GPU and no image, model or
texture file: the whole cookie is procedural.

![The cookie in ASCII](docs/ascii.png)

The same scene with `--sans-lettres` ("without letters"):

![The cookie without letters](docs/no-letters.png)

And yes, someone took a bite:

![Close-up of the bite](docs/bite.png)

## The animated world

`--monde` ("world") leaves the characters behind: the same cookie, now a giant hot-air
balloon over a floating village, in flat cartoon colours with inked outlines.

![The cookie as a balloon over the village](docs/world.png)

It is real-time 3D through smalt's Vulkan renderer, and still has no image, model or texture
file. There are four moods, `crepuscule`, `aurore`, `jour` and `nuit`; `C` fades from one to
the next:

![The four moods](docs/world-moods.png)

```
target\biscuit.exe --monde
target\biscuit.exe --monde nuit
```

Without a Vulkan GPU it falls back to smalt's software renderer: same scene and animation,
but no outlines, painted sky, reflections or glow, and a much lower frame rate.

## Download

Each [release](https://github.com/ChocolatMilka/CookieDelicieux/releases) carries a
Windows `.exe`, which needs no installation, and a `.deb` for 64-bit Debian and Ubuntu
desktops. The package installs the `cookiedelicieux` command and a menu entry:

```
sudo apt install ./cookiedelicieux_*_amd64.deb
```

## Build and run

You need the Axle compiler; the project is built with version 0.25.0. On Linux, also
install `libx11-dev` and `libasound2-dev`.

```
git clone --recursive https://github.com/ChocolatMilka/CookieDelicieux
cd CookieDelicieux
axle build -O 3
target\biscuit.exe        # Linux: target/biscuit
```

`--recursive` matters: smalt is a git submodule, and it has a submodule of its own.
If you already cloned without it, run `git submodule update --init --recursive`.

### Options

| Option | Effect |
|---|---|
| `--sans-lettres` | start with solid pixels instead of characters, help hidden |
| `--snap [pitch yaw zoom size]` | render to `biscuit.bmp` and quit; angles in radians, `size` from 0 (smallest characters) to 3 |

When combining them, put `--snap` first:
`target\biscuit.exe --snap 0.5 5.0 2.0 1 --sans-lettres`

For the animated world:

| Option | Effect |
|---|---|
| `--monde [mood]` | open the animated world; `crepuscule` by default |
| `--logiciel` | force the software renderer |
| `--sans-lettres` | start with the help hidden |
| `--snap [--instant seconds]` | render one moment to `biscuit.bmp` and quit |

### Controls

The on-screen help is in French.

| Input | Action |
|---|---|
| Drag / arrow keys | rotate |
| Mouse wheel | zoom |
| `L` | toggle letters |
| `T` | character size |
| `C` | colours: cookie, green, grey |
| `Space` | pause the automatic rotation |
| `R` | reset the view |
| `F12` | save a screenshot to `biscuit.bmp` |
| `H` | toggle the help |
| `Esc` | quit |

In the animated world:

| Input | Action |
|---|---|
| Drag / arrow keys | move around the village |
| Mouse wheel | zoom |
| Right-drag | spin the cookie |
| `C` | next mood |
| `Space` | stop the camera's slow sway |
| `R`, `F12`, `H`, `Esc` | as above |

## How it works

1. **Baking** (`src/cookie/dough.axle`): at startup, noise and Voronoi cells are baked into
   640 × 640 maps holding the outline, cracks, chips, sugar, browning, bite and
   cooling-rack marks.
2. **Tracing** (`src/cookie/trace.axle`): each ray is sphere-traced through a rounded disc
   displaced by those maps, then lit with soft shadows, cavity shading and highlights
   on the chocolate. The crumb inside the bite uses 3D noise.
3. **Printing** (`src/ascii/print.axle`): each character cell gets 2 × 3 rays. The character
   is picked by *shape*, not only by density: the one whose ink is spread most like the
   light in the cell. That keeps edges and cracks sharp.

Frames are split into bands of rows and rendered in parallel on the CPU.

The animated world reuses step 1, then turns the maps into a mesh and hands everything to
the GPU: `toon.frag` draws timber, windows, tiles and waves from each face's coordinates,
`sky.frag` paints the clouds, and `ink.frag` traces outlines where the depth jumps.

### Source layout

```
src/main.axle     picks one of the two programs
src/core/         noise, vectors, command line
src/cookie/       the cookie itself: baking and ray tracing
src/ascii/        the ASCII program: glyph atlas, printing, window
src/world/        the animated world: modelling kit, village, cliffs, boats, balloon, moods
shaders/world/    its GLSL, compiled into src/world/shaders.axle
```

After changing a shader, run `tools/build_shaders.sh <path to glslang>` and commit the
result; an ordinary build needs only the Axle compiler. Code comments are in French.

## Releasing

Push a version tag; GitHub Actions builds, tests and publishes both files:

```
git tag v1.0.0
git push origin v1.0.0
```

## Credits

[smalt](https://github.com/Axle-lang/smalt) (MIT) provides the window, input, timing,
framebuffer and font.
