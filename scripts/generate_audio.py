#!/usr/bin/env python3
"""Генерация озвучки ведущей в public/audio/.

Смешная старушка-сказочница, обычная скорость, без эха:
  * основной движок — edge-tts, голос ru-RU-SvetlanaNeural, pitch="-4Hz", rate="-5%";
  * если сервис Microsoft недоступен — локальный Piper ru_RU-irina-medium:
    length_scale 1.05 (≈ -5% скорости), понижение тона в FFmpeg (rubberband pitch 0.98,
    ≈ -4 Гц), потому что Piper не умеет менять pitch сам.

Постобработка FFmpeg: loudnorm. atempo не используется: playbackRate = 1.0.
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import json
import os
import re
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

EDGE_VOICE = "ru-RU-SvetlanaNeural"
EDGE_PITCH = "-2Hz"
EDGE_RATE = "-3%"
PIPER_LENGTH_SCALE = "1.0"  # обычная скорость, без растягивания
PIPER_MODEL_NAME = "ru_RU-irina-medium"
# Файлы модели (GitHub API blob и конфиг); используются только если нет локальной копии.
PIPER_MODEL_BLOB = (
    "https://api.github.com/repos/fetgrigory/Voice_Assistant/git/blobs/"
    "bff2b025e7e5b36a610fe54eeb0aac0e28bf71a0"
)
PIPER_CONFIG_URL = (
    "https://api.github.com/repos/smseagle/piper-voices/contents/"
    "ru/ru_RU/irina/medium/ru_RU-irina-medium.onnx.json"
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
        "--sentence-silence", "0.25",
        "--output_file", str(wav_file),
    ]
    subprocess.run(cmd, input=text.encode("utf-8"), check=True, capture_output=True)
    out_file.write_bytes(wav_file.read_bytes())
    wav_file.unlink()


def process_audio(raw: Path, target: Path, engine: str) -> None:
    """Только выравнивание громкости. Без сдвига тона, эха и ускорения (rubberband ломает речь)."""
    ffmpeg = get_ffmpeg()
    chain = ["loudnorm=I=-16:TP=-1.5:LRA=11"]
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


GEN_MONTHS = {
    "января": "января", "февраля": "февраля", "марта": "марта", "апреля": "апреля",
    "мая": "мая", "июня": "июня", "июля": "июля", "августа": "августа",
    "сентября": "сентября", "октября": "октября", "ноября": "ноября", "декабря": "декабря",
}
# порядковые числительные в родительном падеже для дат («первого января»)
GEN_DAYS = [
    "", "первого", "второго", "третьего", "четвёртого", "пятого", "шестого", "седьмого", "восьмого",
    "девятого", "десятого", "одиннадцатого", "двенадцатого", "тринадцатого", "четырнадцатого",
    "пятнадцатого", "шестнадцатого", "семнадцатого", "восемнадцатого", "девятнадцатого", "двадцатого",
    "двадцать первого", "двадцать второго", "двадцать третьего", "двадцать четвёртого", "двадцать пятого",
    "двадцать шестого", "двадцать седьмого", "двадцать восьмого", "двадцать девятого", "тридцатого",
    "тридцать первого",
]


def speakable(text: str) -> str:
    """Текст для синтеза речи: числа и знаки превращаются в слова, лишние символы убираются.

    Каждая реплика остаётся целым предложением с обычной пунктуацией — TTS сам ставит паузы.
    """
    from num2words import num2words  # pip install num2words

    t = text.replace("«", "").replace("»", "").replace("„", "").replace("“", "").replace("”", "")
    t = t.replace("…", "...").replace("—", ", ").replace("–", " ").replace("−", " минус ")
    t = re.sub(r"\+(?=\d)", "плюс ", t)
    t = re.sub(r"(\d+)\s*%", r"\1 процентов", t)

    def date(m: re.Match) -> str:
        day = int(m.group(1))
        month = m.group(2)
        return f"{GEN_DAYS[day]} {month}" if 1 <= day <= 31 else m.group(0)

    t = re.sub(r"\b(\d{1,2})\s+(" + "|".join(GEN_MONTHS) + r")\b", date, t)
    t = re.sub(r"\d+", lambda m: num2words(int(m.group(0)), lang="ru"), t)
    t = t.replace("одна тысяча", "тысяча")
    t = re.sub(r"\s+([,.!?])", r"\1", t)
    t = re.sub(r"\s+", " ", t).strip()
    if t and t[-1] not in ".!?":
        t += "."
    return t


def prosody(text: str) -> str:
    return speakable(text)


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
