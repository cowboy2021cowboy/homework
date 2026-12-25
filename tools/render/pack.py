"""Crop the rendered sprites of each character to one common box (so frames do not jump) and save everything as webp. python pack.py renders_dir props_dir out_dir"""
import sys, glob, os; from PIL import Image
src, props, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True)
for k in 'prbm':
    F = sorted(glob.glob(f'{src}/{k}-*.png')); ims = {f: Image.open(f).convert('RGBA') for f in F}; idle = ims[f'{src}/{k}-idle.png']; W = idle.width
    B = [im.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox() for im in ims.values()]; l, t, r = min(b[0] for b in B), min(b[1] for b in B), max(b[2] for b in B); foot = idle.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox()[3]
    half = max(W / 2 - l, r - W / 2) + 3; box = (int(W / 2 - half), max(0, t - 3), int(W / 2 + half), min(idle.height, foot + 4))
    for f, im in ims.items(): im.crop(box).save(f'{out}/{os.path.basename(f)[:-4]}.webp', quality=84, method=6)
    print(k, box)
for n in ['apple', 'banana', 'milk', 'money', 'cart']: im = Image.open(f'{props}/{n}.png').convert('RGBA'); im.crop(im.getbbox()).save(f'{out}/{n}.webp', quality=86, method=6)
for f in glob.glob(f'{props}/bg-*.png'): Image.open(f).convert('RGB').save(f'{out}/{os.path.basename(f)[:-4]}.webp', quality=82, method=6)
