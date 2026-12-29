# Measures where the body and kit ever go in each clip, so big pictures can be cropped to it. Writes js/frames.js.
# Needs ffmpeg, numpy. Run after adding or changing a clip: python3 scripts/frames.py
import subprocess, glob, os, numpy as np
out = []
for f in sorted(glob.glob('clips/*.mp4')):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-vf', 'scale=160:120,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1, 120, 160).max(0) > 28
    x = np.where(a.sum(0) > 1)[0]; y = np.where(a.sum(1) > 1)[0]
    v = [x[0] / 160, y[0] / 120, (x[-1] + 1) / 160, (y[-1] + 1) / 120]
    out.append(f"  '{os.path.basename(f)[:-4]}': [{', '.join(str(round(float(n), 2)) for n in v)}],")
open('js/frames.js', 'w').write('// Where the figure is in each clip: left, top, right, bottom, from 0 to 1. Made by scripts/frames.py.\nexport const FRAMES = {\n' + '\n'.join(out) + '\n};\n')
print(len(out))
