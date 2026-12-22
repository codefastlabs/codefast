"""Write the canvas's derived boards, frame sizes and positions from its one list, `boards.json`.

Usage: python3 -I boards.py <folder> [--check]

`<folder>` holds the canvas files under their paths without `project/`. The list names every board once, by page and
row. A drawn board is its own file and takes its size from its `$preview`; a derived board (`of`) shows another board in
dark, on a phone or in a state, and its file is written here. `--check` writes nothing and exits 1 when a file differs
from what the list gives.
"""

import html
import json
import math
import re
import sys
from pathlib import Path

BOARD_GAP = 80
ROW_GAP = 120
TITLE_SPACE = 300
PHONE = 390
FLAGS = {True: "{{yes}}", False: "{{no}}"}
SUFFIX = ".dc.html"
PREVIEW = re.compile(r'"\$preview":\s*\{\s*"width":\s*(\d+),\s*"height":\s*(\d+)\s*\}')
IMPORT = re.compile(r'<dc-import name="(\w+)"')

DARK_PROP = '"dark":{"editor":"boolean","default":false,"section":"Appearance"},'

TEMPLATE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="site.css">
</head>
<body>
<x-dc>
<helmet><style>body{{margin:0}}</style></helmet>
<!-- Written from boards.json by the canvas-check skill's boards.py: change the list, not this file. -->
{frame}
  <dc-import name="{of}"{props} hint-size="{hint}"></dc-import>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{{dark_prop}"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ var dark = {dark}; return {{ yes: true, no: false, dark: dark, scheme: dark ? 'dark' : '' }}; }}
}}
</script>
</body>
</html>
"""


def derived_file(board: dict, width: int, height: int) -> str:
    """The file of a board that shows another board in dark, on a phone or in a state."""
    dark = board.get("dark", False)
    # A viewport is one screen: the page under the fold is cut on purpose, which canvas-check reads from the attribute.
    viewport = board.get("viewport", False)
    if width == 1440 and not viewport:
        frame = f'<div class="cf{" dark" if dark else ""}" style="min-height: 100vh;">'
        hint = f"100%,{height}px"
    else:
        mark = "data-viewport " if viewport else ""
        # `.cf` is the page the layout rules measure, so a part narrower than a page takes the tokens alone: at 720px it
        # would otherwise draw its phone layout.
        root = "cf" if width == PHONE or width >= 768 else "cf-part"
        frame = (
            f'<div {mark}class="{root}{" dark" if dark else " {{scheme}}"}" style="position: relative; '
            f'width: {width}px; height: {height}px; overflow: hidden; background: var(--background);">'
        )
        hint = f"{width}px,{height}px"
    props = "".join(
        f' {name}="{FLAGS[value] if isinstance(value, bool) else html.escape(str(value))}"'
        for name, value in board.get("props", {}).items()
    )
    return TEMPLATE.format(
        title=html.escape(board["title"], quote=False),
        frame=frame,
        of=board["of"],
        props=props + ' dark="{{dark}}"',
        hint=hint,
        dark_prop="" if dark else DARK_PROP,
        dark="true" if dark else "this.props.dark ?? false",
        w=width,
        h=height,
    )


def note_height(note: dict) -> int:
    """Room for a sticky note: the canvas sizes it to its text, so this errs on the tall side."""
    per_line = note["w"] / 8
    lines = sum(max(1, math.ceil(len(line) / per_line)) for line in note["text"].split("\n"))
    return lines * 24 + 48


def main() -> None:
    folder = Path(sys.argv[1])
    check = "--check" in sys.argv[2:]
    listed = json.loads((folder / "boards.json").read_text())
    canvas = json.loads((folder / "canvas.json").read_text())
    files: dict[str, str] = {}
    sizes: dict[str, tuple[int, int]] = {}
    problems: list[str] = []

    entries = [board for page in listed["pages"] for row in page["rows"] for board in row["boards"]]
    names = [board["name"] for board in entries]
    problems += [f"{name}: listed twice" for name in sorted({n for n in names if names.count(n) > 1})]
    on_disk = {path.name.removesuffix(SUFFIX) for path in folder.glob(f"*{SUFFIX}")}
    derived = {board["name"] for board in entries if "of" in board}
    problems += [f"{name}: a file no row lists" for name in sorted(on_disk - set(names))]
    problems += [f"{name}: listed, but has no file" for name in sorted(set(names) - on_disk - derived)]

    for board in entries:
        if "of" not in board and board["name"] in on_disk:
            source = (folder / f'{board["name"]}{SUFFIX}').read_text()
            found = PREVIEW.search(source)
            if found is None:
                problems.append(f'{board["name"]}: no $preview size')
                continue
            sizes[board["name"]] = (int(found[1]), int(found[2]))
            missing = set(IMPORT.findall(source)) - set(names)
            problems += [f'{board["name"]}: imports {name}, which no row lists' for name in sorted(missing)]
    for board in entries:
        if "of" in board:
            if board["of"] not in sizes and not ("w" in board and "h" in board):
                problems.append(f'{board["name"]}: of {board["of"]}, which is not a drawn board, so it needs w and h')
                continue
            if board["of"] not in names:
                problems.append(f'{board["name"]}: of {board["of"]}, which no row lists')
            source_w, source_h = sizes.get(board["of"], (0, 0))
            width, height = board.get("w", source_w), board.get("h", source_h)
            sizes[board["name"]] = (width, height)
            files[board["name"] + SUFFIX] = derived_file(board, width, height)
    problems += [f"{name}: {w}×{h} is outside 40–8000" for name, (w, h) in sizes.items() if not (40 <= w <= 8000 and 40 <= h <= 8000)]
    if problems:
        sys.exit("\n".join(problems))

    boards: dict[str, dict] = {}
    notes: dict[str, dict] = {}
    for page in listed["pages"]:
        y = 0
        title: dict | None = None
        for index, row in enumerate(page["rows"]):
            if "title" in row:
                y += TITLE_SPACE if index > 0 else 0
                title = {"kind": "title1", "page": page["id"], "text": row["title"], "w": 240, "maxW": 0, "x": 0, "y": y - TITLE_SPACE}
                notes[row["id"]] = title
            x = 0
            bottom = y
            for board in row["boards"]:
                width, height = sizes[board["name"]]
                entry = {"x": x, "y": y, "w": width, "h": height, "page": page["id"], "title": board["title"]}
                if board.get("expand"):
                    entry["expand"] = "fill"
                if board.get("interactive"):
                    entry["is_interactive"] = True
                boards[board["name"] + SUFFIX] = entry
                x += width + BOARD_GAP
                bottom = max(bottom, y + height)
            if title is not None:
                title["maxW"] = min(8000, max(title["maxW"], x - BOARD_GAP, 1440))
            for note in row.get("notes", []):
                notes[note["id"]] = {"fill": note["fill"], "page": page["id"], "text": note["text"], "w": note["w"], "x": x, "y": y}
                x += note["w"] + BOARD_GAP
                bottom = max(bottom, y + note_height(note))
            y = bottom + ROW_GAP

    canvas["pages"] = [{"id": page["id"], "name": page["name"]} for page in listed["pages"]]
    canvas["boards"], canvas["order"] = boards, list(boards)
    canvas["notes"], canvas["noteOrder"] = notes, list(notes)
    files["canvas.json"] = json.dumps(canvas, ensure_ascii=False, indent=2) + "\n"

    changed = [name for name, text in files.items() if not (folder / name).exists() or (folder / name).read_text() != text]
    if check:
        if changed:
            sys.exit("Differ from boards.json:\n" + "\n".join(changed))
    else:
        for name in changed:
            (folder / name).write_text(files[name])
    print(f"{len(boards)} boards on {len(listed['pages'])} pages, {len(derived)} derived; {len(changed)} files written")


if __name__ == "__main__":
    main()
