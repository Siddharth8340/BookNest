"""Keep book covers on original editions when possible and generate a safe fallback."""

import hashlib
import html
import csv
import json
import re
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from django.core.management.base import BaseCommand

from books.models import Book


ROOT = Path(__file__).resolve().parents[4]
PUBLIC_COVERS = ROOT / 'frontend' / 'public' / 'covers'
MANIFEST = PUBLIC_COVERS / 'cover_manifest.json'
CATALOG_CSV = PUBLIC_COVERS / 'cover_catalog.csv'
SOURCE_AUDIT = ROOT / 'BOOK_COVER_SOURCES.md'
USER_AGENT = 'BookNestCoverSync/1.0 (book cover metadata lookup)'


def request(url, *, image=False):
    req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT})
    with urllib.request.urlopen(req, timeout=5) as response:
        content_type = response.headers.get_content_type()
        body = response.read(256 if image else 2_000_000)
        if image:
            valid_signature = body.startswith((b'\xff\xd8\xff', b'\x89PNG\r\n\x1a\n', b'GIF8', b'RIFF'))
            return valid_signature and content_type.startswith('image/')
        return json.loads(body.decode('utf-8'))


def exact_original_cover(book):
    params = urllib.parse.urlencode({
        'title': book.title,
        'author': book.author,
        'fields': 'key,title,author_name,cover_i',
        'limit': 100,
    })
    data = request(f'https://openlibrary.org/search.json?{params}')
    normalize = lambda value: re.sub(r'[^a-z0-9]', '', value.casefold())
    title = normalize(book.title)
    author = normalize(book.author)
    for edition in data.get('docs', []):
        if normalize(edition.get('title', '')) != title:
            continue
        if not any(normalize(name) == author for name in edition.get('author_name', [])):
            continue
        cover_id = edition.get('cover_i')
        if not cover_id:
            continue
        url = f'https://covers.openlibrary.org/b/id/{cover_id}-L.jpg?default=false'
        try:
            if request(url, image=True):
                return url
        except (OSError, urllib.error.URLError, ValueError):
            continue
    return None


