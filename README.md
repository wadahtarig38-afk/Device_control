# Device Control

An interactive lesson on the controls of an ultrasound machine, built around a 3D control console with its monitor.

A standalone copy of the "Device Control" section of the Virtual Medical Imaging Lab (Biomedical Engineering).

## Features
- 3D console: press keys, drag knobs, TGC sliders and the trackball, or touch the screen
- Simulated imaging modes (B, M, colour and PW Doppler and more), depth, gain, focus, freeze, cine, measurement and save
- Ten lesson tabs, each with "Show this on the machine"
- Seven-step guided practice
- Ultrasound images and Doppler are educational simulations, not patient data
- Full-screen 3D view; layout adapts to desktop, tablet and phone widths

## Technologies
- HTML5, CSS3, JavaScript (no build step)
- Three.js 0.160.0 (WebGL), included in `assets/vendor/three` (MIT licence, see `assets/vendor/three/LICENSE`)

## Run locally
The page uses JavaScript modules, so it must be served by a web server. Opening `index.html` by double-click will not show the 3D view.

- **VS Code:** open this folder, install the "Live Server" extension, right-click `index.html` > *Open with Live Server*.
- **Python:** in this folder run `python -m http.server 8000`, then open <http://localhost:8000>.

No internet connection is needed. A browser with WebGL is required.

## Deploy with GitHub Pages
1. Create a new repository on GitHub.
2. Upload the **contents** of this folder, so that `index.html` is at the top level of the repository.
3. In the repository: *Settings > Pages > Build and deployment > Source: Deploy from a branch*, choose `main` and `/ (root)`, then *Save*.
4. After a minute or two the address appears on the same page: `https://<user>.github.io/<repository>/`.

With Git from the command line, inside this folder:

```
git init
git add .
git commit -m "Add Device Control"
git branch -M main
git remote add origin https://github.com/<user>/<repository>.git
git push -u origin main
```

## Project structure
```
index.html        the page
css/              styles
js/main.js        page content and tabs
js/fullview3d.js  full-screen button
assets/           Three.js
```
- console3d.js - the 3D console and its controls
- usconsole-model.js - the console model
- devicecontrol.js - behaviour, screen and lesson demonstrations

## Note
Educational use only. It does not replace the manufacturer's service manual.
