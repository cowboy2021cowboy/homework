#!/usr/bin/env python3
"""
Liam's YouTube-to-text helper
=============================
Paste a YouTube link (or several) and get the Chinese text of the video as a .txt file.
It does NOT need captions: it downloads the sound and turns the speech into text with Whisper,
all on your own computer.

Usage
  python liam-transcribe.py                      (it will ask you to paste links)
  python liam-transcribe.py LINK1 LINK2 ...
  python liam-transcribe.py links.txt            (a text file with one link per line)
  python liam-transcribe.py my-video.mp4         (a file you already have)

Options
  --model tiny|base|small|medium   speed vs accuracy (default: small)
  --out FOLDER                     where to save the .txt files

The text of everything is also copied to your clipboard, ready to paste into
Liam's page: Video Study Plan -> Add a video -> step 3.
"""
import argparse
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

JUNK = re.compile(r"字幕由|字幕志愿|Amara|订阅|訂閱|点赞|點贊|请不吝|請不吝|感谢收看|感謝收看|谢谢观看|謝謝觀看|Subtitles by|Thanks for watching", re.I)
MEDIA_EXT = {".mp3", ".m4a", ".wav", ".mp4", ".webm", ".mkv", ".mov", ".aac", ".flac", ".ogg", ".opus"}


SETUP_LINE = ('curl -LsSf https://astral.sh/uv/install.sh | sh && ~/.local/bin/uv venv --python 3.12 ~/liam-tools && '
              '~/.local/bin/uv pip install --python ~/liam-tools/bin/python -U "yt-dlp[default]" faster-whisper opencc-python-reimplemented deno "av<19"')
UPDATE_LINE = '~/.local/bin/uv pip install --python "%s" -U "yt-dlp[default]" deno' % sys.executable
AV_FIX_LINE = '~/.local/bin/uv pip install --python "%s" "av<19"' % sys.executable

# YouTube needs a small JavaScript engine (deno). It is installed next to this Python, so make sure yt-dlp can find it.
os.environ["PATH"] = os.path.dirname(sys.executable) + os.pathsep + os.environ.get("PATH", "")


def die(msg):
    print("\n❌ " + msg)
    sys.exit(1)


def clean_name(s):
    return re.sub(r'[\\/:*?"<>|\r\n]+', " ", s).strip()[:80] or "video"


def to_simplified(text):
    try:
        from opencc import OpenCC
    except ImportError:
        return text
    return OpenCC("t2s").convert(text)


def tidy(lines):
    """Drop made-up credits and immediate repeats that Whisper produces on silence or music."""
    out = []
    for ln in lines:
        ln = ln.strip()
        if not ln or JUNK.search(ln):
            continue
        if out and out[-1] == ln:
            continue
        out.append(ln)
    return to_simplified("\n".join(out))


def split_sentences(text):
    return re.sub(r"([。！？!?])[ \t]*", r"\1\n", text).replace("\n\n", "\n").strip()


def download_audio(url, folder):
    try:
        import yt_dlp
    except ImportError:
        die("yt-dlp is not installed. Please do the one-time setup again from Liam's page.")
    opts = {
        "format": "bestaudio/best",          # no ffmpeg needed: Whisper reads the downloaded audio directly
        "outtmpl": os.path.join(folder, "%(id)s.%(ext)s"),
        "quiet": True,
        "no_warnings": True,
        "noprogress": True,
    }
    found = []
    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(url, download=True)
        entries = info.get("entries") if info else None
        for e in (list(entries) if entries else [info]):
            if not e:
                continue
            path = ydl.prepare_filename(e)
            if not os.path.exists(path):          # the extension can differ after merging
                stem = os.path.splitext(path)[0]
                cands = [p for p in os.listdir(folder) if os.path.splitext(p)[0] == os.path.basename(stem)]
                path = os.path.join(folder, cands[0]) if cands else path
            found.append((e.get("title") or e.get("id") or "video", path))
    return found


_model = None


def get_model(name):
    global _model
    if _model is None:
        try:
            from faster_whisper import WhisperModel
        except ImportError:
            die("faster-whisper is not installed. See the setup steps on Liam's page (or run: pip install faster-whisper).")
        print("   Loading the speech model '%s' (the first time it downloads, then it is saved)…" % name)
        _model = WhisperModel(name, device="cpu", compute_type="int8")
    return _model


