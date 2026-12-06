"""Rebuild the game sprites from the mechanic artwork using Pillow, NumPy and SciPy."""
from pathlib import Path
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import label

FRAME_WIDTH, FRAME_HEIGHT = 128, 174
CHARACTER_HEIGHT = 162
ALPHA_THRESHOLD = 145


def prepare_frame(cell):
    pixels = np.array(cell)
    labels, _ = label(pixels[:, :, 3] > ALPHA_THRESHOLD)
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    pixels[:, :, 3] = np.where(sizes[labels] > 100, 255, 0)
    sprite = Image.fromarray(pixels)
    sprite = sprite.crop(sprite.getbbox())

    # Keep the head centered as the limbs move between poses.
    alpha = np.array(sprite)[:, :, 3]
    head_columns = np.where(alpha[:int(sprite.height * .33)] > 0)[1]
    head_center = (head_columns.min() + head_columns.max()) / 2
    scale = CHARACTER_HEIGHT / sprite.height
    size = (round(sprite.width * scale), CHARACTER_HEIGHT)
    pixels = np.array(sprite.resize(size, Image.Resampling.LANCZOS))
    pixels[:, :, 3] = np.where(pixels[:, :, 3] > ALPHA_THRESHOLD, 255, 0)
    frame = Image.new("RGBA", (FRAME_WIDTH, FRAME_HEIGHT))
    frame.paste(Image.fromarray(pixels), (round(FRAME_WIDTH / 2 - head_center * scale), FRAME_HEIGHT - 5 - CHARACTER_HEIGHT))
    return frame


def main(source_path):
    with Image.open(source_path) as image:
        source = image.convert("RGBA")

    frames = []
    for row in range(3):
        for column in range(4):
            xs = [round(x * source.width / 4) for x in (column, column + 1)]
            ys = [round(y * source.height / 3) for y in (row, row + 1)]
            frames.append(prepare_frame(source.crop((xs[0], ys[0], xs[1], ys[1]))))

    # Slots shared with the animation tracks in game.js.
    order = [0, 9, 1, 2, 10, 3, 4, 1, 2, 10, 5, 6, 5, 6, 7, 8]
    sheet = Image.new("RGBA", (FRAME_WIDTH * len(order), FRAME_HEIGHT))
    for slot, frame in enumerate(order):
        sheet.paste(frames[frame], (slot * FRAME_WIDTH, 0))

    assets = Path(__file__).resolve().parents[1] / "assets"
    sheet.save(assets / "worker-sheet.png")
    frames[0].save(assets / "worker.png")


if __name__ == "__main__":
    source_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("worker-source.png")
    main(source_path)
