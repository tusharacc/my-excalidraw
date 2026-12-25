"""Generate build/icon.png and build/icon.icns (macOS only: uses sips + iconutil)."""
import os, shutil, subprocess
from PIL import Image, ImageDraw, ImageFilter

S, M, R = 1024, 100, 200
os.makedirs("build", exist_ok=True)
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
grad = Image.new("RGBA", (S, S))
gd = ImageDraw.Draw(grad)
for y in range(S):
    t = y / S
    gd.line([(0, y), (S, y)], fill=(int(124 - 40 * t), int(108 - 50 * t), int(240 - 30 * t), 255))
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([M, M, S - M, S - M], R, fill=255)
shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
ImageDraw.Draw(shadow).rounded_rectangle([M, M + 14, S - M, S - M + 14], R, fill=(0, 0, 0, 90))
img = Image.alpha_composite(img, shadow.filter(ImageFilter.GaussianBlur(18)))
img.paste(grad, (0, 0), mask)
d = ImageDraw.Draw(img)
w = (255, 255, 255, 255)
d.rounded_rectangle([230, 260, 560, 480], 30, outline=w, width=26)          # box
d.ellipse([600, 540, 800, 740], outline=w, width=26)                        # circle
d.line([(420, 500), (500, 590), (585, 630)], fill=w, width=26, joint="curve")  # arrow
d.polygon([(605, 640), (555, 580), (540, 665)], fill=w)
d.line([(250, 780), (520, 780)], fill=(255, 255, 255, 190), width=22)       # text lines
d.line([(250, 840), (420, 840)], fill=(255, 255, 255, 140), width=22)
img.save("build/icon.png")

iconset = "build/icon.iconset"
os.makedirs(iconset, exist_ok=True)
for s in (16, 32, 128, 256, 512):
    for scale, suffix in ((1, ""), (2, "@2x")):
        px = s * scale
        subprocess.run(["sips", "-z", str(px), str(px), "build/icon.png", "--out", f"{iconset}/icon_{s}x{s}{suffix}.png"], check=True, capture_output=True)
subprocess.run(["iconutil", "-c", "icns", iconset, "-o", "build/icon.icns"], check=True)
shutil.rmtree(iconset)