def transcribe(path, model_name):
    model = get_model(model_name)
    segments, info = model.transcribe(
        path,
        language="zh",
        initial_prompt="以下是普通话的句子。",   # nudges the model toward simplified Chinese
        vad_filter=True,                           # skip silence and music
        beam_size=5,
    )
    total = getattr(info, "duration", 0) or 0
    lines = []
    for seg in segments:
        lines.append(seg.text)
        if total:
            print("\r   … %d%%" % min(100, int(seg.end / total * 100)), end="", flush=True)
    print("\r   … 100%   ")
    return tidy(lines)


def copy_to_clipboard(text):
    cmds = [["pbcopy"], ["clip"], ["xclip", "-selection", "clipboard"], ["wl-copy"]]
    for c in cmds:
        if shutil.which(c[0]):
            try:
                subprocess.run(c, input=text.encode("utf-16-le" if c[0] == "clip" else "utf-8"), check=True)
                return True
            except Exception:
                pass
    return False


def collect_inputs(args):
    items = []
    for a in args:
        p = pathlib.Path(a).expanduser()
        if p.is_file() and p.suffix.lower() == ".txt":
            items += [ln.strip() for ln in p.read_text(encoding="utf-8").splitlines() if ln.strip() and not ln.startswith("#")]
        else:
            items.append(a)
    return items


def main():
    if sys.version_info < (3, 10):
        die("This Python (%d.%d) is too old for the current YouTube downloader.\n"
            "   Please run the new one-time setup line from Liam's page (it installs a newer Python), then run this again with ~/liam-tools/bin/python." % sys.version_info[:2])
    ap = argparse.ArgumentParser(description="Turn YouTube videos (or audio files) into Chinese text.")
    ap.add_argument("inputs", nargs="*", help="YouTube links, a links.txt file, or audio/video files")
    ap.add_argument("--model", default="small", help="tiny, base, small (default) or medium")
    ap.add_argument("--out", default=str(pathlib.Path.home() / "Documents" / "Liam transcripts"))
    ap.add_argument("--one-line", action="store_true", help="do not put each sentence on its own line")
    args = ap.parse_args()

    items = collect_inputs(args.inputs)
    if not items:
        print("Paste one or more YouTube links (one per line). Press Enter on an empty line when done:")
        while True:
            try:
                ln = input("> ").strip()
            except EOFError:
                break
            if not ln:
                break
            items.append(ln)
    if not items:
        die("No links given.")

    out_dir = pathlib.Path(args.out).expanduser()
    out_dir.mkdir(parents=True, exist_ok=True)
    results = []

    for n, item in enumerate(items, 1):
        print("\n[%d/%d] %s" % (n, len(items), item))
        tmp = tempfile.mkdtemp(prefix="liamyt_")
        try:
            p = pathlib.Path(item).expanduser()
            if p.is_file() and p.suffix.lower() in MEDIA_EXT:
                jobs = [(p.stem, str(p))]
            else:
                print("   Downloading the sound…")
                jobs = download_audio(item, tmp)
            for title, path in jobs:
                print("   Turning speech into text: %s" % title)
                text = transcribe(path, args.model)
                if not args.one_line:
                    text = split_sentences(text)
                if not text.strip():
                    print("   ⚠️  No speech was found in this one.")
                    continue
                dest = out_dir / (clean_name(title) + ".txt")
                k = 2
                while any(dest == d for _, d, _ in results):   # two videos with the same title
                    dest = out_dir / ("%s (%d).txt" % (clean_name(title), k))
                    k += 1
                dest.write_text(text + "\n", encoding="utf-8")
                results.append((title, dest, text))
                print("   ✅ Saved: %s" % dest)
        except SystemExit:
            raise
        except Exception as e:  # keep going with the next link
            print("   ❌ Could not do this one: %s" % e)
            msg = str(e)
            if "metadata_errors" in msg:
                print("      The audio reader is too new for the speech tool. Fix it with this one line, then run again:")
                print("      " + AV_FIX_LINE)
            if any(k in msg for k in ("reloaded", "403", "JavaScript", "Sign in", "nsig", "unable to extract")):
                try:
                    import yt_dlp.version as _v
                    print("      Your downloader is version %s. YouTube changes often, so try updating it:" % _v.__version__)
                except Exception:
                    print("      YouTube changes often, so try updating the downloader:")
                print("      " + UPDATE_LINE)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)

    if not results:
        die("Nothing was converted.")
    combined = "\n\n".join(t for _, _, t in results)
    ok = copy_to_clipboard(combined)
    print("\nDone! %d video(s) saved in: %s" % (len(results), out_dir))
    print("📋 The text was copied to your clipboard — paste it into Liam's page (Video Study Plan → Add a video → step 3)." if ok
          else "Open the .txt file(s) above, copy the text, and paste it into Liam's page (Video Study Plan → Add a video → step 3).")


if __name__ == "__main__":
    main()
