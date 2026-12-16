![Astratide Resume](public/brand/banner.svg)

<!-- downloads -->
## Get Started · v1.0.0 (Stable)

[![Open app](https://img.shields.io/badge/Open%20app-315FB0?style=for-the-badge)](https://univerfv.github.io/astratide-resume/) [![Windows x64](https://img.shields.io/badge/Windows%20x64-1B2A57?style=for-the-badge)](https://github.com/UniverFV/astratide-resume/releases/download/v1.0.0/astratide-resume-v1.0.0-windows-x64.zip) [![Source code](https://img.shields.io/badge/Source%20code-6554AE?style=for-the-badge)](https://github.com/UniverFV/astratide-resume/releases/download/v1.0.0/astratide-resume-v1.0.0-source.zip)

|Edition|Best for|How to start|Size|Link|
|---|---|---|---|---|
|**Web · Recommended**|Most users|Open in a browser, no installation|—|[Open app](https://univerfv.github.io/astratide-resume/)|
|Windows x64|Offline use|Extract and double-click Astratide.exe|—|[Portable ZIP](https://github.com/UniverFV/astratide-resume/releases/download/v1.0.0/astratide-resume-v1.0.0-windows-x64.zip)|
|Source code|Developers|Node 26 · `npm ci` → `npm run dev`|—|[Source ZIP](https://github.com/UniverFV/astratide-resume/releases/download/v1.0.0/astratide-resume-v1.0.0-source.zip)|

[Static web ZIP (ZIP)](https://github.com/UniverFV/astratide-resume/releases/download/v1.0.0/astratide-resume-v1.0.0-web.zip) · [All releases](https://github.com/UniverFV/astratide-resume/releases) · [SHA-256 checksums](https://github.com/UniverFV/astratide-resume/releases/download/v1.0.0/SHA256SUMS.txt)
<!-- /downloads -->

# Astratide Resume
[简体中文](README.md) · [User guide (Chinese)](GUIDE.md)

**Turn a Word document or PDF into an editable resume.** Start with your own file, a guided outline or a blank page. No account is required. Screenshots show a local development build with simulated phone and tablet viewports.

![Desktop, tablet and phone](docs/media/devices.webp)

## Choose a starting point
Browse eight built-in designs, from a compact academic CV to a two-column portfolio. Save your layout as a personal template without carrying over your text or photo.

![Template library](docs/media/library.webp)

| Import mode | What you get |
|---|---|
| Full resume | Content and layout together. Compare the draft with the original before saving. |
| Style only | A reusable layout without personal content. An empty resume is expected. |
| Content only | Your experience and qualifications in an existing design. |

![Review a DOCX import](docs/media/review.webp)

## Edit and print
Select a name, date or heading to change its font, size or color. Selected text overrides field, section and document defaults, in that order. Clear an override to inherit again. Move fields between aligned slots, crop your photo and adjust its placement separately. Use automatic A4 pagination or fit to one page. Export a text PDF for free through your browser.

[Phone editor](docs/media/phone.webp) · [Tablet editor](docs/media/tablet.webp) · [Desktop editor](docs/media/studio.webp)

Choose light, dark or system mode. The document keeps its own palette. Try compatibility mode in Resource Manager if a preview looks clipped.

![Theme comparison](docs/media/themes.webp)

## Offline use and privacy
For offline use today, extract the Windows x64 ZIP and run Astratide.exe (.NET Framework 4.x, unsigned). The local server uses port 48151. Install the app from the browser menu where supported. Use Resource Manager to prepare offline access before disconnecting. Browsers can evict cached assets.

Documents and photos are processed locally. Loading application assets requires network access. No automatic resume uploads or analytics. IndexedDB is specific to the browser and origin. Export an unencrypted JSON backup before moving sites or clearing browser data. Older versions may reject newer backups.

[Help and feedback](docs/media/feedback.webp) supports copying, exporting and sharing. On the v1.0.0 main site, review your report before confirming submission. Diagnostics are optional. Screenshots stay local. Reports are used for troubleshooting and removed by a daily cleanup after 180 days. Administrators can delete them sooner. Omit personal information.

[Quick feedback preview](docs/media/quick-feedback.webp) (local development build, simulated phone viewport). A single sentence is enough. Categories and diagnostics are optional. Screenshots stay on your device.

## Develop locally

Node.js 26 · npm 11

```sh
npm ci
npm run dev
npm test
npm run build
```

```mermaid
flowchart LR
  DOCX --> Review
  PDF.js --> Review
  Review --> Editor[React + TypeScript + Tiptap]
  Editor <--> IndexedDB
  Editor --> Print[A4 PDF]
  Vite --> UI[Tailwind CSS + React]
  UI --> Editor
  SW[Service Worker] --> Cache[Static assets]
  Consent[Confirmed feedback] --> Worker[Independent Worker]
  Worker --> D1
  Admin[Authenticated admin] --> Worker
```
Serve dist over HTTPS. No Cloudflare account is needed to edit resumes. [Backend test setup](backend/feedback/README.md).

## Limits and contributions
DOCX and text PDFs only. Review complex layouts. Scanned PDF OCR is unavailable. ATS reading order may vary.

### Recommended devices and browsers

Use current desktop Chrome or Edge for full editing, imports and PDF export. Desktop Chrome has the broadest automated coverage. Edge and Firefox have limited test coverage. Tablets suit routine editing and phones work best for viewing and small changes. Responsive screenshots use emulated viewports. Safari, mobile devices and other browsers including Chromium variants need further testing. Avoid outdated browsers, missing Web APIs and embedded WeChat or QQ browsers for complex work. Export a JSON backup before switching.

[Contribute](CONTRIBUTING.md) · [Security](SECURITY.md) · [Star the project](https://github.com/UniverFV/astratide-resume) · [MIT](LICENSE) · [Third-party notices](THIRD_PARTY.md)

## Unofficial fan references

This free, open-source tool is independently developed by an individual. It has no official partnership with, authorization from, or endorsement by miHoYo, HoYoverse or the games concerned.

Some examples borrow character names and elements of the settings of Genshin Impact, Honkai: Star Rail, Honkai Impact 3rd and Zenless Zone Zero. Education, skills and career histories are original fiction solely for demonstrating layouts and illustrating resume writing. We apologize for any out-of-character (OOC) portrayals.

© miHoYo. All rights reserved. The respective rights holders retain all rights to the characters and settings. The MIT license covers only original software code that this project may license. It grants no rights to third-party intellectual property.

Rights holders may [contact the maintainer](https://github.com/UniverFV/astratide-resume/issues) with concerns about these examples. We will respond promptly. Please do not post private information.
