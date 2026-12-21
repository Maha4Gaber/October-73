from PIL import Image, ImageDraw

from pathlib import Path


preview = Path(__file__).resolve().parent.parent / "Preview"
blender = preview / "fayid500_corrected_full_airport.png"
r3f = preview / "fayid500_corrected_r3f_overview.png"
output = preview / "fayid500_corrected_phase_comparison.png"

left = Image.open(blender).convert("RGB").resize((640, 360))
right = Image.open(r3f).convert("RGB").resize((640, 360))
canvas = Image.new("RGB", (1280, 390), (220, 220, 210))
canvas.paste(left, (0, 30))
canvas.paste(right, (640, 30))
draw = ImageDraw.Draw(canvas)
draw.text((20, 8), "Corrected Blender overview", fill=(25, 25, 25))
draw.text((660, 8), "Corrected R3F GLB overview", fill=(25, 25, 25))
canvas.save(output)
print(str(output))
