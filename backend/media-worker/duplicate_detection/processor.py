import cv2
import numpy as np


def perceptual_hash(path):
    image = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)
    if image is None:
        raise ValueError("Cannot decode image")
    resized = cv2.resize(image, (32, 32), interpolation=cv2.INTER_AREA)
    coefficients = cv2.dct(resized.astype(np.float32))[:8, :8].flatten()[1:]
    return coefficients > np.median(coefficients)


def compare_images(first, second, threshold=8):
    distance = int(np.count_nonzero(perceptual_hash(first) != perceptual_hash(second)))
    return {"distance": distance, "threshold": threshold,
            "similar": distance <= threshold, "hashBits": 63}
