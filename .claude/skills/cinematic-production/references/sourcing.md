# Licensed media sourcing — what works here (tested)

| Source | Status | Notes |
|---|---|---|
| Openverse API (no key) | works | Anonymous quota is small; a burst limit can stop requests for a while. `tools/find_media.py` caches results and fails fast. A free Openverse key raises the quota (ask the user). |
| Freesound files via cdn.freesound.org | works | Found through Openverse (`source=freesound`). CC0 / CC BY. Previews are HQ MP3. |
| Wikimedia Commons files (upload.wikimedia.org) | host allowed | The Commons API answered "too many requests" when tested; retry later. |
| Flickr static images | host allowed | Via Openverse `source=flickr`. |
| Jamendo music | blocked | Host not in the network allowlist. |
| Pexels API | key invalid (401) | The user must replace the key in the environment settings. |
| Pixabay API | needs a free key | Ask the user first. |
| google/fonts on raw.githubusercontent.com | works | Full OFL font files. |

Licences accepted: CC0, Public Domain Mark, CC BY, CC BY-SA (flag SA: the output inherits it). Credit every CC BY item in the delivery notes.
