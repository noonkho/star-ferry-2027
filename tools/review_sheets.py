# Join the numbered pictures into sheets. Run in review/:  uv run --with pillow python ../tools/review_sheets.py
from PIL import Image; from glob import glob
SHEETS = {'1_screens_and_ride': ('P', 'A', 5, 520), '2_drones': ('D', '', 6, 470), '3_fireworks_and_docking': ('F', 'E', 6, 470), '4_camera_views': ('V', '', 5, 520), '5_buildings': ('B', '', 2, 1200), '6_computer_screen': ('W', '', 2, 1200)}
for name, (a, b, cols, w) in SHEETS.items():
    pics = [Image.open(f) for k in (a, b) if k for f in sorted(glob(k + '[0-9][0-9].jpg'))]; pics = [p.resize((w, round(p.height * w / p.width))) for p in pics]; h = max(p.height for p in pics); rows = -(-len(pics) // cols)
    s = Image.new('RGB', (cols * (w + 12) + 12, rows * (h + 12) + 12), '#ffffff')
    for i, p in enumerate(pics): s.paste(p, (12 + i % cols * (w + 12), 12 + i // cols * (h + 12)))
    s.save(f'SHEET_{name}.jpg', quality=88); print(name, len(pics), s.size)
