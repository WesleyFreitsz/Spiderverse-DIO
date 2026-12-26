# /// script
# requires-python = ">=3.12"
# dependencies = ["moderngl==5.12.0", "pillow==12.0.0"]
# ///
"""Imprime capas, páginas e prévias de link com os mesmos shaders do site."""

import json
import re
import struct
from dataclasses import dataclass
from pathlib import Path

import moderngl
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
FONT = ROOT / "src/fonts/londrina-solid-900.woff2"
LAYOUT = json.loads((ROOT / "src/desk/layout.json").read_text(encoding="utf-8"))

type Point = tuple[float, float]
type Color = tuple[int, int, int]

COVER = (560, 840)
PAGE = (900, 1200)
PAGE_BLEED = 0.1
PREVIEW = (1200, 630)

VERTEX = """#version 330
in vec2 corner;
out vec2 page;
void main() {
  page = vec2(corner.x, 1.0 - corner.y);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}"""


@dataclass(frozen=True)
class Frame:
    x: float
    y: float
    width: float
    height: float


@dataclass(frozen=True)
class Issue:
    lines: tuple[str, ...]
    title: str
    person: str
    earth: str
    fill: Color
    side: Color
    paper: Color
    head: tuple[float, float, float]
    tilt: float = 0


ISSUES: dict[str, Issue] = {
    "spider-man-616": Issue(("HOMEM-", "ARANHA"), "Homem-Aranha", "Peter B. Parker", "616", (255, 222, 60), (30, 20, 22), (241, 230, 207), (0.52, 0.255, 1.0)),
    "spider-woman-65": Issue(("GWEN",), "Mulher-Aranha", "Gwen Stacy", "65", (255, 255, 255), (74, 30, 98), (247, 241, 243), (0.47, 0.15, 1.02)),
    "spider-man-1610": Issue(("MILES",), "Homem-Aranha", "Miles Morales", "1610", (246, 240, 226), (15, 12, 22), (221, 211, 194), (0.5, 0.165, 1.08), 5),
    "sp-dr-14512": Issue(("SP//dr",), "SP//dr", "Peni Parker", "14512", (228, 26, 40), (8, 24, 66), (246, 248, 250), (0.5, 0.21, 0.76)),
    "spider-ham-8311": Issue(("PORCO-", "ARANHA"), "Porco-Aranha", "Peter Porker", "8311", (255, 250, 232), (120, 22, 14), (253, 240, 196), (0.5, 0.29, 0.8), -3),
    "spider-man-90214": Issue(("NOIR",), "Homem-Aranha Noir", "Peter Parker", "90214", (240, 238, 230), (10, 10, 10), (223, 221, 215), (0.48, 0.185, 0.98)),
    "spider-man-928": Issue(("2099",), "Homem-Aranha 2099", "Miguel O’Hara", "928", (255, 78, 48), (232, 244, 255), (15, 47, 107), (0.5, 0.17, 1.0)),
}


class Press:
    def __init__(self) -> None:
        self.context = moderngl.create_standalone_context(require=330)
        source = (ROOT / "src/desk/print.ts").read_text(encoding="utf-8")
        shader = re.search(r"printShader = /\* glsl \*/ `(.*?)`;", source, re.S)
        order = re.search(r"printOrder[^=]*= \[(.*?)\]", source, re.S)
        if not shader or not order:
            raise SystemExit("printShader ou printOrder não encontrado em src/desk/print.ts")
        self.shader = shader.group(1)
        self.order = re.findall(r"'(\w+)'", order.group(1))
        self.quad = self.context.buffer(struct.pack("8f", 0, 0, 1, 0, 0, 1, 1, 1))
        self.programs: dict[tuple[str, str], moderngl.Program] = {}

    def program(self, kind: str, part: str) -> moderngl.Program:
        if (kind, part) not in self.programs:
            output = "vec4(plate(page), 1.0)" if part == "plate" else "figure(page)"
            self.programs[kind, part] = self.context.program(
                vertex_shader=VERTEX,
                fragment_shader=f"#version 330\n#define KIND {self.order.index(kind)}\nin vec2 page;\nout vec4 ink;\n{self.shader}\nvoid main() {{ ink = {output}; }}",
            )
        return self.programs[kind, part]

    def run(self, kind: str, part: str, art: Image.Image, frame: Frame, size: tuple[int, int], grain: float) -> Image.Image:
        width, height = size[0] * 2, size[1] * 2
        program = self.program(kind, part)
        texture = self.context.texture(art.size, 4, art.transpose(Image.Transpose.FLIP_TOP_BOTTOM).tobytes())
        texture.repeat_x = texture.repeat_y = False
        texture.use(0)
        uniforms = {
            "art": 0,
            "frame": (frame.x, frame.y, frame.width, frame.height),
            "ratio": width / height,
            "grain": grain,
            "slip": (0.0, 0.0),
            "clock": 3.1,
        }
        for name, value in uniforms.items():
            if name in program:
                program[name] = value
        target = self.context.simple_framebuffer((width, height), 4)
        target.use()
        target.clear(0, 0, 0, 0)
        self.context.vertex_array(program, self.quad, "corner").render(moderngl.TRIANGLE_STRIP)
        image = Image.frombytes("RGBA", (width, height), target.read(components=4, alignment=1))
        target.release()
        texture.release()
        return image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).resize(size, Image.Resampling.LANCZOS)


