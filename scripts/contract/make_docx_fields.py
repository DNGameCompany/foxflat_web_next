"""Готує Word-версію шаблону договору з вихідного docx (сконвертованого з PDF).

1. Розмітка: прибирає імітацію колонтитулів звичайним текстом («Сторінка N з 9 | FoxFlat.com.ua»,
   напис «FoxFlat.com.ua», що злипався із заголовком і першими пунктами сторінок), вирівнює заголовок
   по центру, додає справжні колонтитули з автонумерацією сторінок, виправляє назви шрифтів
   («Times New Roman,Bold» → «Times New Roman»).
2. Поля: лінії «____» стають полями для заповнення (plain-text content controls). Клік по полю
   виділяє лінію цілком, введений текст її замінює і лишається підкресленим, тож решта рядка
   не розʼїжджається.

Запускати на вихідному файлі з лініями (не на вже обробленому). Поточний вихідний файл — у git до обробки:
    git show b747c51^:private/docs/dogovir-najmu-zhytla-shablon.docx > source.docx
    python scripts/contract/make_docx_fields.py source.docx private/docs/dogovir-najmu-zhytla-shablon.docx
"""
import re
import sys
import zipfile

SRC, DST = sys.argv[1], sys.argv[2]

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
REL_BASE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
CT_BASE = "application/vnd.openxmlformats-officedocument.wordprocessingml"

# ───────────────────────────── 1. Розмітка ─────────────────────────────

PARA = re.compile(r"<w:p>.*?</w:p>|<w:p .*?</w:p>", re.S)
MARK_RUN = re.compile(r"<w:r>(?:(?!</w:r>).)*?<w:t[^>]*>FoxFlat\.com\.ua ?</w:t></w:r>", re.S)
PAGE_NO = re.compile(r"^Сторінка \d+ з \d+\s+\|\s+FoxFlat\.com\.ua$")
SPACER = '<w:spacing w:line="220" w:lineRule="exact" w:before="0" w:after="134"/>'

MARK_RPR = ('<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/>'
            '<w:i/><w:color w:val="666666"/><w:sz w:val="16"/></w:rPr>')


def para_text(p: str) -> str:
    return "".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", p))


def fix_para(p: str) -> str:
    # секційні абзаци не чіпаємо: вони тримають розриви сторінок і колонки підписів
    if "<w:sectPr" in p:
        return p
    text = para_text(p).strip()
    if PAGE_NO.match(text) or text == "FoxFlat.com.ua":
        return ""
    if SPACER in p and not text:
        return ""
    if MARK_RUN.search(p):
        p = MARK_RUN.sub("", p)
        p = re.sub(r"<w:tabs>.*?</w:tabs>", "", p, flags=re.S)
        p = p.replace('w:firstLine="8820"', 'w:firstLine="0"')
        if "ДОГОВІР НАЙМУ (ОРЕНДИ)" in p:
            p = re.sub(r'<w:ind [^>]*/>', '<w:ind w:left="0" w:right="0" w:firstLine="0"/>', p)
            p = p.replace('<w:jc w:val="left"/>', '<w:jc w:val="center"/>')
    if para_text(p).strip() == "ЖИТЛОВОГО ПРИМІЩЕННЯ":
        p = re.sub(r'<w:ind [^>]*/>', '<w:ind w:left="0" w:right="0" w:firstLine="0"/>', p)
        p = p.replace('<w:jc w:val="right"/>', '<w:jc w:val="center"/>')
    return p


def fix_sect(s: str) -> str:
    s = re.sub(r"<w:(?:header|footer)Reference [^>]*/>", "", s)
    refs = '<w:headerReference w:type="default" r:id="rIdFfHdr"/><w:footerReference w:type="default" r:id="rIdFfFtr"/>'
    s = re.sub(r"(<w:sectPr[^>]*>)", r"\1" + refs, s, count=1)
    # поля сторінки під колонтитули (у конвертованому файлі були 0,6 см)
    return re.sub(r'w:top="\d+"', 'w:top="1000"', re.sub(r'w:bottom="\d+"', 'w:bottom="900"',
                  re.sub(r'w:header="\d+"', 'w:header="450"', re.sub(r'w:footer="\d+"', 'w:footer="400"', s))))


SECT = re.compile(r"<w:sectPr[^>]*>.*?</w:sectPr>", re.S)
NEW_PAGE_STARTS = ("ДОДАТОК", "ПРАВОВА ДОВІДКА")