def custom_svg(book):
    """Create a distinct, text-correct 2:3 fallback without claiming it is a published cover."""
    key = hashlib.sha256(f'{book.title}|{book.author}|{book.category}'.encode()).hexdigest()
    hue = int(key[:4], 16) % 360
    hue2 = (hue + 38 + int(key[4:6], 16) % 70) % 360
    title = html.escape(book.title)
    author = html.escape(book.author)
    category = html.escape(book.category)
    # Use predictable line breaks while keeping all supplied text intact.
    words = book.title.split()
    lines, line = [], ''
    for word in words:
        candidate = f'{line} {word}'.strip()
        if len(candidate) > 17 and line:
            lines.append(line)
            line = word
        else:
            line = candidate
    if line:
        lines.append(line)
    lines = lines[:5]
    title_spans = ''.join(
        f'<tspan x="54" dy="{0 if i == 0 else 54}">{html.escape(text)}</tspan>'
        for i, text in enumerate(lines)
    )
    seed = int(key[6:14], 16)
    if book.category == 'Comics':
        art = '<path d="M300 155 329 300 430 208 366 330 510 355 365 383 453 492 330 417 300 565 270 417 147 492 235 383 90 355 234 330 170 208 271 300Z" fill="white" fill-opacity=".09" stroke="white" stroke-opacity=".22" stroke-width="3"/>'
        art += '<circle cx="300" cy="355" r="82" fill="none" stroke="white" stroke-opacity=".24" stroke-width="3"/><circle cx="300" cy="355" r="56" fill="none" stroke="white" stroke-opacity=".18" stroke-width="2"/>'
    elif book.category == 'Children':
        art = ''.join(
            f'<path d="M{x} {y-22}l6 16 17 1-13 10 4 17-14-10-14 10 4-17-13-10 17-1Z" fill="white" fill-opacity=".17"/>'
            for x, y in [(142, 230), (430, 218), (470, 495), (160, 530), (365, 180)]
        )
    elif book.category == 'Non-Fiction':
        art = ''.join(
            f'<circle cx="{x}" cy="{y}" r="9" fill="white" fill-opacity=".25"/>'
            for x, y in [(135, 235), (270, 190), (430, 260), (180, 430), (365, 475), (470, 410)]
        )
        art += '<path d="M135 235 270 190 430 260 365 475 180 430 135 235M270 190 365 475M430 260 180 430" fill="none" stroke="white" stroke-opacity=".16" stroke-width="3"/>'
    elif book.category == 'Academic':
        art = '<path d="M142 244q78-44 158 0v188q-80-44-158 0zM300 244q80-44 158 0v188q-80-44-158 0z" fill="white" fill-opacity=".09" stroke="white" stroke-opacity=".30" stroke-width="4"/><path d="M300 245v187M170 278q54-25 104-2M170 313q54-25 104-2M326 276q54-24 104 0M326 311q54-24 104 0" fill="none" stroke="white" stroke-opacity=".28" stroke-width="3"/>'
    else:
        art = ''.join(
            f'<circle cx="{80 + ((seed >> (i * 3)) % 440)}" cy="{160 + ((seed >> (i * 5 + 1)) % 400)}" '
            f'r="{18 + ((seed >> (i * 2 + 2)) % 70)}" fill="white" opacity="{0.035 + i * 0.009:.3f}"/>'
            for i in range(8)
        )
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900" role="img" aria-labelledby="title desc">
<title id="title">{title} — {author}</title><desc id="desc">Custom-generated {category} cover artwork for {title} by {author}; not an original published cover.</desc>
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="hsl({hue},52%,22%)"/><stop offset="1" stop-color="hsl({hue2},65%,43%)"/></linearGradient><pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M44 0H0V44" fill="none" stroke="white" stroke-opacity=".07"/></pattern></defs>
<rect width="600" height="900" fill="url(#bg)"/><rect width="600" height="900" fill="url(#grid)"/>{art}
<path d="M42 52h516v796H42z" fill="none" stroke="white" stroke-opacity=".62" stroke-width="2"/><path d="M58 70v760" stroke="white" stroke-opacity=".38" stroke-width="2"/>
<text x="58" y="118" fill="white" font-family="Georgia,serif" font-size="17" letter-spacing="4">{category.upper()}</text>
<text x="54" y="470" fill="white" font-family="Georgia,serif" font-size="48" font-weight="700">{title_spans}</text>
<path d="M56 770h230" stroke="white" stroke-opacity=".8" stroke-width="2"/><text x="56" y="812" fill="white" font-family="Arial,sans-serif" font-size="25" letter-spacing="1">{author}</text>
<text x="56" y="875" fill="white" fill-opacity=".78" font-family="Arial,sans-serif" font-size="13" letter-spacing="2">CUSTOM COVER</text></svg>'''
    return key, svg


def audited_isbns():
    """Read ISBNs already documented for the seeded catalog; never guess an edition."""
    values = {}
    if not SOURCE_AUDIT.is_file():
        return values
    for line in SOURCE_AUDIT.read_text(encoding='utf-8').splitlines():
        if not line.startswith('|'):
            continue
        cells = [cell.strip() for cell in line.strip().strip('|').split('|')]
        if len(cells) < 4 or cells[0] == 'Title':
            continue
        title, author, _, isbn = cells[:4]
        if isbn.isdigit() or (len(isbn) == 10 and isbn[:-1].isdigit() and isbn[-1].upper() == 'X'):
            values[(title, author)] = isbn
    return values


def is_existing_image(book):
    url = book.imageUrl or ''
    if url.startswith('/covers/custom/'):
        return (ROOT / 'frontend' / 'public' / url.lstrip('/')).is_file()
    if not url or any(host in url.lower() for host in ('unsplash.com', 'picsum.photos')) or url.lower().endswith('.svg'):
        return False
    parsed = urllib.parse.urlsplit(url)
    if parsed.scheme != 'https' or parsed.hostname not in {
        'covers.openlibrary.org', 'books.google.com', 'books.googleusercontent.com',
    }:
        # Do not fetch arbitrary seller-provided URLs from a management command.
        return True
    try:
        return request(url, image=True)
    except urllib.error.HTTPError as exc:
        return False if exc.code in (403, 404, 410) else None
    except (OSError, urllib.error.URLError, ValueError):
        return None


class Command(BaseCommand):
    help = 'Verify existing covers, find exact Open Library covers, and generate local custom fallbacks.'

    def handle(self, *args, **options):
        PUBLIC_COVERS.mkdir(parents=True, exist_ok=True)
        manifest = {}
        if MANIFEST.exists():
            try:
                manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
            except (OSError, ValueError):
                manifest = {}

        kept = originals = generated = 0
        isbn_catalog = audited_isbns()
        books = list(Book.objects.all().order_by('id'))
        with ThreadPoolExecutor(max_workers=12) as pool:
            image_states = list(pool.map(is_existing_image, books))

        for book, image_state in zip(books, image_states):
            prior = manifest.get(str(book.id), {})
            if image_state is True:
                book_isbn = isbn_catalog.get((book.title, book.author), '')
                if (
                    prior.get('image') != book.imageUrl
                    or prior.get('status') != 'verified'
                    or (book_isbn and prior.get('isbn') != book_isbn)
                    or (book.imageUrl.startswith('/covers/custom/') and prior.get('source_type') != 'custom-generated')
                ):
                    manifest[str(book.id)] = {
                        'title': book.title, 'author': book.author, 'category': book.category,
                        'isbn': prior.get('isbn') or isbn_catalog.get((book.title, book.author), ''),
                        'edition': prior.get('edition', ''),
                        'image': book.imageUrl,
                        'source_type': (
                            'custom-generated' if book.imageUrl.startswith('/covers/custom/')
                            else 'original' if 'covers.openlibrary.org' in book.imageUrl
                            else 'existing external image'
                        ),
                        'status': 'verified',
                    }
                kept += 1
                continue
            if image_state is None and book.imageUrl and 'covers.openlibrary.org' in book.imageUrl:
                # A timeout or offline API is not evidence of a broken cover.
                manifest[str(book.id)] = {
                    'title': book.title, 'author': book.author, 'category': book.category,
                    'isbn': prior.get('isbn') or isbn_catalog.get((book.title, book.author), ''),
                    'edition': prior.get('edition', ''),
                    'image': book.imageUrl, 'source_type': 'original', 'status': 'unverified-network-error',
                }
                kept += 1
                self.stderr.write(f'Could not verify cover while offline: {book.title}; keeping current URL.')
                continue

            cover_url = None
            try:
                cover_url = exact_original_cover(book)
            except (OSError, urllib.error.URLError, ValueError) as exc:
                self.stderr.write(f'Open Library lookup failed for {book.title}: {exc}')
            if cover_url:
                image_url = cover_url
                source_type = 'original'
                originals += 1
            else:
                key, svg = custom_svg(book)
                filename = re.sub(r'[^a-z0-9]+', '-', book.title.casefold()).strip('-')[:48]
                relative = f'/covers/custom/{filename}-{key[:10]}.svg'
                asset = PUBLIC_COVERS / 'custom' / Path(relative).name
                asset.parent.mkdir(parents=True, exist_ok=True)
                if not asset.exists():
                    asset.write_text(svg, encoding='utf-8')
                image_url = relative
                source_type = 'custom-generated'
                generated += 1

            book.imageUrl = image_url
            book.save(update_fields=['imageUrl', 'updated_at'])
            manifest[str(book.id)] = {
                'title': book.title, 'author': book.author, 'category': book.category,
                'isbn': prior.get('isbn') or isbn_catalog.get((book.title, book.author), ''),
                'edition': prior.get('edition', ''),
                'image': image_url, 'source_type': source_type, 'status': 'verified',
            }

        MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        with CATALOG_CSV.open('w', encoding='utf-8-sig', newline='') as catalog_file:
            writer = csv.writer(catalog_file)
            writer.writerow(['book_id', 'title', 'author', 'isbn', 'edition', 'category', 'image', 'source_type', 'status'])
            for book_id, item in sorted(manifest.items(), key=lambda pair: int(pair[0])):
                writer.writerow([
                    book_id, item.get('title', ''), item.get('author', ''), item.get('isbn', ''),
                    item.get('edition', ''), item.get('category', ''), item.get('image', ''),
                    item.get('source_type', ''), item.get('status', ''),
                ])
        self.stdout.write(self.style.SUCCESS(
            f'Cover sync complete: {kept} existing covers retained, {originals} original covers found, '
            f'{generated} custom fallbacks created; {Book.objects.count()} books checked.'
        ))
