"""Check the written mocks for answer-key and option-length regressions."""
import json
import unittest
import unicodedata
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def score_by_length(question, pick_extreme):
    lengths = [len(''.join(option.split())) for option in question['choices']]
    target = pick_extreme(lengths)
    if lengths[question['answer']] != target:
        return 0.0
    return 1 / lengths.count(target)


class WrittenChoicesTest(unittest.TestCase):
    def test_mock_questions_are_distinct_from_chapter_practice(self):
        def identity(question):
            def normalize(text):
                return ''.join(unicodedata.normalize('NFKC', text).split())
            return normalize(question['stem']), tuple(sorted(map(normalize, question['choices'])))

        practice_identities = set()
        for path in (ROOT / 'content/practice').glob('ch*.json'):
            for chapter_section in json.loads(path.read_bytes())['sections']:
                for question in chapter_section['questions']:
                    if not question.get('practical'):
                        practice_identities.add(identity(question))

        for path in (ROOT / 'content/questions').glob('mock*.json'):
            for question in json.loads(path.read_bytes()):
                if not question.get('practical'):
                    self.assertNotIn(identity(question), practice_identities, question['id'])

    def test_answer_keys_and_length_shortcuts(self):
        index = json.loads((ROOT / 'content/quizzes.json').read_text(encoding='utf-8'))
        all_questions = []
        for entry in index['sets']:
            data = json.loads((ROOT / entry['file']).read_text(encoding='utf-8'))
            questions = [q for q in data if not q.get('practical')]
            self.assertEqual(len(questions), 30, entry['id'])
            for q in questions:
                with self.subTest(question=q['id']):
                    self.assertEqual(len(q['choices']), 4)
                    self.assertEqual(len({c.strip() for c in q['choices'] if c.strip()}), 4)
                    self.assertIn(q['answer'], range(4))
                    self.assertTrue(q['explain'].strip())
                    self.assertEqual(len(q['whyWrong']), 4)
                    for i, reason in enumerate(q['whyWrong']):
                        self.assertEqual(bool(reason.strip()), i != q['answer'])

            for extreme in (min, max):
                with self.subTest(mock=entry['id'], heuristic=extreme.__name__):
                    rate = sum(score_by_length(q, extreme) for q in questions) / len(questions)
                    self.assertLessEqual(rate, 0.42)
            all_questions.extend(questions)

        # A four-choice guess scores 25%. Allow normal variation, including
        # genuinely longer technical terms, while detecting a systematic cue.
        for extreme in (min, max):
            rate = sum(score_by_length(q, extreme) for q in all_questions) / len(all_questions)
            self.assertLessEqual(rate, 0.32, f'{extreme.__name__} option scores {rate:.1%}')


if __name__ == '__main__':
    unittest.main()