def flow_sections(xml: str) -> str:
    """Конвертер ставив розрив сторінки після кожної сторінки PDF: у Word текст займає трохи
    інше місце, і виходили напівпорожні сторінки. Лишаємо нову сторінку лише для додатків і довідки."""
    out, prev = [], 0
    for i, m in enumerate(SECT.finditer(xml)):
        s = m.group()
        first = para_text(xml[prev:m.start()]).strip()
        if i > 0 and "<w:type " not in s and not first.startswith(NEW_PAGE_STARTS):
            s = s.replace("<w:pgSz", '<w:type w:val="continuous"/><w:pgSz', 1)
        out.append(xml[prev:m.start()] + s)
        prev = m.end()
    return "".join(out) + xml[prev:]


BLOCK = re.compile(r"<w:tbl>.*?</w:tbl>|<w:p>.*?</w:p>|<w:p .*?</w:p>|<w:sectPr.*?</w:sectPr>", re.S)
NO_BORDERS = "".join(f'<w:{s} w:val="nil"/>' for s in ("top", "left", "bottom", "right", "insideH", "insideV"))


def is_two_col_break(b: str) -> bool:
    return b.startswith("<w:p") and "<w:sectPr" in b and 'w:num="2"' in b and not para_text(b).strip()


def is_spacer(b: str) -> bool:
    return b.startswith("<w:p") and "<w:sectPr" not in b and not para_text(b).strip()


def fit_grid(tbl: str) -> str:
    """Сітка таблиці підписів була на всю сторінку, а клітинки — на пів: заголовок центрувався
    за сіткою й обрізався. Зводимо сітку до ширини клітинок."""
    cols = re.findall(r"<w:gridCol [^>]*/>", tbl)
    widths = [int(float(w)) for w in re.findall(r'<w:tcW w:type="dxa" w:w="([\d.]+)"', tbl)]
    if len(cols) != 1 or not widths:
        return tbl
    return re.sub(r"<w:tblGrid>.*?</w:tblGrid>", f'<w:tblGrid><w:gridCol w:w="{max(widths)}"/></w:tblGrid>', tbl, count=1, flags=re.S)


def sig_table(left: list, right: list, widths: list) -> str:
    left, right = [fit_grid(t) for t in left], [fit_grid(t) for t in right]

    def cell(tables, w):
        return f'<w:tc><w:tcPr><w:tcW w:w="{w}" w:type="dxa"/></w:tcPr>{"".join(tables)}<w:p/></w:tc>'
    return ('<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/>'
            f'<w:tblBorders>{NO_BORDERS}</w:tblBorders><w:tblLayout w:type="fixed"/>'
            '<w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr>'
            f'<w:tblGrid><w:gridCol w:w="{widths[0]}"/><w:gridCol w:w="{widths[1]}"/></w:tblGrid>'
            f'<w:tr>{cell(left, widths[0])}{cell(right, widths[1])}</w:tr></w:tbl>')


def merge_signatures(xml: str) -> str:
    """Підписи сторін конвертер розклав на два розділи по дві колонки («ОРЕНДОДАВЕЦЬ», потім перехід
    у другу колонку — «ОРЕНДАР»). LibreOffice і Google Docs переносять другу колонку на нову сторінку,
    тож кладемо обидві таблиці поруч у таблицю з двох клітинок без рамок."""
    start, end = xml.index("<w:body>") + len("<w:body>"), xml.rindex("<w:sectPr")
    blocks = BLOCK.findall(xml[start:end])
    assert "".join(blocks) == xml[start:end], "несподівана структура документа"
    out, i, sig_at = [], 0, None  # sig_at — індекс останньої таблиці підписів у out
    while i < len(blocks):
        # [таблиця, розпірки…, розрив 2 кол.] ×2 — ліва й права колонки
        j, parts = i, []
        for _ in range(2):
            if j < len(blocks) and blocks[j].startswith("<w:tbl>"):
                k = j + 1
                while k < len(blocks) and is_spacer(blocks[k]):
                    k += 1
                if k < len(blocks) and is_two_col_break(blocks[k]):
                    parts.append((blocks[j], blocks[k]))
                    j = k + 1
                    continue
            break
        if len(parts) != 2:
            out.append(blocks[i])
            i += 1
            continue
        widths = [int(w) for w in re.findall(r'<w:col w:w="(\d+)"', parts[0][1])[:2]]
        between = out[sig_at + 1:] if sig_at is not None else None
        if between is not None and all(not para_text(x).strip() and 'w:num="2"' not in x for x in between):
            # продовження тих самих підписів (таблицю розірвала сторінка PDF) — у ті самі клітинки;
            # порожні абзаци й розриви між ними прибираємо
            left, right, w = out[sig_at]
            out[sig_at:] = [(left + [parts[0][0]], right + [parts[1][0]], w)]
        else:
            out.append(([parts[0][0]], [parts[1][0]], widths))
            sig_at = len(out) - 1
        i = j
    body = "".join(sig_table(*b) if isinstance(b, tuple) else b for b in out)
    return xml[:start] + body + xml[end:]


