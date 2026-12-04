"""Перетворює лінії «____» у docx-шаблоні на поля для заповнення (plain-text content controls).

Клік по полю виділяє лінію цілком, введений текст її замінює і лишається підкресленим,
тож решта рядка не розʼїжджається. Запускати на вихідному файлі з лініями (не на вже обробленому):
    python scripts/contract/make_docx_fields.py in.docx private/docs/dogovir-najmu-zhytla-shablon.docx
"""
import re
import sys
import zipfile

SRC, DST = sys.argv[1], sys.argv[2]

RUN = re.compile(
    r'<w:r>(<w:rPr>(?:(?!</w:rPr>).)*</w:rPr>)?<w:t(?: xml:space="preserve")?>([^<]*_{3,}[^<]*)</w:t></w:r>',
    re.S,
)
BLANK = re.compile(r'_{3,}')
next_id = [700000]


def text_run(rpr: str, text: str) -> str:
    return f'<w:r>{rpr}<w:t xml:space="preserve">{text}</w:t></w:r>' if text else ""


def field(rpr: str, blank: str) -> str:
    next_id[0] += 1
    # формат введеного тексту: як у рядку, але з підкресленням
    inner = rpr[len("<w:rPr>"):-len("</w:rPr>")] if rpr else ""
    inner = re.sub(r'<w:u [^>]*/>', "", inner)
    typed_rpr = f'<w:rPr>{inner}<w:u w:val="single"/></w:rPr>'
    return (
        "<w:sdt><w:sdtPr>"
        f"{typed_rpr}"
        f'<w:id w:val="{next_id[0]}"/>'
        "<w:showingPlcHdr/><w:text/>"
        "</w:sdtPr><w:sdtContent>"
        f'<w:r>{rpr}<w:t>{blank}</w:t></w:r>'
        "</w:sdtContent></w:sdt>"
    )


def convert(m: re.Match) -> str:
    rpr, text = m.group(1) or "", m.group(2)
    out, pos = [], 0
    for b in BLANK.finditer(text):
        out.append(text_run(rpr, text[pos:b.start()]))
        out.append(field(rpr, b.group()))
        pos = b.end()
    out.append(text_run(rpr, text[pos:]))
    return "".join(out)


# перевіряємо до запису: повторна обробка вклала б поля в поля
with zipfile.ZipFile(SRC) as zin:
    if b"<w:sdt>" in zin.read("word/document.xml"):
        sys.exit("Файл уже має поля (w:sdt) — запускайте на вихідному шаблоні з лініями.")

with zipfile.ZipFile(SRC) as zin, zipfile.ZipFile(DST, "w", zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        if item.filename == "word/document.xml":
            xml = data.decode("utf-8")
            xml, n_runs = RUN.subn(convert, xml)
            print(f"runs: {n_runs}, fields: {next_id[0] - 700000}")
            data = xml.encode("utf-8")
        zout.writestr(item, data)
