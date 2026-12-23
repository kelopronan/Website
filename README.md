# Devansh Tiwary: portfolio

My portfolio site and resume. **[Open the site](https://kelopronan.github.io/Website/)** or **[read the resume (PDF)](public/resume/Devansh-Tiwary-Resume.pdf)**.

## What's on it

Every project has its own page, with its own look, an FAQ and one hidden extra.

| Page | What it covers |
|---|---|
| [Gradian](https://kelopronan.github.io/Website/gradian.html) | A live browser video studio, and the C++ engine that draws it |
| [Kiln and G-Lang](https://kelopronan.github.io/Website/kiln.html) | A video renderer and a short language for films, compared with Remotion on one film |
| [ARGUS](https://kelopronan.github.io/Website/argus.html) | My AI assistant: memory, reasoning, self-upgrades and simulated emotion |
| [Vortex VFX](https://kelopronan.github.io/Website/vortex.html) | A portfolio for a motion graphics editor, with a 3D grass hill |
| [VoiceGuard](https://kelopronan.github.io/Website/voiceguard.html) | A prototype that estimates whether a voice is cloned |
| [Unity shooter](https://kelopronan.github.io/Website/shooter.html) | A game in development, with a small range that shows combat feel |
| [Personal Database Dashboard](https://kelopronan.github.io/Website/dashboard.html) | An early project, on a page you can query |
| [Resume](https://kelopronan.github.io/Website/resume.html) | Projects, experience, skills, and how the figures were measured |

## Run it

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open the address it prints. `npm run build` puts the finished site in `dist/`.

## How it's made

Plain HTML, CSS and JavaScript, built with Vite. The grass, the brain and the aim trainer use three.js, and lenis smooths the scrolling. Every push to `main` deploys to GitHub Pages.

- `src/partials/`: the header and footer shared by every page
- `src/worlds/`: one style file and one script for each page
- `src/lib.js`: motion control, canvas helpers and the secrets counter
- `src/snippets/`: the code samples on the Kiln page
- `docs/resume.html`: the one source for the resume page and the PDF

To update the PDF, open `docs/resume.html` in Chrome, print to PDF, and save it over the file in `public/resume/`.

## Contact

[devanshtiwary2911@gmail.com](mailto:devanshtiwary2911@gmail.com) or [LinkedIn](https://www.linkedin.com/in/devansh-tiwary-128967333/)
