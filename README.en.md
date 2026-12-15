![Astratide Resume](public/brand/banner.svg)

<!-- downloads -->
## Get Started · v0.9.0-beta.3 (Beta)

[![Open app](https://img.shields.io/badge/Open%20app-315FB0?style=for-the-badge)](https://univerfv.github.io/astratide-resume/) [![Windows x64](https://img.shields.io/badge/Windows%20x64-1B2A57?style=for-the-badge)](https://github.com/UniverFV/astratide-resume/releases/download/v0.9.0-beta.3/astratide-resume-v0.9.0-beta.3-windows-x64.zip) [![Source code](https://img.shields.io/badge/Source%20code-6554AE?style=for-the-badge)](https://github.com/UniverFV/astratide-resume/releases/download/v0.9.0-beta.3/astratide-resume-v0.9.0-beta.3-source.zip)

|Edition|Best for|How to start|Size|Link|
|---|---|---|---|---|
|**Web · Recommended**|Most users|Open in a browser, no installation|—|[Open app](https://univerfv.github.io/astratide-resume/)|
|Windows x64|Offline use|Extract and double-click Astratide.exe|5.87 MiB|[Portable ZIP](https://github.com/UniverFV/astratide-resume/releases/download/v0.9.0-beta.3/astratide-resume-v0.9.0-beta.3-windows-x64.zip)|
|Source code|Developers|Node 26 · `npm ci` → `npm run dev`|3.70 MiB|[Source ZIP](https://github.com/UniverFV/astratide-resume/releases/download/v0.9.0-beta.3/astratide-resume-v0.9.0-beta.3-source.zip)|

[Static web ZIP (2.39 MiB)](https://github.com/UniverFV/astratide-resume/releases/download/v0.9.0-beta.3/astratide-resume-v0.9.0-beta.3-web.zip) · [All releases](https://github.com/UniverFV/astratide-resume/releases) · [SHA-256 checksums](https://github.com/UniverFV/astratide-resume/releases/download/v0.9.0-beta.3/SHA256SUMS.txt)
<!-- /downloads -->

**Beta.3** · Responsive layouts, guided creation, Resource Manager and per-field formatting. Keep an older backup for downgrades. Previous versions may reject new style properties. Mobile testing used simulated viewports.

# Astratide Resume · 星汐简历制作器

[中文](README.md) · [User guide in Chinese](GUIDE.md) · [Contributing](CONTRIBUTING.md)

**Import, rebuild, and personalize your resume.**  No account required.

![Home](docs/media/home.png)

Start blank, reuse a personal design or customize a fictional example. Choose Classic, Academic, Engineering, Modern Two-Column, Minimal English, Business, Graduate or Creative. Switching designs keeps your content.

![Eight examples](docs/media/templates.png)

Import a DOCX or text-based PDF. Choose a complete resume, layout only or content only. Compare the editable draft against the original and correct headings, dates, columns and image roles before saving. Legacy DOC, scan OCR and protected files are unsupported. Complex layouts, missing fonts and reading order may require manual checks. ATS behavior varies.

![Review](docs/media/import.png)

Edit directly on A4, reorder sections, snap fields to rows, crop photos and save reusable designs. Automatic pagination is the default for new resumes. Fit to one page adjusts print scale. Check legibility and use Export PDF to print selectable text on A4 with no margins, headers or footers.

![Editor](docs/media/editor.png)
![Pagination](docs/media/pages.png)

## Running locally

Extract the entire Windows x64 portable archive and double-click Astratide.exe. It uses Windows .NET Framework 4.x and a browser. Close the console to stop the loopback server at http://127.0.0.1:48151/ . No Node installation is needed for this build.

For source development use Node 26 and npm 11. Run the following commands and open http://127.0.0.1:5173/ .

```sh
npm ci
npm run dev
```

The web version needs connectivity for application assets and lazy modules. No offline cold start is promised for hosted sites. Desktop Chrome and Edge are recommended. Firefox coverage is partial and Safari is untested.

Files are processed locally by default. No analytics, remote fonts or automatic document uploads. IndexedDB belongs to your browser profile and origin. Back up regularly before switching browsers, schemes, hosts or ports, or clearing site data. JSON backups contain unencrypted personal data. Restore copies in the destination.

Built with React, TypeScript, Vite, Tailwind, Tiptap, dnd-kit, Zustand, Zod, Dexie and PDF.js. Thanks to these projects, Lucide and DOMPurify. See [third-party notices](THIRD_PARTY.md) and [MIT license](LICENSE). Future work targets complex layouts, printing and input methods.

## Unofficial fan references

This free, open-source tool is independently developed by an individual. It has no official partnership with, authorization from, or endorsement by miHoYo, HoYoverse or the games concerned.

Some examples borrow character names and elements of the settings of Genshin Impact, Honkai: Star Rail, Honkai Impact 3rd and Zenless Zone Zero. Education, skills and career histories are original fiction solely for demonstrating layouts and illustrating resume writing. We apologize for any out-of-character (OOC) portrayals.

© miHoYo. All rights reserved. The respective rights holders retain all rights to the characters and settings. The MIT license covers only original software code that this project may license. It grants no rights to third-party intellectual property.

Rights holders may [contact the maintainer](https://github.com/UniverFV/astratide-resume/issues) with concerns about these examples. We will respond promptly. Please do not post private information.
