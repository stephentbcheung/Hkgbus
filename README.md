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


## 1A street map

The 1A game renders roads from the Transport Department centreline data and buildings from Lands Department footprints. Drive freely between stops. The buildings and roads have simplified heights and widths. This map covers the pilot corridor from Star Ferry through Mong Kok. The game creates meshes for nearby tiles as the bus moves.

The generated map is included in public/kowloon-map.js. To regenerate it, install pyproj and run:

    python tools/build_kowloon.py CENTERLINE.gml buildings.zip public/kowloon-map.js

Use the Transport Department [road centreline GML](https://data.gov.hk/en-data/dataset/hk-td-tis_15-road-network-v2/resource/bd8d591d-c7c0-474b-bee9-df644b840f8c) and Lands Department Building GeoJSON ZIP linked above. The optional --bounds argument accepts west, south, east and north in the game's local metres. Elevated and underground road records are skipped.

## Star Ferry Open3Dhk preview

Add ?open3d to the game URL to load four textured models adapted from Lands Department Open3Dhk sheet 11-SW-4D, © HKSAR Government. See the [source and downloads](https://data.gov.hk/en-data/dataset/hk-landsd-openmap-3d-visualisation-map-individualised-models/resource/851ac7c6-9f54-4e9a-9bc6-6e3a2bc03220). The models are simplified for display with smaller textures and local coordinates. The rest of the map uses the usual building footprints and estimated road surfaces.

The included asset pack can be regenerated from the sheet's glTF archive with NumPy and Pillow.

    python tools/pack_ferry_models.py 11-SW-4D.zip public/ferry-models.js

Use ?open3d=detail for the additional buildings and cropped Lands Department aerial terrain near the terminus. The terrain is flattened for display so it lines up with the existing driving heights. The detailed option loads the base pack plus an additional 7.4 MB of assets before HTTP compression. The standard option does not load either pack.

To regenerate the detail pack, supply the sheet's glTF ZIP and its terrain members as ZIP records (the same full ZIP can also be used as the terrain input).

    python tools/pack_ferry_detail.py 11-SW-4D.zip 11-SW-4D.zip public/ferry-detail-models.js

## Route scenery packs

Detailed mode fetches the 1.5 MB Middle Road building pack when the bus comes within 235 m of the stop. The pack contains six models from Open3Dhk sheet 11-SW-4B. Standard footprint scenery fills the gaps.

Generate a new pack by passing a longitude, latitude and output filename to the converter. It finds the official sheet, selects nearby buildings and downloads only their archive ranges. Add the resulting filename and its stop to public/route-scenery.js. The pack key matches the filename stem.

    python tools/pack_route_buildings.py 114.172168 22.295975 public/middle-road-models.js
