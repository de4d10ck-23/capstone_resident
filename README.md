# React + Vite

## Maasin study imagery

The public map's **Map imagery** selector offers Mapbox Satellite (default) and
Maasin Study Area. The latter adds the ten supplied barangay images above the
satellite basemap and below labels. Transparent areas retain Mapbox imagery.
Switching imagery preserves the camera and station markers; **View study area**
fits the camera to the imagery bounds.

Generated assets are in `public/tiles/maasin-study-v1/` and are included in Vite
builds. Deploy that whole folder with the resident frontend. No TIFFs are sent to
the browser and no backend tile service or Mapbox upload is required. This still
uses the Mapbox basemap and requires its normal token and network access.

To rebuild from the repository's `MaasinStudyArea_Sattelite/*.tif` originals,
install Pillow in your Python environment, then run from the repository root:

```sh
python New/scripts/build_study_tiles.py
```

The script accepts north-up EPSG:3857 GeoTIFFs, preserves transparency, and builds
512px XYZ WebP tiles at zooms 10–17 (quality 85). Above zoom 17, Mapbox enlarges
the highest available tiles. The current set contains 912 tiles, about 30 MiB;
only visible tiles are requested after selecting study imagery. The imagery
provider and acquisition date have not been established. Its original color
differences and coverage edges remain visible.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
