"""Build an isolated playtest from the current local commit, excluding all private files."""
from base64 import b64encode
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess as sp
import zipfile

ROOT = Path(__file__).resolve().parent.parent
FILES = ("site", "atlas_preview.py", "preview.py", "build-atlas.cjs", "build-jingzhou.cjs",
         "creative/embed-dream.cjs", "scripts/atomic-build.cjs", "LICENSE", "PLAYTEST.html")


def git(*args):
    return sp.check_output(("git", *args), cwd=ROOT)


def package():
    rev = git("rev-parse", "HEAD").decode().strip()
    stamp = datetime.fromtimestamp(int(git("show", "-s", "--format=%ct", rev)), timezone.utc)
    out = ROOT / "artifacts" / "playtest"
    out.mkdir(parents=True, exist_ok=True)
    target = out / "三国图志-本地试玩.zip"
    with TemporaryDirectory(prefix="atlas-", dir=out) as tmp:
        tmp = Path(tmp)
        # Never walk the working tree or copy old builds, profiles, notebooks or logs.
        data = git("archive", "--format=zip", rev, "--", *FILES)
        with zipfile.ZipFile(BytesIO(data)) as snapshot:
            snapshot.extractall(tmp)
            paths = [name for name in snapshot.namelist() if not name.endswith("/")]
        sp.run(["node", "build-atlas.cjs"], check=True, cwd=tmp)
        (tmp / "artifacts" / "sanguomap.html").replace(tmp / "sanguomap.html")
        guide = (tmp / "PLAYTEST.html").read_text(encoding="utf-8").replace("本地开发版", "本地试玩 · "+rev[:8])
        art = "site/images/atlas/crossing.webp"
        guide = guide.replace("artifacts/sanguomap.html", "sanguomap.html")
        guide = guide.replace(art, "data:image/webp;base64,"+b64encode((tmp / art).read_bytes()).decode())
        (tmp / "从这里开始.html").write_text(guide, encoding="utf-8")
        paths.remove("PLAYTEST.html")
        paths.extend(["sanguomap.html", "从这里开始.html"])
        package_file = tmp / target.name
        with zipfile.ZipFile(package_file, "w", zipfile.ZIP_DEFLATED) as archive:
            for path in sorted(paths):
                info = zipfile.ZipInfo("三国图志/"+path, stamp.timetuple()[:6])
                info.external_attr = 0o100644 << 16
                archive.writestr(info, (tmp / path).read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
        with zipfile.ZipFile(package_file) as archive:
            bad = archive.testzip()
            if bad:
                raise ValueError(bad)
        for name in ("从这里开始.html", "sanguomap.html", target.name):
            (tmp / name).replace(out / name)
        print(rev[:8], len(paths), "files", target)


if __name__ == "__main__":
    package()
