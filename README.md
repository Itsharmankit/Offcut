# Offcut

A scroll-driven website for a made-up poster print studio. Paper shapes tumble through the page, posters peel off the wall, and a pile of offcuts waits at the end to be thrown around.

![The first screen of Offcut](docs/preview.png)

## What is on the page

- **Hero:** paper shapes turn in 3D as you scroll and never touch each other
- **Service cards** that stack while you scroll, with shapes that turn in exact quarters
- **Wall of prints:** a row of posters that slides sideways; click one for its size, paper and run
- **Six papers,** each with its own small animation
- **Posters that peel,** drawn with a WebGL paper curl
- **Process wheel** that turns from step to step
- **Build your print:** pick size, paper and copies, and get an email with the order filled in
- **Throwable shapes** with their own small physics
- **Pixel video footer** with a clock

It works on phones and by keyboard, and has a still version for visitors who ask for reduced motion.

## Built with

[Vite](https://vite.dev), [GSAP](https://gsap.com) (ScrollTrigger, SplitText), [Lenis](https://lenis.dev) and [OGL](https://github.com/oframe/ogl). Plain JavaScript and CSS, no framework. The posters are drawn in code on a canvas.

## Run it

```bash
npm install
npm run dev
```

`npm test` checks that the shapes never overlap and that the order email is correct. `npm run build` makes the final site in `dist`.

To add your own photos to the service cards, see [src/photos](src/photos/README.md).

## Credits

**[Ankit Sharma](https://github.com/Itsharmankit):** idea, design direction, choice of features, and review of every section.

The code was written with [Claude Code](https://claude.com/claude-code). The scroll style is inspired by [Loopsii](https://loopsii.com); the code, posters and text are original.

Offcut is not a real studio. The prints, names and email address are examples.
