<a href="https://kelopronan.github.io/Website/"><img src="docs/clips/banner.webp" width="100%" alt="Devansh Tiwary, over slowly moving black metal"></a>

My portfolio. Every project gets its own page, its own header and its own bad jokes. Nine secrets are hidden in it, and one of them is a duck.

**[Open the site](https://kelopronan.github.io/Website/)** · [Resume](https://kelopronan.github.io/Website/resume.html) · [Resume as PDF](public/resume/Devansh-Tiwary-Resume.pdf)

<table>
<tr>
<td width="50%"><a href="https://kelopronan.github.io/Website/shooter.html"><img src="docs/clips/shooter.webp" alt="A game lobby with four operators in an overgrown courtyard, and an inventory of rifle skins"></a><br><b>Unity shooter.</b> A whole game lobby, with my projects as rifle skins and a playable aim trainer. The squad insults you, and they have a point.</td>
<td width="50%"><a href="https://kelopronan.github.io/Website/argus.html"><img src="docs/clips/argus.webp" alt="A 3D brain changes colour as it is poked, under an eye that follows the cursor"></a><br><b>ARGUS.</b> Poke the brain, move its personality sliders, and watch it move them back.</td>
</tr>
<tr>
<td><a href="https://kelopronan.github.io/Website/gradian.html"><img src="docs/clips/gradian.webp" alt="A map of the Gradian Engine lights up one frame's path as the page scrolls"></a><br><b>Gradian.</b> Follow one video frame through a C++ engine, without signing up for anything.</td>
<td><a href="https://kelopronan.github.io/Website/vortex.html"><img src="docs/clips/vortex.webp" alt="A grass hill in the wind, with a menu sitting on a cloud"></a><br><b>Vortex VFX.</b> Hold the grass to blow on it. The menu is a real ray-marched cloud, because a box was too easy.</td>
</tr>
<tr>
<td><a href="https://kelopronan.github.io/Website/kiln.html"><img src="docs/clips/kiln.webp" alt="The same film made in Kiln and in Remotion, with a handle wiping between them"></a><br><b>Kiln and G-Lang.</b> The same film made two ways: 103 lines against 602.</td>
<td><a href="https://kelopronan.github.io/Website/voiceguard.html"><img src="docs/clips/voiceguard.webp" alt="Pens on paper strips reshape a voice while a needle swings between human and synthetic"></a><br><b>VoiceGuard.</b> Drag the pens until your voice stops sounding human.</td>
</tr>
</table>

There's also an [old dashboard](https://kelopronan.github.io/Website/dashboard.html) you can query, and a [404 page](https://kelopronan.github.io/Website/lost) worth getting lost for.

## Run it

Needs Node.js 22 or newer.

```bash
npm install
npm run dev
```

## Poke around

No framework: HTML, CSS, JavaScript and Vite, with three.js for the 3D and Lenis for the scrolling. The cloud, the blue folds and the dust are written by hand.

| Look in | For |
|---|---|
| `src/worlds/` | one stylesheet and one script per page |
| `src/worlds/insults.js` | everything the shooter page says about you |
| `src/worlds/cloud.js` | the volumetric cloud |
| `tools/operators.mjs` | the script that sculpts the four operators, no 3D software involved |
| `src/lib.js` | the motion switch, scroll helpers and secrets counter |
| `docs/resume.html` | the one source for the resume page and the PDF |

Pushing to `main` deploys it to GitHub Pages.
