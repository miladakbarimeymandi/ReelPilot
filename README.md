<p align="center"><img src="icons/icon128.png" width="96" alt="ReelPilot icon"></p>

# ReelPilot

Seek timeline, playback speed and skip controls for videos and Reels on instagram.com.

Instagram on the web gives you play and mute, and not much else. ReelPilot adds the controls you expect from a video player, right on top of every video.

![ReelPilot adds a timeline, speed and skip controls to Instagram videos](screenshots/01-overview.png)

| Jump to any moment | Your speed, remembered |
| --- | --- |
| ![Seek timeline](screenshots/02-seek.png) | ![Playback speed menu](screenshots/03-speed.png) |

| Keyboard shortcuts | Private by design |
| --- | --- |
| ![Keyboard shortcuts](screenshots/04-keyboard.png) | ![Privacy](screenshots/05-privacy.png) |

## Features

- **Seek timeline** with current time and duration: click or drag to jump anywhere
- **Playback speed** from 0.5× to 2× (0.5, 0.75, 1, 1.25, 1.5, 2); your choice is remembered for the next video
- **Skip buttons** for 5 seconds back and forward
- **Play / pause** button
- **Thin progress line** that is always visible at the bottom of the video
- Works in the feed, on Reels and in the post viewer
- Stays out of the way in Stories, so it never blocks story navigation

## Keyboard shortcuts

While the mouse is over a video:

| Key | Action |
| --- | --- |
| `J` | Back 5 seconds |
| `L` | Forward 5 seconds |
| `[` | Slower |
| `]` | Faster |

## Install

**From the Chrome Web Store (easiest)**

[Add ReelPilot to Chrome](https://chromewebstore.google.com/detail/mhdookfjjbolgndijlichfggbjhnkbca)

**From source**

1. Download this repository (Code → Download ZIP) and unzip it.
2. Open `chrome://extensions` in Chrome, Edge, Brave or any Chromium browser.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the project folder.
5. Refresh instagram.com.

## Privacy

- No network requests
- No analytics, no tracking, no data collection
- No extension permissions at all; it only runs on `instagram.com`
- The only thing saved is your preferred playback speed, in the page's own local storage

## How it works

A single content script (`content.js`) watches the page for `<video>` elements, since Instagram is a single-page app, and attaches a small control bar to each one. Styles live in `content.css`. There is no build step and there are no dependencies.

```
manifest.json   Manifest V3 definition
content.js      Finds videos and builds the controls
content.css     Styles for the control bar
icons/          Extension icons
screenshots/    Images used in this README
```

## Contributing

Bug reports, ideas and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## About

ReelPilot is a personal hobby project, vibe-coded with AI (Claude) as a way to learn how browser extensions work. It is free and open source.

It is not affiliated with, endorsed by or connected to Instagram or Meta.

## License

[MIT](LICENSE)