def centered(center: float, top: float, height: float, aspect: float, ratio: float) -> Frame:
    width = height * aspect / ratio
    return Frame(center - width / 2, top, width, height)


def closeup(panel: list[Point], spot: tuple[float, float, float], aspect: float, ratio: float) -> Frame:
    xs, ys = [x for x, _ in panel], [y for _, y in panel]
    height = spot[2]
    width = height * aspect / ratio
    return Frame((min(xs) + max(xs)) / 2 - spot[0] * width, (min(ys) + max(ys)) / 2 - spot[1] * height, width, height)


def fitted(text: str, width: float) -> ImageFont.FreeTypeFont:
    probe = ImageFont.truetype(FONT, 400)
    left, _, right, _ = probe.getbbox(text)
    return ImageFont.truetype(FONT, int(400 * width / (right - left)))


def lettering(lines: tuple[str, ...], width: float, fill: Color, side: Color, depth: int, stroke: int) -> Image.Image:
    fonts = [fitted(line, width) for line in lines]
    boxes = [font.getbbox(line) for font, line in zip(fonts, lines)]
    margin = depth + stroke * 2
    gap = int(width * 0.035)
    height = sum(box[3] - box[1] for box in boxes) + gap * (len(lines) - 1)
    image = Image.new("RGBA", (int(width) + margin * 2, height + margin * 2))
    pen = ImageDraw.Draw(image)
    for pass_side in (True, False):
        top = margin
        for line, font, box in zip(lines, fonts, boxes):
            at = (margin - box[0], top - box[1])
            if pass_side:
                for step in range(depth, -1, -1):
                    pen.text((at[0] + step, at[1] + step), line, font=font, fill=side, stroke_width=stroke, stroke_fill=side)
            else:
                pen.text(at, line, font=font, fill=fill)
            top += box[3] - box[1] + gap
    return image


