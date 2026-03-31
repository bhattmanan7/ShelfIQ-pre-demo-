# Local MobileNet Model

The scanner now supports both local and online model loading.

## Local model (optional)

If you want to use a local version of MobileNet, place the model files under `public/models/mobilenet`:

- `model.json`
- the `.bin` shard files referenced from `model.json`

If the local asset is available, the app will load it first.

## Online fallback

If the local file is missing or cannot be loaded, the scanner will automatically load the MobileNet model from the online TensorFlow.js default source.

That means the scanner should still work properly as long as the browser has network access.

## Why use local files?

Local model files are only needed if you want the app to run fully offline without fetching the model from the internet.

## Usage

The scanner first tries:

`/models/mobilenet/model.json`

If that fails, it falls back to the online MobileNet model automatically.
