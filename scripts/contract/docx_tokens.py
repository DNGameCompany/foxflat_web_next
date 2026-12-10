"""Еталон для перевірки конструктора: послідовність слів шаблону договору з docx.

Кожне поле для заповнення (w:sdt) стає токеном ⟦F⟧, перенос рядка всередині абзацу — пробілом.
Порядок абзаців і таблиць зберігається, структура (таблиці, колонки) — ні: порівнюємо лише текст.
    python scripts/contract/docx_tokens.py private/docs/dogovir-najmu-zhytla-shablon.docx > tokens.json
"""
import json
import re
import sys
import zipfile

xml = zipfile.ZipFile(sys.argv[1]).read("word/document.xml").decode("utf8")
body = xml[xml.index("<w:body>"):xml.index("</w:body>")]
body = re.sub(r"<w:sdt>.*?</w:sdt>", "<w:t> \u27e6F\u27e7 </w:t>", body, flags=re.S)
body = re.sub(r"<w:br[^>]*/>|<w:tab/>|</w:p>|</w:tc>", "<w:t> </w:t>", body)
text = "".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", body))
print(json.dumps(text.split(), ensure_ascii=False))
