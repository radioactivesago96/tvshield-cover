# Install TVShield Cover on an LG TV

## One-time, on the TV (LG requires this; it cannot be scripted)
1. Install **Developer Mode** from the LG Content Store and open it. Sign in with a free LG developer account.
2. Turn **Dev Mode Status** ON and **Key Server** ON. The TV restarts. Open the app again and read the **passphrase** (6 characters, case sensitive).

## Install (automatic)
With the TV on and on the same network as this PC, double-click **`install-to-tv.bat`**.

It finds the TV, fetches its key, registers it with the webOS tools, installs the app and launches it. It asks only for the passphrase (and the TV's IP address if it cannot find the TV itself). To skip the questions:

```
install-to-tv.bat -Ip 192.168.1.50 -Passphrase ABC123
```

Needs Node.js on the PC. The webOS tools are downloaded automatically the first time.

## Keeping it installed
Developer Mode sessions expire (reportedly after about 50 hours; the remaining time is shown in the Developer Mode app) and the TV then removes developer apps. Press **Extend** in the Developer Mode app now and then. If the app disappears, run `install-to-tv.bat` again.

## Manual install (if the script fails)
```
npx -p @webos-tools/cli ares-setup-device --add tv --info "{'host':'TV_IP','port':'9922','username':'prisoner'}"
npx -p @webos-tools/cli ares-novacom --device tv --getkey      # enter the passphrase
npx -p @webos-tools/cli ares-install --device tv dist/com.sago.tvshieldcover_1.0.0_all.ipk
npx -p @webos-tools/cli ares-launch --device tv com.sago.tvshieldcover
```

## Using it
- OK opens YouTube. Hold OK for settings (wallpaper, clock). Back opens the quit dialog; the app only exits if you choose Quit.
- LG remotes can assign an app to a long-press of a number key (menu varies by model), which is the easiest way to start the cover.

## Limits
- Not yet run on a real TV. Unverified: the script's TV search and key download (`http://TV_IP:9991/webos_rsa`), the YouTube app id `youtube.leanback.v4`, and whether Back or Home from YouTube returns to the cover.
- webOS apps cannot intercept the Home button; Home still opens LG's own home screen.
