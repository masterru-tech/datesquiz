#!/usr/bin/env python3
"""Генерация озвучки ведущего в public/audio/.

Мужской богатырский голос-сказитель, медленнее и солиднее, без ускорения:
  * основной движок — edge-tts, голос ru-RU-DmitryNeural, pitch="-15Hz", rate="-10%";
  * если сервис Microsoft недоступен — локальный Piper ru_RU-dmitri-medium:
    length_scale 1.1 (≈ -10% скорости) и понижение тона в FFmpeg (rubberband pitch 0.89,
    что соответствует примерно -15 Гц), потому что Piper не умеет менять pitch сам.

Общая постобработка FFmpeg: equalizer (подъём низов на 100 Гц), bass=g=4, loudnorm.
Эха нет, atempo не используется: воспроизведение идёт с playbackRate = 1.0.

Выразительность: в тексты добавлены паузы (многоточия) и акценты (восклицания),
а некоторые фразы начинаются со «Слушай внимательно!..».
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "src" / "data" / "questions.json"
AUDIO_DIR = ROOT / "public" / "audio"
CACHE_DIR = Path(os.environ.get("DATESQUIZ_CACHE", "/tmp/datesquiz-tts"))

EDGE_VOICE = "ru-RU-DmitryNeural"
EDGE_PITCH = "-15Hz"
EDGE_RATE = "-10%"
PIPER_LENGTH_SCALE = "1.1"  # длиннее = медленнее (≈ -10%)
PIPER_PITCH_RATIO = "0.89"  # понижение тона для Piper (≈ -15 Гц)
PIPER_MODEL_NAME = "ru_RU-dmitri-medium"
# Файлы модели (GitHub API blob и конфиг); используются только если нет локальной копии.
PIPER_MODEL_BLOB = (
    "https://api.github.com/repos/Fahrenheight352/losyash/git/blobs/"
    "850fd015f0c142cff0e0e5db191ef0aa88f6fb3e"
)
PIPER_CONFIG_URL = (
    "https://api.github.com/repos/smseagle/piper-voices/contents/"
    "ru/ru_RU/dmitri/medium/ru_RU-dmitri-medium.onnx.json"
)


def get_ffmpeg() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError as exc:
        raise RuntimeError(
            "FFmpeg не найден. Установите ffmpeg или `pip install imageio-ffmpeg`."
        ) from exc


def _api_json(url: str) -> dict:
    req = urllib.request.Request(
        url, headers={"Accept": "application/vnd.github+json", "User-Agent": "datesquiz"}
    )
    with urllib.request.urlopen(req, timeout=180) as resp:
        return json.load(resp)


def get_piper_model() -> tuple[Path, Path]:
    model = Path(os.environ.get("PIPER_MODEL", CACHE_DIR / f"{PIPER_MODEL_NAME}.onnx"))
    config = Path(os.environ.get("PIPER_CONFIG", CACHE_DIR / f"{PIPER_MODEL_NAME}.onnx.json"))
    if model.exists() and model.stat().st_size > 1_000_000 and config.exists():
        return model, config
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    if not model.exists() or model.stat().st_size <= 1_000_000:
        print(f"  Загружаю локальную модель Piper {PIPER_MODEL_NAME} (63 МБ)…", flush=True)
        model.write_bytes(base64.b64decode(_api_json(PIPER_MODEL_BLOB)["content"]))
    if not config.exists():
        config.write_bytes(base64.b64decode(_api_json(PIPER_CONFIG_URL)["content"]))
    return model, config


def edge_synthesize(text: str, out_file: Path) -> None:
    import edge_tts

    async def run() -> None:
        communicate = edge_tts.Communicate(text, EDGE_VOICE, rate=EDGE_RATE, pitch=EDGE_PITCH)
        await communicate.save(str(out_file))

    asyncio.run(run())


def piper_synthesize(text: str, out_file: Path) -> None:
    model, config = get_piper_model()
    wav_file = out_file.with_suffix(".raw.wav")
    cmd = [
        "piper",
        "--model", str(model),
        "--config", str(config),
        "--length_scale", PIPER_LENGTH_SCALE,
        "--output_file", str(wav_file),
    ]
    subprocess.run(cmd, input=text.encode("utf-8"), check=True, capture_output=True)
    out_file.write_bytes(wav_file.read_bytes())
    wav_file.unlink()


def process_audio(raw: Path, target: Path, engine: str) -> None:
    """Богатырский тембр: подъём низов, бас, без эха и без ускорения."""
    ffmpeg = get_ffmpeg()
    chain = []
    if engine == "piper":
        # Piper не умеет pitch — понижаем тон в FFmpeg, темп сохраняется
        chain.append(f"rubberband=pitch={PIPER_PITCH_RATIO}")
    chain += ["equalizer=f=100:t=q:w=1:g=5", "bass=g=4", "loudnorm=I=-16:TP=-1.5:LRA=11"]
    cmd = [
        ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(raw),
        "-af", ",".join(chain),
        "-ac", "1", "-ar", "22050",
        "-codec:a", "libmp3lame", "-b:a", "96k",
        str(target),
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg failed: {result.stderr.strip()}")


def prosody(text: str) -> str:
    """Паузы для живой интонации: многоточие после вопросов и восклицаний, а не монотонная строка."""
    text = text.replace("? ", "?.. ").replace("! ", "!.. ")
    return text


def collect_lines() -> list[tuple[str, str]]:
    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    lines: list[tuple[str, str]] = []
    letters = "АБВГ"
    for q in data["questions"]:
        text = prosody(q.get("audio") or q["text"])
        if q.get("type") == "choice" and q.get("options"):
            # Ведущий зачитывает варианты, чтобы играли и дети.
            opts = "; ".join(f"{letters[i]}: {o}" for i, o in enumerate(q["options"]))
            text = f"{text} Варианты: {opts}."
        lines.append((q["id"], text))
    for key, text in data["reactions"].items():
        lines.append((f"react-{key}", prosody(text)))
    return lines


def detect_engine(preferred: str) -> str:
    if preferred != "auto":
        return preferred
    try:
        import edge_tts
    except ImportError:
        return "piper"

    async def probe() -> None:
        async for chunk in edge_tts.Communicate("Проверка", EDGE_VOICE).stream():
            if chunk["type"] == "audio":
                return

    try:
        asyncio.run(asyncio.wait_for(probe(), timeout=20))
        return "edge"
    except Exception:
        print("edge-tts недоступен в этой сети → использую локальный мужской голос Piper (Dmitri).", flush=True)
        return "piper"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", choices=["auto", "edge", "piper"], default="auto")
    parser.add_argument("--force", action="store_true", help="Перезаписать существующие MP3")
    parser.add_argument("--only", nargs="*", help="Сгенерировать только указанные id")
    args = parser.parse_args()

    lines = collect_lines()
    if args.only:
        wanted = set(args.only)
        lines = [(key, text) for key, text in lines if key in wanted]
    todo = [(key, text) for key, text in lines if args.force or not (AUDIO_DIR / f"{key}.mp3").exists()]
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    if not todo:
        print(f"Все {len(lines)} файлов уже есть в {AUDIO_DIR}. Используйте --force для пересоздания.")
        return

    engine = detect_engine(args.engine)
    print(f"Движок: {engine}. Файлов к генерации: {len(todo)} из {len(lines)}", flush=True)
    if engine == "piper":
        get_piper_model()  # скачать модель один раз до параллельного запуска

    def build(item: tuple[str, str]) -> str:
        key, text = item
        target = AUDIO_DIR / f"{key}.mp3"
        with tempfile.TemporaryDirectory(prefix="datesquiz-tts-") as tmp:
            raw = Path(tmp) / "raw.mp3"
            if engine == "edge":
                edge_synthesize(text, raw)
            else:
                piper_synthesize(text, raw)
            process_audio(raw, target, engine)
        return key

    done = 0
    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = {pool.submit(build, item): item[0] for item in todo}
        for fut in as_completed(futures):
            key = futures[fut]
            try:
                fut.result()
                done += 1
                if done % 10 == 0 or done == len(todo):
                    print(f"  Готово {done}/{len(todo)}", flush=True)
            except Exception as exc:
                print(f"  ОШИБКА {key}: {exc}", file=sys.stderr, flush=True)
                raise
    print(f"Готово! MP3 сохранены в {AUDIO_DIR} ({len(lines)} реплик).")


if __name__ == "__main__":
    main()
