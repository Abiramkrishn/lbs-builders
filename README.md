# LBS Builders & Interiors

The website of LBS Builders & Interiors, an interior design and construction company in Kozhikode, Kerala. It shows ten projects, six services, the people behind the company and three client interviews.

It is a static site: Node.js builds plain HTML, CSS and JavaScript, with no framework and no npm packages.

![Home page: Markaz Knowledge City seen from the air](docs/home.jpg)

| Projects | Services | Contact |
| --- | --- | --- |
| ![Projects page: one building with a room for every project](docs/projects.jpg) | ![Services page: six photographs side by side, one for each service](docs/services.jpg) | ![Contact page: a plan of Kozhikode with both offices](docs/contact.jpg) |

## Getting started

You need [Node.js](https://nodejs.org) 22.12 or newer. There is nothing to install.

```sh
git clone https://github.com/Abiramkrishn/lbs-builders.git
cd lbs-builders
npm run dev
```

Then open http://127.0.0.1:4173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Builds the site and starts the local server |
| `npm run build` | Builds the site into `dist/` |
| `npm start` | Starts the local server for the last build |
| `npm test` | Builds the site, then checks links, images, page titles, structured data and the sitemap |

The server does not watch for changes. After an edit, run `npm run build` and refresh the browser.

## Settings

All three are optional environment variables.

| Variable | Used by | Meaning |
| --- | --- | --- |
| `SITE_URL` | build | The address the site will run at. It goes into canonical links, social previews, structured data and the sitemap. |
| `WHATSAPP_NUMBER` | build | The number that receives enquiries, in international digits without spaces or a plus sign |
| `PORT` | local server | Another port than 4173 |

```sh
# macOS, Linux, Git Bash
SITE_URL=https://example.com npm run build

# Windows PowerShell
$env:SITE_URL = 'https://example.com'; npm run build
```

## Where things are

```
build.mjs      builds every page into dist/
serve.mjs      local server
src/           content, page templates, styles and browser scripts
assets/        photographs, films, captions, fonts and libraries, ready for the web
scripts/       the site check, and the tools that made the pictures
docs/          screenshots for this page
```

The files you are most likely to need in `src/`:

| File | Contents |
| --- | --- |
| `data.mjs` | Most of the content: contact details, projects, services, founders, interviews and image descriptions |
| `pages.mjs` | The layout of each page |
| `ui.mjs` | Shared parts: header, footer, contact section, page metadata |
| `style.css`, `projects.css` | Styles |
| `site.js` | Menu, slideshow, enquiry form |
| `motion.js` | Opening animation, headings and photographs |
| `projects.js` | The Projects page and the pages of the projects |

The larger scenes each have a script of their own:

| File | Scene |
| --- | --- |
| `town.js` | Home: a town that grows to 5,000 buildings |
| `map.js` | Home: the relief map from Olavanna outward |
| `walk.js`, `walk.json` | Home and Services: the walk through the photographs |
| `house.js` | Home: one house from first drawing to lit rooms |
| `voices.js` | Home, About and two project pages: the client interviews with moving captions |
| `tour.js` | Home: the auto scroll button |
| `building.js` | Projects: one building with a room for every project |
| `room.js` | About: LBS's reception, finished by five trades |

## Common changes

**Text, phone numbers and addresses.** Edit `src/data.mjs` and build again. The texts about the company are in `tales` in `src/pages.mjs`.

**A new project.** Add it at the end of `projects` in `src/data.mjs`, because services refer to projects by number. Then add its slug to `showcase` in the same file, and give it a room in both plans, `wide` and `tall`, in `src/building.js`. `npm test` tells you if a project has no room.

**Interview captions.** Edit the `-en.vtt` files in `assets/voices`. The `quote` lines in `src/data.mjs` must match the captions exactly, or the build stops.

**A script or style.** Raise `VERSION` in `src/ui.mjs`, so that browsers fetch the new file.

The tools in `scripts/` made the maps, the 3D scenes and the prepared photographs. You don't need them to build the site. Most use Python, FFmpeg or Chrome, and some work from original photographs and films that are not in this repository.

## Putting it online

Build with `SITE_URL` set to the final address, then upload everything inside `dist/` to the web root of the host. No application server or database is needed.

On [Vercel](https://vercel.com), import the repository and deploy: `vercel.json` holds the settings. Add `SITE_URL` under Environment Variables in the project settings.

The site has to sit at the root of its domain, because its links start with `/`. The host should also:

- show `/404.html` for missing pages
- open `index.html` in a folder
- support byte ranges for MP4 files, so that films can be moved forward and back
- send `.avif` as `image/avif`, `.vtt` as `text/vtt` and `.bin` as `application/octet-stream`
- compress HTML, CSS, JavaScript and SVG

## Good to know

- **Enquiries.** The form opens a prepared WhatsApp message or email, which the visitor then sends. There is no form database and no tracking.
- **Accessibility.** With reduced motion or without JavaScript, every page shows its full content, still and readable.
- **Privacy.** Fonts, films and scripts come from the site itself. The one exception is the brand film on the About page, which loads from YouTube only when a visitor presses play.
- **Illustrations.** The town, the house, the reception and the ship are drawn for this site. They are not photographs of LBS's work and should not be captioned as such.

## Credits

- Animation: [GSAP](https://gsap.com) under its [standard no-charge licence](https://gsap.com/standard-license), and [Lenis](https://github.com/darkroomengineering/lenis) under the MIT licence
- Typeface: [Archivo](https://github.com/Omnibus-Type/Archivo) under the SIL Open Font License
- Street plan: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
- Map relief: SRTM and GMTED2010 data courtesy of the U.S. Geological Survey, and ETOPO1 data from the U.S. National Oceanic and Atmospheric Administration
- Map outlines: [Natural Earth](https://www.naturalearthdata.com)
- Kuttiyadi Residence concept: Vili & Ve Architecture Studio and LBS Interiors

The map credits in the site's footer must stay on the pages that show the maps.

## Rights

This repository has no open-source licence. The photographs, films, interviews, logo and texts belong to LBS Builders & Interiors or their respective owners. Please ask before you reuse them.

LBS Builders & Interiors: [lbsbillp@gmail.com](mailto:lbsbillp@gmail.com), [Instagram](https://www.instagram.com/lbs_interiors/), [YouTube](https://www.youtube.com/@lbsinteriors870)
