# Beyond the Semicolon

Dev Kumar Pal’s personal portfolio. The entire website is static and uses no package dependencies or external tracking.

## Preview

Open index.html in a browser. This standalone build includes its own artwork, images, styles, scripts and resume. No server is required.

## Read and annotate

- Click the cover or pull it left. Turn by dragging a page’s outer edge, tapping the edge, swiping, or pressing the arrow keys. Home and End go to the covers.
- The ribbon opens the contents. The page count opens a page list. Use the small books to change editions without losing your place.
- Use the pen for ink, pencil, brush, highlighting, erasing, lines and sticky notes. The highlighted tool stays active until Done or Escape. Select the page in the tray for undo, redo, clear and PNG. Export recreates text, pictures and ink on a flat background and can differ from the printed layout.
- Reading options include the bookmark, clipped pages, magnification, plain reading mode, reduced motion and fullscreen. Sound starts off.
- Reading progress, edition, annotations, clips and bookmark are stored locally per browser and origin. Clearing site data removes them. There is no cloud sync.
- Direct links use fragments such as #contents, #chirpy, #experience, #open-source, #resume and #contact.

## Edit

Edit template.html and the source files below, then run node build.cjs to refresh index.html. The build only needs Node.js.

- pages.js holds the manuscript, chapter references, project links and badge IDs. Preserve page order or update all numeric targets including the tabs in index.html. Keep interior pages paired.
- book.css controls the desk, typography, themes and layout. book.js handles navigation, audio and the hinged covers and continuous two-sided page folds. tools.js handles browser storage for drawings, PNG export and reading options.
- assets contains the original screenshots, selected photos, certificates and résumé, plus the three illustrated covers and wooden desktop. Handwriting uses available system fonts. The three covers use generated artwork and include their titles as part of the design.

## Check before publishing

Review the first-person text, childhood photo, project screenshots, certificates and résumé including the phone number. Only index.html is needed for distribution. No backend or build step is required. N100 is private and BookBot has no confirmed public link.

## Layout smoke tests

Run `node check.cjs` in a second terminal and open http://127.0.0.1:4319 in Chrome. This isolated fixture tests 390px and 1280px frames. Its own local test state is reset on each run. It checks content height, page transitions, annotation history, bookmarks, clips and reading mode. It does not certify accessibility, frame rate, sound quality, external destinations or real-device touch behavior.


