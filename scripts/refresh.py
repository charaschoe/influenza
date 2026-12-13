"""Rebuild the static six-country extract from a WHO FluNet CSV or a fresh download."""
import csv
import json
import sys
from collections import defaultdict
from datetime import date
from io import TextIOWrapper
from pathlib import Path
from urllib.request import urlopen

SOURCE = 'https://xmart-api-public.who.int/FLUMART/VIW_FNT?$format=csv'
COUNTRIES = ('JPN', 'PRK', 'DEU', 'ISL', 'ARE', 'IRN')
OUTPUT = Path(__file__).resolve().parents[1] / 'data' / 'monthly.json'


def sources(rows, flag):
    marked = [row for row in rows if row[flag] == '1']
    # Older records may predate the preferred-source flags.
    return marked or [row for row in rows if row['ORIGIN_SOURCE'] == 'NOTDEFINED']


def aggregate(records):
    weeks = defaultdict(list)
    for row in records:
        code = row['COUNTRY_CODE']
        if code not in COUNTRIES:
            continue
        week = date.fromisoformat(row['ISO_WEEKSTARTDATE'])
        if week.year < 2009:
            continue
        group = weeks[code, week]
        if any(r['ORIGIN_SOURCE'] == row['ORIGIN_SOURCE'] for r in group):
            raise ValueError(f'Duplicate source for {code} {week}')
        group.append(row)

    months = defaultdict(dict)
    for (code, week), rows in sorted(weeks.items()):
        key = week.isoformat()[:7]
        item = months[code].setdefault(key, {})
        for flag, numerator, denominator in [
            ('PSOURCE_SUBTYPE_INF', 'detections', None),
            ('PSOURCE_PPOS_INF', 'positive', 'tested'),
        ]:
            used = False
            for row in sources(rows, flag):
                if not row['INF_ALL']:
                    continue
                count = int(row['INF_ALL'])
                if count < 0:
                    raise ValueError(f'Negative detections for {code} {week}')
                if denominator:
                    processed = int(row['SPEC_PROCESSED_NB'] or 0)
                    if not processed or count > processed:
                        continue
                    item[denominator] = item.get(denominator, 0) + processed
                item[numerator] = item.get(numerator, 0) + count
                used = True
            if used:
                field = 'testWeeks' if denominator else 'weeks'
                item[field] = item.get(field, 0) + 1

    return {code: {k: v for k, v in rows.items() if v}
            for code, rows in months.items()}


def main():
    stream = open(sys.argv[1], 'rb') if len(sys.argv) > 1 else urlopen(SOURCE, timeout=120)
    with TextIOWrapper(stream, encoding='utf-8-sig', newline='') as file:
        data = aggregate(csv.DictReader(file))
    for code in COUNTRIES:
        records = data[code]
        if not any('detections' in r for r in records.values()):
            raise ValueError(f'No detection data for {code}')
        print(code, max(records), 'months with detections / positivity:',
              sum('detections' in r for r in records.values()),
              sum('tested' in r for r in records.values()))
    retrieved = date.fromtimestamp(Path(sys.argv[1]).stat().st_mtime) if len(sys.argv) > 1 else date.today()
    result = {'source': SOURCE, 'retrieved': retrieved.isoformat(), 'countries': data}
    OUTPUT.write_text(json.dumps(result, indent=2) + '\n')


if __name__ == '__main__':
    main()
