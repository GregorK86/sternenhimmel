import sys, random, math
from PIL import Image, ImageDraw, ImageFilter
out = sys.argv[1]; N = 1024
img = Image.new('RGB', (N, N))
d = ImageDraw.Draw(img)
for y in range(N):
    t = y / N
    d.line([(0, y), (N, y)], fill=(int(20 + 40 * t), int(26 + 20 * t), int(80 + 40 * t)))
glow = Image.new('L', (N, N), 0); gd = ImageDraw.Draw(glow)
random.seed(7)
stars = [(random.random() * N, random.random() * N, random.random() ** 3 * 9 + 2) for _ in range(70)]
for x, y, r in stars: gd.ellipse([x - r * 2.5, y - r * 2.5, x + r * 2.5, y + r * 2.5], fill=90)
glow = glow.filter(ImageFilter.GaussianBlur(10))
img.paste((200, 210, 255), (0, 0), glow)
d = ImageDraw.Draw(img)
for x, y, r in stars: d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 250, 235))
# Mondsichel
moon = Image.new('L', (N, N), 0); md = ImageDraw.Draw(moon)
cx, cy, R = 470, 520, 300
md.ellipse([cx - R, cy - R, cx + R, cy + R], fill=255)
md.ellipse([cx - R + 150, cy - R - 70, cx + R + 150, cy + R - 70], fill=0)
mg = moon.filter(ImageFilter.GaussianBlur(40))
img.paste((255, 220, 140), (0, 0), mg.point(lambda v: v * 0.6))
img.paste((255, 226, 150), (0, 0), moon)
# großer Stern
def stern(cx, cy, ra, ri):
    return [(cx + (ra if i % 2 == 0 else ri) * math.sin(i * math.pi / 5), cy - (ra if i % 2 == 0 else ri) * math.cos(i * math.pi / 5)) for i in range(10)]
d.polygon(stern(760, 330, 120, 50), fill=(255, 236, 160))
for s in (512, 192, 180):
    img.resize((s, s), Image.LANCZOS).save(f'{out}/icon-{s}.png')
