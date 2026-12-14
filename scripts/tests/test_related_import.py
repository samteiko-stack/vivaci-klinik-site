"""Run with python3 scripts/tests/test_related_import.py."""
import ast
import re
import unittest
from pathlib import Path
from bs4 import BeautifulSoup

root = Path(__file__).resolve().parents[2]
tree = ast.parse((root / 'scripts/pull-production-content.py').read_text())
functions = [node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name in {'card_link_title', 'parse_related'}]
scope = {'re': re, 'BeautifulSoup': BeautifulSoup}
exec(compile(ast.Module(body=functions, type_ignores=[]), '<import helpers>', 'exec'), scope)

class RelatedImportTests(unittest.TestCase):
    def test_card_heading_and_accessible_name_never_include_body_copy(self):
        main = BeautifulSoup('''<main>
          <a href="/problem/wrinkles"><h3>Rynkor</h3><p>Här förklarar vi vad rynkor är.</p><span>Läs mer</span></a>
          <a href="/problem/double-chin" aria-label="Dubbelhaka"><p>Här förklarar vi vad dubbelhaka är.</p></a>
          <a href="/problem/acne">Läs mer</a>
        </main>''', 'html.parser')
        self.assertEqual(scope['parse_related'](main, '/behandlingar/dermal-fillers'), [
            {'title': 'Rynkor', 'href': '/problem/wrinkles'},
            {'title': 'Dubbelhaka', 'href': '/problem/double-chin'},
        ])

if __name__ == '__main__':
    unittest.main()
