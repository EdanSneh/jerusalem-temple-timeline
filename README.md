# Jerusalem Temple Mount Timeline

Explore three reconstructions of the same site in an interactive Three.js viewer.

- **c. 18 BCE · The Second Temple.** The Herodian sanctuary, with the courts and porticoes shown as a reconstruction of the wider building program.
- **70 CE · Destruction.** Roman troops advance as the sanctuary collapses into falling masonry and dust.
- **691–692 CE · Dome of the Rock.** Umayyad builders carry materials while the octagonal shrine rises around the Rock.

![The Temple Mount and the surrounding hills](preview.png)

## Run it locally

Open `index.html` in a WebGL 2 browser. An internet connection is needed to load the pinned Three.js release from jsDelivr. Drag to orbit, scroll or pinch to zoom, or use the named views. Click a historical stage to play its transition. The skip button and the operating system’s reduced-motion setting both bypass the animation.

## Online deployment

The [live viewer](https://edansneh.github.io/jerusalem-temple-timeline/) has one URL. A pull request from a branch in this repository requests a fresh deployment when it opens, reopens, or receives a push. The default-branch deployment workflow fetches the viewer HTML from that commit and publishes it to the shared URL. A push to `main` publishes that version to the same URL.

## How it works

- **Shared site.** One coordinate system puts the common platform and terrain beneath all three stages. A procedural ridge-and-valley mesh, terraces, and repeated tree meshes suggest the landscape around Jerusalem.
- **Stage models.** Each period is a Three.js group with its own buildings or ruins, figures, labels, and camera presets. The Dome of the Rock is built from four architectural layers so the animation can raise the base, walls, drum, and dome in sequence.
- **Transitions.** The timeline controls a single animation loop during playback. It interpolates the camera, moves the figures, and updates the instanced falling masonry and dust. When the animation ends, the page renders in response to camera and UI changes.
- **Delivery.** `index.html` contains the interface, scene geometry, and animation code. Three.js and its OrbitControls add-on are the runtime dependencies. The project runs directly in the browser.

## Historical scope

The original Second Temple is traditionally dated to about 516–515 BCE. Herod’s rebuilding began around 20–19 BCE, and Josephus reports about eighteen months for the sanctuary alone. The first view uses **c. 18 BCE** for that milestone and includes some features of the wider complex that were finished later. The landscape, fall of the Temple, and construction activity are interpretive scenes. The viewer includes a **Historical notes** panel with sources.

[Herod’s rebuilding](https://rsc.byu.edu/new-testament-history-culture-society/temple-herod) · [Destruction-era archaeology](https://hadashot.iaa.org.il/report_detail_eng.aspx?id=1738) · [The Dome of the Rock](https://www.metmuseum.org/exhibitions/listings/2012/byzantium-and-islam/blog/where-in-the-world/posts/dome-of-the-rock) · [Jerusalem topography](https://www.cambridge.org/core/books/abs/archaeology-of-the-holy-land/topography-and-early-history-of-jerusalem-to-586-bce/9454460FF2DBAB7E2705059A83A602A0)
