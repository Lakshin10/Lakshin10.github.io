# lakshin10.github.io

My personal site: https://lakshin10.github.io

Plain HTML, CSS and JavaScript. There is no build step, except for the 3D mirror room.

| To change | Edit |
|---|---|
| Text on the home page | `index.html` |
| A project page | `projects/<name>/index.html` |
| Colours, type and spacing | `assets/site.css` |
| A demo | `assets/demos/<name>.js` |
| The email address | first line of `assets/site.js` |
| The mirror room | `src/hero.js`, then rebuild it as below |

```bash
npm install three esbuild
npx esbuild src/hero.js --bundle --minify --format=esm --outfile=assets/hero.min.js
```

To preview: `python3 -m http.server`, then open http://localhost:8000. Opening `index.html` directly will not run the demos.

The demos use made-up data. Borough outlines are simplified from NYC Open Data. Built with [three.js](https://threejs.org) (MIT) and [Mona Sans](https://github.com/github/mona-sans) (SIL Open Font License).
