# Offcut

A scroll-driven website for a made-up poster print studio. Paper shapes tumble through the page, posters peel off the wall, and a pile of offcuts waits at the end to be thrown around.

![The first screen of Offcut](docs/preview.png)

## What is on the page

- **Hero:** paper shapes turn in 3D as you scroll and never touch each other, with a button straight to the order form
- **Service cards** that stack while you scroll: an ink roller prints the poster, the zine opens and the box folds shut
- **Recent prints:** a row of posters that slides sideways as you scroll, or with a swipe on a phone; click one for its size, paper and run
- **Six papers,** rolled open one by one, each with its own animation
- **Posters that peel,** drawn with a WebGL paper curl
- **Four steps** from file to finished, each with a small animated icon
- **Build your print:** choose a poster, zine or packaging, see the price, then email the order or copy it. "Print like this" and "Use this paper" fill in the form. The prices are examples; change them at the top of `src/picker.js`
- **Throwable shapes** that fall, bump into each other and settle
- **Pixel video footer** with a clock

The layout adapts to phones, where the row of posters and the paper pile are simpler. Everything except throwing the shapes works by keyboard. Visitors who ask for reduced motion get a calm version without the scroll animations.

## Built with

[Vite](https://vite.dev), [GSAP](https://gsap.com) (ScrollTrigger, SplitText, MorphSVG), [Lenis](https://lenis.dev) and [OGL](https://github.com/oframe/ogl). Plain JavaScript and CSS, no framework. The posters are drawn in code on a canvas. The font is Bricolage Grotesque.

## Run it

You need [Node.js](https://nodejs.org) 20.19 or later in version 20, or 22.12 and up.

```bash
npm install
npm run dev
```

Then open the address it prints.

`npm test` checks that the hero shapes and the thrown shapes never overlap and that prices and the order email are correct. `npm run build` makes the final site in `dist`.

To add your own photos to the service cards, see [src/photos](src/photos/README.md).

## Credits

**[Ankit Sharma](https://github.com/Itsharmankit):** idea, design direction, choice of features, and review of every section.

The code was written with [Claude Code](https://claude.com/claude-code). The scroll style is inspired by [Loopsii](https://loopsii.com); the code, posters, text and footer video are original.

Offcut is not a real studio. The prints, names and email address are examples.