def clean_layout(xml: str) -> str:
    xml = re.sub(r'(w:(?:ascii|hAnsi|eastAsia|cs)="[^",]+),[^"]*"', r'\1"', xml)
    xml = PARA.sub(lambda m: fix_para(m.group()), xml)
    xml = merge_signatures(xml)
    xml = flow_sections(xml)
    return SECT.sub(lambda m: fix_sect(m.group()), xml)


def hf_part(tag: str, body: str) -> bytes:
    return (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            f'<w:{tag} xmlns:w="{W_NS}" xmlns:r="{R_NS}">{body}</w:{tag}>').encode("utf-8")


def run(text: str) -> str:
    return f'<w:r>{MARK_RPR}<w:t xml:space="preserve">{text}</w:t></w:r>'


def field_run(instr: str) -> str:
    return (f'<w:r>{MARK_RPR}<w:fldChar w:fldCharType="begin"/></w:r>'
            f'<w:r>{MARK_RPR}<w:instrText xml:space="preserve"> {instr} </w:instrText></w:r>'
            f'<w:r>{MARK_RPR}<w:fldChar w:fldCharType="separate"/></w:r>'
            f'{run("1")}<w:r>{MARK_RPR}<w:fldChar w:fldCharType="end"/></w:r>')


HEADER = hf_part("hdr", f'<w:p><w:pPr><w:jc w:val="right"/></w:pPr>{run("FoxFlat.com.ua")}</w:p>')
FOOTER = hf_part("ftr", '<w:p><w:pPr><w:jc w:val="center"/></w:pPr>'
                 f'{run("Сторінка ")}{field_run("PAGE")}{run(" з ")}{field_run("NUMPAGES")}'
                 f'{run("  |  FoxFlat.com.ua")}</w:p>')

# ───────────────────────────── 2. Поля ─────────────────────────────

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


# ───────────────────────────── Збірка ─────────────────────────────

# перевіряємо до запису: повторна обробка вклала б поля в поля
with zipfile.ZipFile(SRC) as zin:
    if b"<w:sdt>" in zin.read("word/document.xml"):
        sys.exit("Файл уже має поля (w:sdt) — запускайте на вихідному шаблоні з лініями.")

with zipfile.ZipFile(SRC) as zin, zipfile.ZipFile(DST, "w", zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        if item.filename == "word/document.xml":
            xml = clean_layout(data.decode("utf-8"))
            xml, n_runs = RUN.subn(convert, xml)
            print(f"runs: {n_runs}, fields: {next_id[0] - 700000}")
            data = xml.encode("utf-8")
        elif item.filename == "word/_rels/document.xml.rels":
            rels = data.decode("utf-8").replace("</Relationships>",
                f'<Relationship Id="rIdFfHdr" Type="{REL_BASE}/header" Target="header1.xml"/>'
                f'<Relationship Id="rIdFfFtr" Type="{REL_BASE}/footer" Target="footer1.xml"/></Relationships>')
            data = rels.encode("utf-8")
        elif item.filename == "[Content_Types].xml":
            ct = data.decode("utf-8").replace("</Types>",
                f'<Override PartName="/word/header1.xml" ContentType="{CT_BASE}.header+xml"/>'
                f'<Override PartName="/word/footer1.xml" ContentType="{CT_BASE}.footer+xml"/></Types>')
            data = ct.encode("utf-8")
        zout.writestr(item, data)
    zout.writestr("word/header1.xml", HEADER)
    zout.writestr("word/footer1.xml", FOOTER)
