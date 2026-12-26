"""Index supplied review references locally with precise source locators."""
from pathlib import Path
from hashlib import sha256
import json
from docx import Document
from pypdf import PdfReader

root=Path(__file__).resolve().parents[2]
source=root/'docs/references'
chunks=[]
pdf=source/'RBS_Implementation_Plan.pdf'
doc=source/'RBS_Developer_System_Blueprint.docx'
def add(file,version,locator,text):
    if text.strip():
        chunks.append(dict(document=file.name,version=version,locator=locator,text=text.strip(),approval='Review reference'))
for file in [pdf,doc]:
    version=sha256(file.read_bytes()).hexdigest()
    if file==pdf:
        for n,page in enumerate(PdfReader(file).pages,1):
            add(file,version,f'Page {n}',page.extract_text())
    else:
        document=Document(file)
        for n,p in enumerate(document.paragraphs,1):
            add(file,version,f'Paragraph {n}',p.text)
        for t,table in enumerate(document.tables,1):
            for i,row in enumerate(table.rows,1):
                add(file,version,f'Table {t} · row {i}',' | '.join(c.text for c in row.cells))
catalog=json.loads((root/'config/catalog.json').read_text(encoding='utf8'))
for t in catalog['catalog']:
    for f in t['fields']:
        add(source/'RBS_Template_Data_Mapping_Final.xlsx',catalog['version'],f"{t['sheet']} · row {f['row']}",
            ' · '.join(str(v) for v in [t['name'],f['group'],f['field'],f['meaning'],f['source'],f['method'],f['status'],f['note']] if v))
(root/'config/knowledge.json').write_text(json.dumps(chunks,ensure_ascii=False),encoding='utf8')
print(f'Indexed {len(chunks)} review-reference passages.')

