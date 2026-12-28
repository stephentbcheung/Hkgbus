# Hkgbus • Kowloon Bus

Drive the eight-stop 1A pilot from Star Ferry to Nelson Street. Free Drive starts at the last stop. You can also start it from the pause menu or open the game with ?free. Use ?k8 for the original five-stop service. Open [public/index.html](public/index.html) locally in a WebGL browser. All runtime files are included.

Use WASD, arrow keys or touch to drive. Space brakes, C changes view, P pauses and R restarts. Drag the wheel while holding GAS or BRAKE. Tap the speed display while stationary to switch drive and reverse. Stop in each yellow bay, then use FRONT (F) to board and MIDDLE (M) for exits as prompted. Tap either mirror to look over and again to return. Close the doors once clear to continue. The arrow shows the direct bearing to the next stop.

## Cloudflare Pages

Connect this repository using [Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/). Choose a project name such as hkgbus if available.

| Setting | Value |
| --- | --- |
| Production branch | main |
| Framework preset | None |
| Root directory | Leave blank |
| Build command | `exit 0` |
| Build output directory | `public` |

After the first deployment, pushes to main trigger production updates. No secrets, packages or backend services are required.

## Sources

The game uses simplified footprints and elevations from the [Lands Department Building dataset](https://portal.csdi.gov.hk/csdi-webpage/dataset/landsd_rcd_1637211194312_35158), © HKSAR Government. Roads, signs and stops are illustrative. Traffic is visual only.

The unofficial bus uses [Enviro500 dimensions](https://www.alexander-dennis.com/site-content/uploads/2023/06/Enviro500-Hong-Kong-2023-07.pdf) with original paintwork and a stylised interior.

To regenerate the optional map asset, put the original GeoJSON ZIP in tools as buildings.zip. From tools run `python -X utf8 extract.py` then `python -X utf8 roads.py`. Check the output and copy blocks.js to public. The parser expects the original dataset formatting.

See [GPLv3](LICENSE) for the game code and the [MIT licence](public/THREE-LICENSE.txt) for Three.js.
