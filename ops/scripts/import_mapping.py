"""Import the source assessment as inert metadata, preserving cells and order."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[2]
source = ROOT / 'docs/references/RBS_Template_Data_Mapping_Final.xlsx'
book = load_workbook(source, data_only=True, read_only=True)
names = ['Deposit Concentration', 'Investment Bond/CP', 'List of Shareholders',
         'RBS Main Monthly', 'Interbank Matrix', 'Past Due Loans',
         'Defaulters Concentration', 'RBS Main Quarterly', 'All Claims',
         'ECAI Ratings', 'Borrowers Concentration', 'Subsidiary Information', 'RBS Summary']
catalog = []
exposures = []
for sheet, name in zip(book.worksheets[1:], names, strict=True):
    rows = list(sheet.values)
    template_id = rows[2][1]
    aggregate = template_id in (1242, 1252, 1270)
    fields = []
    for row_number, cells in enumerate(rows[10:], 11):
        if not isinstance(cells[0], int):
            continue
        ordinal, group, field, meaning, source_text, stats, method, status, note = cells
        record = dict(ordinal=ordinal, group=group, field=field, meaning=meaning,
                      source=source_text, stats=stats, method=method, status=status,
                      note=note, row=row_number, sheet=sheet.title)
        if template_id == 1266 and row_number >= 28:
            exposures.append(record)
        else:
            fields.append(record)
    schedule = rows[3][1]
    import re
    catalog.append(dict(id=template_id, name=name, frequency='Monthly' if schedule.startswith('Monthly') else 'Quarterly',
                        day=int(re.search(r'\d+',schedule)[0]), schedule=schedule,
                        sheet=sheet.title, title=rows[0][0], grain=rows[4][1],
                        kind='COA' if aggregate else 'Detail',
                        files=[rows[0][0]] if aggregate else list(dict.fromkeys(f['group'] for f in fields)), fields=fields))
assert [r['id'] for r in catalog] == [1258,1262,1263,1242,1266,1264,1268,1252,1260,1261,1257,1259,1270]
assert sum(len(r['fields']) for r in catalog) == 641
assert sum(len(r['fields']) for r in catalog if r['kind']=='COA') == 396
assert sum(len(r['files']) for r in catalog)==15 and len(exposures)==25
assert len(catalog[5]['fields'])==30
statuses=Counter(f['status'] for r in catalog for f in r['fields'])
assert statuses == {
    "Have": 69, "Have – needs mapping / calculation": 298,
    "Parameter / derived in procedure": 67, "Partly have": 65,
    "No data – likely nil (confirm)": 26, "Don't have": 116,
}
out=dict(version=sha256(source.read_bytes()).hexdigest(),catalog=catalog,exposures=exposures)
(ROOT/'config/catalog.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding='utf8')
print('Imported 13 templates, 15 layouts, 641 assessed items and 25 exposure types.')

