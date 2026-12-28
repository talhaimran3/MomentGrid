# Scene detection

`processor.py` uses PySceneDetect ContentDetector to extract start and end times (seconds). The synthetic two-scene test validates the boundary at one second. Scene boundaries help find candidate clips; they do not determine whether footage is interesting.
