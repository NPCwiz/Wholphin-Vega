# Wholphin for Vega

A port of [Wholphin](https://github.com/damontecres/Wholphin), the open-source
Android TV client for Jellyfin, to Amazon Vega OS (Fire TV Stick), written with
React Native for Vega.

Wholphin is © damontecres and contributors and licensed under the GNU GPL
version 2. This port is a derivative work under the same license; see
[LICENSE](LICENSE). Strings, translations and color themes in `src/generated/`
are converted from Wholphin's Android resources by
`scripts/convert-android-resources.js`.

See [PORTING.md](PORTING.md) for the plan and status.

## Build and install

Needs the Vega SDK (macOS or Linux) and a Fire TV in developer mode.

```sh
npm install
npm run typecheck && npm test
npm run build:app          # build/armv7-release/*.vpkg is for Fire TV Stick
npm run app:install        # vega device install-app --dir .
npm run app:launch
```
