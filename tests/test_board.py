"""Tests use disposable data, never the user's task directory."""
import tempfile
import unittest
import zipfile
import board
from tools.build_demo import build


class MarkdownTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.addCleanup(board.set_data, board.DATA)
        board.set_data(temp.name)
        board.setup()
        self.row = dict(id='example-001', lane=1, title='为照片选画框', notes='核对尺寸\n留白 2 cm',
                        created='2025-05-01', changed='2025-05-02', priority=1,
                        due='2025-05-03', time='15:30', subs=[{'name':'打印小样','done':False}])

    def test_round_trip_and_trash(self):
        empty, initial = board.read_all()
        self.assertEqual(empty['tasks'], [])
        board.save(dict(tasks=[self.row], archive=[], removed=[]), initial)
        current, records = board.read_all()
        self.assertNotEqual(current['rev'], empty['rev'])
        self.assertEqual(current['tasks'], [self.row])
        board.save(dict(tasks=[], archive=[], removed=[self.row['id']]), records)
        self.assertEqual(board.read_all()[0]['tasks'], [])
        self.assertEqual(len(list(board.BIN.glob('*.md'))), 1)
        with zipfile.ZipFile(next(board.COPIES.glob('*.zip'))) as snapshot:
            self.assertEqual(board.decode(snapshot.read(snapshot.namelist()[0]))['title'], self.row['title'])

    def test_archive_and_validation(self):
        record = dict(self.row, finished='2025-05-02T09:10', prev=[False], oldIndex=0)
        with self.assertRaises(ValueError):
            board.save(dict(tasks=[], archive=[record], removed=[]), {})
        record['subs'] = [dict(name='打印小样', done=True)]
        board.save(dict(tasks=[], archive=[record], removed=[]), {})
        self.assertEqual(board.read_all()[0]['archive'], [record])

    def test_data_separation(self):
        with self.assertRaises(ValueError):
            board.set_data(board.ROOT / 'data')

    def test_rejects_unlisted_removal(self):
        board.save(dict(tasks=[self.row], archive=[], removed=[]), {})
        current, entries = board.read_all()
        with self.assertRaises(ValueError):
            board.save(dict(tasks=[], archive=[], removed=[]), entries)
        self.assertEqual(board.read_all()[0], current)


class DemoTests(unittest.TestCase):
    def test_standalone(self):
        source = build()
        self.assertEqual(source, (board.ROOT/'demo.html').read_text(encoding='utf-8'))
        self.assertNotIn('fetch(', source)
        self.assertNotIn('/api/', source)
        self.assertNotIn('<script src=', source)
        self.assertNotIn('type="file"', source)
        self.assertIn("connect-src 'none'", source)
        self.assertIn('const demoMode=true', source)

    def test_asset_list(self):
        for name, _ in board.PAGES.values():
            self.assertTrue((board.WEB / name).is_file(), name)
        self.assertNotIn('/demo.js', board.PAGES)


if __name__ == '__main__':
    unittest.main()
