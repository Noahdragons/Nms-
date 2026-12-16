"""Batch Kokoro TTS: reads [{"text": ..., "out": ...}, ...] as JSON on stdin.
Usage: python3 kokoro_tts.py <voice> <speed>"""
import json, os, sys
import soundfile as sf
from kokoro_onnx import Kokoro

here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'voices')
k = Kokoro(os.path.join(here, 'kokoro-v1.0.onnx'), os.path.join(here, 'voices-v1.0.bin'))
voice, speed = sys.argv[1], float(sys.argv[2])
for job in json.load(sys.stdin):
    audio, sr = k.create(job['text'], voice=voice, speed=speed, lang='en-us')
    sf.write(job['out'], audio, sr)
