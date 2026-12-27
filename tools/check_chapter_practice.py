"""Validate the OTA chapter bank and announcements before they reach learners."""
from collections import Counter
import json
from practical_visual_check import check_visuals
import re
from pathlib import Path
from datetime import date
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]


def read(key):
    return json.loads((ROOT / key).read_bytes())


def decision_patterns(q):
    # One case may ask the same decision twice. Count it once in that case,
    # and count shared decisions even when the title or main topic differs.
    decisions = q.get('decisions', {})
    if practical := q.get('practical'):
        assert set(decisions) == {part['id'] for part in practical['parts']}, q['id']
    patterns = {q['pattern'], *decisions.values()}
    assert all(re.fullmatch(r'[a-z][a-z0-9-]+', key) for key in patterns), q['id']
    return patterns


def check():
    index = read('content/practice/index.json')
    assert index['schema'] == 1 and index['chapters']
    seen, stems, section_ids, chapter_ids = set(), set(), set(), set()
    section_chapter = {}
    visual_groups = []
    former_ids = set()
    counts, practical_count = [], 0
    # Reuse a pattern when only the numbers, the pictured unit or the wording change.
    # Count each decision across all six chapters and across all eight mocks.
    practice_patterns, mock_patterns = Counter(), Counter()
    archived_ids = set()
    active_written = set()
    for entry in index['chapters']:
        assert entry['id'] not in chapter_ids and entry['title'].strip()
        chapter_ids.add(entry['id'])
        path = entry['file']
        assert path.startswith('content/practice/') and '..' not in path
        chapter = read(path)
        assert chapter['schema'] == 1 and chapter['sections']
        count = 0
        for section in chapter['sections']:
            assert section['id'] not in section_ids and section['title'].strip() and section['questions']
            section_ids.add(section['id'])
            section_chapter[section['id']] = len(counts)
            for old in section.get('retiredQuestions', []):
                assert old['id'] not in archived_ids and old['formerNumber'] >= 1, old['id']
                archived_ids.add(old['id'])
                for old_id in old.get('formerMockIds', []):
                    assert old_id not in former_ids, old_id
                    former_ids.add(old_id)
            for q in section['questions']:
                normalized = ' '.join(q['stem'].split())
                assert q['id'] and q['id'] not in seen and normalized, q['id']
                seen.add(q['id'])
                assert re.fullmatch(r'[a-z][a-z0-9-]+', q.get('pattern', '')), q['id']
                practice_patterns.update(decision_patterns(q))
                if not q.get('practical'):
                    active_written.add((normalized, tuple(sorted(q['choices']))))
                for old_id in q.get('formerMockIds', []):
                    assert old_id and old_id not in former_ids, old_id
                    former_ids.add(old_id)
                practical = q.get('practical')
                # The same prompt can ask about different choices, figures or subquestions.
                identity = (normalized,
                            (practical['image'], practical.get('imageAsset'), json.dumps(practical['parts'], sort_keys=True))
                            if practical else tuple(sorted(q['choices'])))
                assert identity not in stems, q['id']
                stems.add(identity)
                if practical:
                    practical_count += 1
                    assert ElementTree.fromstring(practical['image']).tag.endswith('svg')
                    assert len(practical['parts']) >= 2
                    visual_groups.append((q['id'], practical))
                    part_ids = set()
                    for part in practical['parts']:
                        assert part['id'] not in part_ids and part['prompt'] and part['explain']
                        part_ids.add(part['id'])
                        assert part['answers'] and all(a.strip() for a in part['answers'])
                        if part['kind'] == 'symbol':
                            options = part['options']
                            assert len({o['text'] for o in options}) == len({o['symbol'] for o in options}) == len(options)
                            assert set(part['answers']) <= {o['symbol'] for o in options}
                        else:
                            assert part['kind'] == 'text'
                else:
                    assert len(q['choices']) == len(set(q['choices'])) == 4
                    assert q['answer'] in range(4) and q['explain'].strip(), q['id']
                if figure := q.get('figure'):
                    assert figure['caption'].strip() and re.fullmatch(r'ch[1-6]_f\d+', figure['asset']), q['id']
                    assert (ROOT / 'assets/figures' / f"{figure['asset']}.jpg").is_file(), q['id']
                    if str(entry['number']) == '6':
                        visual_groups.append((q['id'], {'image': f'<svg xmlns="http://www.w3.org/2000/svg"><image href="{figure["asset"]}.jpg"/></svg>'}))

                count += 1
        counts.append(count)
    for exam in range(9, 13):
        for number in range(1, 36):
            suffix = '-practical-v3' if number > 30 else ''
            assert f'm{exam}-{number}{suffix}' in former_ids, (exam, number)
    active = read('content/quizzes.json')['sets']
    assert [s['id'] for s in active] == [f'mock{i}' for i in range(1, 9)]
    # The four additional files stay OTA-only. Every question has one destination.
    distribution = read('content/practice/mock-sections.json')
    assert set(distribution) <= section_ids, set(distribution) - section_ids
    moved = {q['id']: q for s in active[4:] for q in read(s['file'])}
    destinations = [qid for ids in distribution.values() for qid in ids]
    assert len(destinations) == len(set(destinations)) == len(moved) == 140
    assert set(destinations) == set(moved), set(destinations) ^ set(moved)
    for section_id, ids in distribution.items():
        chapter_index = section_chapter[section_id]
        for qid in ids:
            q = moved[qid]
            assert q['chapter'] == str(index['chapters'][chapter_index]['number']), (qid, section_id)
            assert not q.get('figure'), (qid, 'inline SVG needs a chapter figure asset')
            if q.get('practical'):
                assert q['practical']['stem'].strip(), qid
                practical_count += 1
        counts[chapter_index] += len(ids)
    active_ids = {q['id'] for s in active for q in read(s['file'])}
    assert not (active_ids & (seen | former_ids))
    assert not archived_ids & (seen | active_ids)
    for entry in active:
        for q in read(entry['file']):
            assert re.fullmatch(r'[a-z][a-z0-9-]+', q.get('pattern', '')), q['id']
            mock_patterns.update(decision_patterns(q))
            if not q.get('practical'):
                assert (' '.join(q['stem'].split()), tuple(sorted(q['choices']))) not in active_written, q['id']
        visual_groups.extend((q['id'], q['practical']) for q in read(entry['file']) if q.get('practical'))
    for patterns, limit in [(practice_patterns, 2), (mock_patterns, 1)]:
        over = {k: n for k, n in patterns.items() if n > limit}
        assert not over, over
    check_visuals(ROOT, visual_groups)
    print(f'{len(visual_groups)} 鑑別大問: 図版の重複なし')
    news = read('content/announcements.json')
    assert news['schema'] == 1
    ids = set()
    for item in news['items']:
        assert item['id'] and item['id'] not in ids and item['title'].strip() and item['body'].strip()
        ids.add(item['id'])
        date.fromisoformat(item['date'])
        assert item.get('destination') in (None, 'practice')
        assert isinstance(item.get('minQuestions', 0), int) and item.get('minQuestions', 0) >= 0
    print(f'{sum(counts)} questions ({len(seen)} base, {len(moved)} OTA), {len(section_ids)} sections, {practical_count} visual groups; per chapter {counts}')


if __name__ == '__main__':
    check()
