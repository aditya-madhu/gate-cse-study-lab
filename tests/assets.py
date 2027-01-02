"""Check the static entry point, local asset references and parseable metadata."""
import json
import xml.etree.ElementTree as tree
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse


class Page(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for prop, value in attrs:
            if prop in ('src', 'href') and value:
                url = urlparse(value)
                if not url.scheme and url.path and not Path(url.path).is_file():
                    raise FileNotFoundError(value)


def check():
    Page().feed(Path('index.html').read_text())
    docs = list(Path('data').glob('*.json')) + list(Path('question-bank').rglob('*.json'))
    docs.extend([Path('manifest.webmanifest'), Path('android-companion/app/src/main/assets/questions.json')])
    for doc in docs:
        json.loads(doc.read_text(encoding='utf-8'))
    index = json.loads(Path('data/index.json').read_text(encoding='utf-8'))
    images = [url for q in index['questions'] for url in q['images']]
    for image in images:
        if not Path(image).is_file():
            raise FileNotFoundError(image)
    diagrams = list(Path('question-bank').rglob('*.svg'))
    resources = list(Path('android-companion/app/src/main').rglob('*.xml'))
    for path in diagrams + resources:
        tree.parse(path)
    print(f'Static site passed. {len(images)} image references, {len(docs)} data files, '
          f'{len(diagrams)} diagrams and {len(resources)} Android XML files.')


if __name__ == '__main__':
    check()
