How the photographs in "Images and Videos/Restored" were made (December 2026).
You only need this to restore another photograph. When LBS finds an original in full size, use that instead: put it in
"Images and Videos", point its line in scripts/media.py at it, and run  python scripts/media.py <name>  and
python scripts/drawings.py.

enlarge.py      Makes a small photograph larger (Swin2SR, "realworld x4", run on this computer's graphics card with
                onnxruntime-directml). After that the large picture is corrected until, made small again, it equals the
                original: nothing is invented at the size LBS supplied.
masters.py      Lifts the light in rooms photographed too dark, and saves the masters.
film-frames.mjs Takes seven neighbouring frames of LBS's film from YouTube at 1080p.
film.py, film2.py, mend.py
                LBS's own mark is taken off by calculation (it is the same on every frame), the seven frames are laid
                over one another to remove the noise, and the thin rest of the mark is filled (LaMa).
town1.py, town2.py
                The township from above: LBS's aerial photograph 585 (1).jpg, turned to the view in the portfolio. Fezinn
                Hotel and Unani Hospital lie outside that photograph; the edges with them come from slide 7.

The scripts were run in one folder together with the models (swin2SR-realworld-sr-x4-64-bsrgan-psnr.onnx, lama.onnx), with
an "in" and an "out" folder beside them. Their paths are those of that folder; adjust them before use.

Photographs that were tried and left out, because they stayed unclear or are not good enough to show: markaz-hall,
markaz-column, markaz-minarets, fezinn-table, villa-window, xylem-bay, xylem-cabin.
