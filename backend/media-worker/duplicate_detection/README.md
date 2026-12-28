# Duplicate detection

`processor.py` computes a 63-bit grayscale DCT perceptual hash (excluding the DC coefficient) with OpenCV and compares Hamming distance. The initial threshold is 8 bits. Diagnostics test a resized image and unrelated image. Threshold tuning and video-level frame sampling remain future work; similar images are not proof that videos are duplicates.
