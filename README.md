# TVShield Cover

An ad-free "cover" screen for LG webOS TVs: nature wallpaper, a big clock, and one big **YouTube** icon. Press OK to open YouTube. It makes no network calls and contains no ads or tracking.

![Cover](preview/cover.png)

## Get it

Download **`TVShield-Cover-LG.zip`** from the [latest release](../../releases/latest). It contains everything in one package: the app (`dist/*.ipk`), the one-click installer and the instructions.

> **Important:** an LG TV cannot install an app straight from a web browser download. The app is put on the TV from a Windows PC over your network, using LG's Developer Mode. The installer does that for you.

1. **On the TV (once):** install **Developer Mode** from the LG Content Store, open it, sign in with a free LG developer account, and turn **Dev Mode Status** and **Key Server** ON. Note the passphrase it shows.
2. **On the PC:** unzip, make sure [Node.js](https://nodejs.org) is installed, and double-click **`install-to-tv.bat`**. Enter the passphrase when asked.

Details and the manual commands are in [INSTALL.md](INSTALL.md).

## Using it
- **OK**: open YouTube. **Hold OK**: customize (wallpaper, 12/24-hour clock). **Back**: quit dialog (the app only exits if you choose Quit).
- 4 nature wallpapers (Misty Mountains, Pine Forest, Moonlit Lake, Golden Hills) and 6 abstract ones.
- Assign it to a long-press of a number key in the TV settings for one-press access (menu varies by model).

## Limits
- Web apps on the TV cannot block ads in other apps or intercept the Home button; Home still opens LG's own home screen. This app is a clean place to start from, not a system-wide ad blocker.
- Developer Mode sessions expire (reportedly about 50 hours) and the TV then removes developer apps. Press **Extend** in the Developer Mode app, or run the installer again.
- **Not yet tested on a real TV.** Unverified: the installer's TV search and key download, the YouTube app id (`youtube.leanback.v4`), and whether Back from YouTube returns to the cover.

## Develop
```
node tests/core.test.js                                  # logic tests
node tools/make-wallpapers.mjs                           # regenerate the nature wallpapers (SVG)
npx -p @webos-tools/cli ares-package app -o dist         # build the .ipk
```

## Licenses
App code: MIT. Fonts Outfit and Inter are bundled under the SIL Open Font License 1.1. The YouTube icon is a generic drawn play button, not YouTube's logo; YouTube is a trademark of Google LLC, and this project is not affiliated with or endorsed by Google or LG.