def stamp(image: Image.Image, issue: Issue, at: Point, width: int) -> None:
    tag = Image.new("RGBA", (width, int(width * 0.86)), (*issue.paper, 255))
    pen = ImageDraw.Draw(tag)
    ink = (20, 16, 20) if sum(issue.paper) > 380 else (232, 241, 255)
    word = ImageFont.truetype(FONT, int(width * 0.25))
    left, top, right, _ = word.getbbox("TERRA")
    pen.text(((width - right + left) / 2 - left, width * 0.09 - top), "TERRA", font=word, fill=ink)
    number = fitted(issue.earth, width * 0.78 if len(issue.earth) > 3 else width * 0.66)
    left, top, right, bottom = number.getbbox(issue.earth)
    room = width * 0.86 - width * 0.34
    pen.text(((width - right + left) / 2 - left, width * 0.32 + (room - bottom + top) / 2 - top), issue.earth, font=number, fill=ink)
    pen.rectangle((0, 0, tag.width - 1, tag.height - 1), outline=ink, width=max(3, width // 32))
    image.alpha_composite(tag, (int(at[0]), int(at[1])))


def cover(press: Press, hero: str, art: Image.Image) -> Image.Image:
    issue, spot = ISSUES[hero], LAYOUT["heroes"][hero]
    width, height = COVER[0] * 2, COVER[1] * 2
    frame = centered(*issue.head, spot["aspect"], width / height)
    image = press.run(spot["kind"], "plate", art, frame, (width, height), 1.9)
    letters = lettering(issue.lines, width * 0.88, issue.fill, issue.side, depth=26, stroke=9)
    if issue.tilt:
        letters = letters.rotate(issue.tilt, Image.Resampling.BICUBIC, expand=True)
    image.alpha_composite(letters, ((width - letters.width) // 2, int(height * 0.028)))
    image.alpha_composite(press.run(spot["kind"], "figure", art, frame, (width, height), 1.9))
    stamp(image, issue, (width * 0.045, height * 0.862), int(width * 0.18))
    return image.convert("RGB").resize(COVER, Image.Resampling.LANCZOS)


def mask(points: list[Point], size: tuple[int, int], scale: tuple[float, float], drop: float) -> Image.Image:
    sheet = Image.new("L", (size[0] * 2, size[1] * 2))
    ImageDraw.Draw(sheet).polygon([(x * scale[0] * 2, (y * scale[1] + drop) * 2) for x, y in points], fill=255)
    return sheet.resize(size, Image.Resampling.LANCZOS)


def page(press: Press, hero: str, art: Image.Image) -> Image.Image:
    issue, spot = ISSUES[hero], LAYOUT["heroes"][hero]
    kind, aspect, ratio = spot["kind"], spot["aspect"], PAGE[0] / PAGE[1]
    drop = int(PAGE[1] * PAGE_BLEED)
    size = (PAGE[0], PAGE[1] + drop)
    image = Image.new("RGBA", size)
    image.paste((*issue.paper, 255), (0, drop, *size))
    ink = (18, 14, 18, 255) if sum(issue.paper) > 380 else (232, 241, 255, 255)
    main = centered(*spot["page"], aspect, ratio)
    for name, frame in (
        ("main", main),
        ("left", closeup(LAYOUT["panels"]["left"], spot["closeups"][0], aspect, ratio)),
        ("right", closeup(LAYOUT["panels"]["right"], spot["closeups"][1], aspect, ratio)),
    ):
        shape = mask(LAYOUT["panels"][name], size, PAGE, drop)
        image.paste(ink, mask=shape.filter(ImageFilter.MaxFilter(9)))
        print_ = press.run(kind, "plate", art, frame, PAGE, 1)
        if name != "main":
            print_.alpha_composite(press.run(kind, "figure", art, frame, PAGE, 1))
        sheet = Image.new("RGBA", size)
        sheet.paste(print_, (0, drop))
        image.paste(sheet, mask=shape)
    raised = Frame(main.x, (main.y + PAGE_BLEED) / (1 + PAGE_BLEED), main.width, main.height / (1 + PAGE_BLEED))
    figure = press.run(kind, "figure", art, raised, size, 1 / (1 + PAGE_BLEED))
    floor = LAYOUT["panels"]["main"]
    keep = mask([(-1, -1), (2, -1), (2, floor[2][1] - 0.055 * 1.05 / 0.9), (-1, floor[3][1] + 0.055 * 1.05 / 0.9)], size, PAGE, drop)
    image.paste(figure, mask=Image.composite(figure.getchannel("A"), Image.new("L", size), keep))
    return image


def preview(press: Press, hero: str, art: Image.Image) -> Image.Image:
    issue, spot = ISSUES[hero], LAYOUT["heroes"][hero]
    ratio = PREVIEW[0] / PREVIEW[1]
    height = 1.08 if spot["kind"] in ("anime", "chapada") else 1.75
    frame = centered(0.74, 0.03, height, spot["aspect"], ratio)
    image = press.run(spot["kind"], "plate", art, frame, PREVIEW, 1.4)
    image.alpha_composite(press.run(spot["kind"], "figure", art, frame, PREVIEW, 1.4))
    letters = lettering(issue.lines, 480, issue.fill, issue.side, depth=13, stroke=5)
    image.alpha_composite(letters, (48, 52))
    stamp(image, issue, (66, 440), 150)
    return image.convert("RGB")


def table(covers: list[Image.Image]) -> Image.Image:
    image = Image.new("RGBA", PREVIEW, (24, 76, 66, 255))
    pen = ImageDraw.Draw(image)
    for step in range(0, 1200, 30):
        shade = (62, 116, 100, 255) if step % 150 == 0 else (34, 88, 77, 255)
        pen.line((step, 0, step, 630), fill=shade)
        pen.line((0, step, 1200, step), fill=shade)
    for index, sheet in enumerate(covers):
        turn = (6, -4, 3, -7, 5, -3, 7)[index]
        print_ = sheet.resize((250, 375), Image.Resampling.LANCZOS).convert("RGBA").rotate(turn, Image.Resampling.BICUBIC, expand=True)
        shade = Image.new("RGBA", (print_.width + 60, print_.height + 60))
        shade.paste((4, 20, 17, 170), (30, 34), print_.getchannel("A"))
        at = (8 + index * 152, 74 + (index % 2) * 96)
        image.alpha_composite(shade.filter(ImageFilter.GaussianBlur(11)), (max(at[0] - 18, 0), at[1] - 12))
        image.alpha_composite(print_, at)
    return image.convert("RGB")


def main() -> None:
    press = Press()
    covers = []
    for folder in ("capas", "paginas", "previa"):
        (PUBLIC / folder).mkdir(exist_ok=True)
    for hero in ISSUES:
        art = Image.open(PUBLIC / f"arte/{hero}.webp").convert("RGBA")
        covers.append(cover(press, hero, art))
        covers[-1].save(PUBLIC / f"capas/{hero}.webp", quality=74, method=6)
        page(press, hero, art).save(PUBLIC / f"paginas/{hero}.webp", quality=72, method=6)
        preview(press, hero, art).save(PUBLIC / f"previa/{hero}.jpg", quality=80, optimize=True, progressive=True)
    table(covers).save(PUBLIC / "previa/mesa.jpg", quality=82, optimize=True, progressive=True)


if __name__ == "__main__":
    main()
