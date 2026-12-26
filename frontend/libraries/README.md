# Other people's code used by LockInLah

| Folder | What it does | Version | Licence |
| --- | --- | --- | --- |
| `mediabunny/` | Reads and writes MP4 and WebM files in the browser. Unchanged copy from [npm](https://www.npmjs.com/package/mediabunny/v/1.66.8), source at [github.com/Vanilagy/mediabunny](https://github.com/Vanilagy/mediabunny) | 1.66.8 | MPL-2.0 |
| `pdf-lib/` | Creates and edits PDF files in the browser. Unchanged copy from jsDelivr, source at [github.com/Hopding/pdf-lib](https://github.com/Hopding/pdf-lib) | 1.17.1 | MIT |
| `vmaf/` | Netflix's [VMAF](https://github.com/Netflix/vmaf) video quality score, built for the browser. | 3.0.0 | BSD-2-Clause-Patent |

## How `vmaf/vmaf.wasm` was built

From the official 3.0.0 source with [Zig](https://ziglang.org) 0.17.1 (`-target wasm32-wasi -O3 -msimd128`), plus `vmaf/browser-door.c`, the
few functions the page calls. Model `vmaf_v0.6.1` is built in. Only the parts that model needs are included (detail, noise and movement checks).
In `svm.cpp`, errors stop the program instead of being thrown, and models are read from memory only. Scores match ffmpeg's libvmaf to within 0.0001.
