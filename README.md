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
`src/core/` holds the noise, vector and command-line helpers, and `src/ascii/viewer.axle`
the window, input and main loop. Code comments are in French.

## Releasing

Push a version tag; GitHub Actions builds, tests and publishes both files:

```
git tag v1.0.0
git push origin v1.0.0
```

## Credits

[smalt](https://github.com/Axle-lang/smalt) (MIT) provides the window, input, timing,
framebuffer and font.
