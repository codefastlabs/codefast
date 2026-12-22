"""Write the canvas's derived boards, frame sizes and positions from its one list, `boards.json`.

Usage: python3 -I boards.py <folder> [--check]

`<folder>` holds the canvas files under their paths without `project/`. The list names every board once, by page and
row. A drawn board is its own file and takes its size from its `$preview`; a derived board (`of`) shows another board in
dark, on a phone or in a state, and its file is written here. `--check` writes nothing and exits 1 when a file differs
from what the list gives.

A row holds one design and its versions, or a grid of designs that have none. The versions stand in the columns of their
section, the rows under one title: the design, `Dark`, `Phone`, then every other state. A list that breaks this order, a
name that does not say what the board shows, or a part built from a later level is refused.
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
LEVELS = ["atoms", "molecules", "organisms", "templates"]
SHARED = "shared"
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


def column(board: dict, row: dict) -> int:
    """Which column of its section a version stands in: 0 the design, 1 dark, 2 phone, 3 any other state."""
    first = row["boards"][0]["name"]
    if board["name"] == first:
        return 2 if "of" in board and first.endswith("Phone") else 0
    return {f"{first}Dark": 1, f"{first}Phone": 2}.get(board["name"], 3)


def is_grid(row: dict) -> bool:
    """Whether the row's boards stand one after another, outside the columns: none is a version of another."""
    return all("of" not in board for board in row["boards"])


def sections(page: dict) -> list[list[dict]]:
    """The page's rows, split where a row has a title."""
    split: list[list[dict]] = []
    for row in page["rows"]:
        if "title" in row or not split:
            split.append([])
        split[-1].append(row)
    return split


def layout_problems(pages: list[dict], imports: dict[str, set[str]]) -> list[str]:
    problems: list[str] = []
    page_of = {board["name"]: page["id"] for page in pages for row in page["rows"] for board in row["boards"]}
    versioned = {board["of"] for page in pages for row in page["rows"] for board in row["boards"] if "of" in board}
    level_of: dict[str, int] = {}
    for page in pages:
        found: list[int] = []
        for section in sections(page):
            level = section[0].get("level")
            if page["id"] == SHARED:
                if level not in LEVELS:
                    problems.append(f'{section[0].get("id", SHARED)}: a section of {SHARED} names its level, one of {", ".join(LEVELS)}')
                    continue
                found.append(LEVELS.index(level))
                level_of |= {board["name"]: found[-1] for row in section for board in row["boards"]}
            for row in section:
                names = [board["name"] for board in row["boards"]]
                if is_grid(row):
                    problems += [f"{name}: has versions, so it takes a row of its own" for name in names if name in versioned and len(names) > 1]
                    continue
                design = row["boards"][0].get("of", names[0])
                problems += [
                    f'{board["name"]}: shows another design than {design}, the one its row holds'
                    for board in row["boards"]
                    if design != board.get("of", board["name"]) and design not in imports.get(board["name"], set())
                ]
                columns = [column(board, row) for board in row["boards"]]
                stem = names[0].removesuffix("Dark").removesuffix("Phone")
                if columns != sorted(columns) or stem in names[1:]:
                    problems.append(f'{names[0]}: its row goes design, Dark, Phone, then the other states; found {", ".join(names)}')
        if found != sorted(set(found)):
            problems.append(f'{page["id"]}: its sections go {", ".join(LEVELS)}, each once')
        for board in (board for row in page["rows"] for board in row["boards"] if "of" in board):
            for suffix, shown in (("Dark", board.get("dark", False)), ("Phone", board.get("w") == PHONE)):
                if board["name"].endswith(suffix) != shown:
                    problems.append(f'{board["name"]}: a name ends in {suffix} when, and only when, the board shows it')
    for name, parts in imports.items():
        for part in sorted(parts & set(page_of)):
            if page_of[part] not in (SHARED, page_of[name]):
                problems.append(f"{name}: imports {part} from {page_of[part]}; what two pages use is drawn on {SHARED}")
            elif name in level_of and part in level_of and level_of[part] > level_of[name]:
                problems.append(f"{name}: imports {part}, which is on a later level")
    return problems


def main() -> None:
    folder = Path(sys.argv[1])
    check = "--check" in sys.argv[2:]
    listed = json.loads((folder / "boards.json").read_text())
    canvas = json.loads((folder / "canvas.json").read_text())
    files: dict[str, str] = {}
    sizes: dict[str, tuple[int, int]] = {}
    problems: list[str] = []
    imports: dict[str, set[str]] = {}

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
            imports[board["name"]] = set(IMPORT.findall(source))
            missing = imports[board["name"]] - set(names)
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
    problems += layout_problems(listed["pages"], imports)
    if problems:
        sys.exit("\n".join(problems))

    boards: dict[str, dict] = {}
    notes: dict[str, dict] = {}
    for page in listed["pages"]:
        y = 0
        title: dict | None = None
        starts: dict[int, list[int]] = {}
        for section in sections(page):
            widths = [0, 0, 0]
            for row in section:
                for board in [] if is_grid(row) else row["boards"]:
                    if (at := column(board, row)) < 3:
                        widths[at] = max(widths[at], sizes[board["name"]][0] + BOARD_GAP)
            for row in section:
                starts[id(row)] = [0, widths[0], widths[0] + widths[1], sum(widths)]
        for index, row in enumerate(page["rows"]):
            if "title" in row:
                y += TITLE_SPACE if index > 0 else 0
                title = {"kind": "title1", "page": page["id"], "text": row["title"], "w": 240, "maxW": 0, "x": 0, "y": y - TITLE_SPACE}
                notes[row["id"]] = title
            x = 0
            bottom = y
            for board in row["boards"]:
                width, height = sizes[board["name"]]
                if not is_grid(row):
                    x = max(x, starts[id(row)][column(board, row)])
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
