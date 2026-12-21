# Ahnaf Hossain portfolio

Live site: https://ahnaf-hossain2.github.io/

A one-page portfolio in plain HTML, CSS and a little JavaScript. There is no build step and no dependencies, so GitHub Pages serves the files as they are.

## Structure

```
index.html              The page (all content lives here)
404.html                Page shown for unknown addresses
favicon.svg             Browser tab icon
apple-touch-icon.png    Home-screen icon on iPhone and iPad
robots.txt, sitemap.xml Search engine files
assets/css/styles.css   All styles. Colours and sizes are the variables at the top
assets/js/main.js       Theme toggle, Dhaka clock, current-section highlight, footer year
assets/img/             Portrait (WebP) and the 1200x630 link-preview image
assets/fonts/           Archivo variable font (SIL Open Font License, see OFL.txt)
resume/                 Put the resume PDF here
```

## Run it on your computer

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` by double-click also works, but a local server matches GitHub Pages more closely.

## Placeholders to replace

Every placeholder is marked `PLACEHOLDER` in a comment in `index.html` and shows visible text on the page. Search the file for `data-placeholder` to find them all.

| What | Where | What to do |
|---|---|---|
| Screenshot of TaskFlow | `index.html`, TaskFlow card | Save a 1280x800 WebP as `assets/img/projects/taskflow.webp`, then swap in the `<img>` from the comment |
| Screenshot of Food Safety Application | `index.html`, Food Safety card | Same, as `assets/img/projects/food-safety.webp` |
| Screenshot of GYM Member Management | `index.html`, GYM card | Same, as `assets/img/projects/gym-members.webp` |
| Resume PDF | `index.html`, Resume section | Save as `resume/Ahnaf-Hossain-Resume.pdf`, then swap in the link from the comment |

Convert screenshots to WebP at quality 80 so each stays well under 100 KB.

## Backups of the earlier versions

The previous versions are kept as branches, and they are also in the Git history:

- `backup/original-template`: the original Colorlib-based template (commit `77738a3`)
- `backup/glass-redesign`: the first redesign with glass effects (commit `71ecd11`)

To bring back one old file: `git checkout backup/original-template -- path/to/file`

## Deploying

The site deploys from the `main` branch. In the repository go to Settings, then Pages, and set the source to "Deploy from a branch", branch `main`, folder `/ (root)`. Each push to `main` updates the site within a minute or two.

## Credits

The Archivo typeface is by the Archivo Project Authors and is licensed under the SIL Open Font License 1.1 (`assets/fonts/OFL.txt`).
