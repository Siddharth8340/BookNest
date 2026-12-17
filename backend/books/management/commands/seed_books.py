from datetime import timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from books.models import Book
from orders.models import Order, OrderItem

User = get_user_model()

SIGNED_IDS = {9, 11, 18, 20, 42, 50}

# Open Library cover IDs matched to the seeded title and author. Cover IDs avoid
# ISBN endpoint throttling while still serving the original catalog image.
OPEN_LIBRARY_COVER_IDS = {
    'The Alchemist': 15075893,
    'To Kill a Mockingbird': 14351077,
    '1984': 9267242,
    'The Midnight Library': 10313767,
    'Pride and Prejudice': 14348537,
    'The Great Gatsby': 10590366,
    'The Kite Runner': 14846827,
    'Wings of Fire': 9153819,
    'The Jungle Book': 3344204,
    'The Silent Patient': 9407338,
    'The Shadow of the Wind': 10107706,
    'Jane Eyre': 8235363,
    'Brave New World': 8231823,
    'The Book Thief': 15267110,
    'Life of Pi': 12840573,
    'A Gentleman in Moscow': 11326818,
    'Grit': 7438753,
    'The Secret History': 744854,
    'Atomic Habits': 12539702,
    'Sapiens: A Brief History of Humankind': 8634250,
    'Deep Work': 7988607,
    'The Psychology of Money': 10389354,
    'Thinking, Fast and Slow': 13290711,
    'Educated': 8314077,
    'Man’s Search for Meaning': 15353380,
    'Zero to One': 9002334,
    'Ikigai': 11300391,
    'Cosmos': 8283901,
    'Quiet': 7079753,
    'The 7 Habits of Highly Effective People': 10079937,
    'Charlotte’s Web': 8461797,
    'Matilda': 12889769,
    'Charlie and the Chocolate Factory': 12459564,
    'The Little Prince': 13578797,
    'Percy Jackson & the Lightning Thief': 15090298,
    'Anne of Green Gables': 15281900,
    'The Secret Garden': 12622062,
    'Winnie-the-Pooh': 8610816,
    'Alice’s Adventures in Wonderland': 10527843,
    'The Chronicles of Narnia: Lion, Witch & Wardrobe': 9321348,
    'Swami and Friends': 7240802,
    'The Hobbit': 15415957,
    'Maus': 6280337,
    'Watchmen': 7774899,
    'Nimona': 10541789,
    'Persepolis': 229236,
    'Tintin: The Secret of the Unicorn': 755211,
    'Asterix the Gaul': 12992923,
    'Batman: Year One': 749310,
    'Calvin and Hobbes: Essential': 8231840,
    'Spider-Man: Blue': 535727,
    'Amulet: The Stonekeeper': 14649651,
    'Scott Pilgrim’s Precious Little Life': 960258,
}

# Exact 54 books: Fiction (15), Non-Fiction (14), Children (13), Comics (12), Academic (0)
# IDs 9, 11, 18, 20, 42, 50 are marked is_signed=True
SEED_CATALOG = [
    # 1-15: Fiction (15) — note id 11 is signed; wait let's put id 8 & 9 carefully!
    ('The Alchemist', 'Paulo Coelho', 'Fiction', '349.00', 4.8, 1240, 'In Stock', 'A philosophical fable about following your dreams across the desert.'),
    ('To Kill a Mockingbird', 'Harper Lee', 'Fiction', '399.00', 4.9, 980, 'In Stock', 'A timeless classic on justice, empathy, and moral courage in the American South.'),
    ('1984', 'George Orwell', 'Fiction', '299.00', 4.7, 1510, 'In Stock', 'A haunting dystopian vision of surveillance, truth, and human freedom.'),
    ('The Midnight Library', 'Matt Haig', 'Fiction', '449.00', 4.4, 720, 'In Stock', 'Between life and death lies a library of infinite second chances.'),
    ('Pride and Prejudice', 'Jane Austen', 'Fiction', '249.00', 4.6, 890, 'In Stock', 'Wit, manners, and romance in Regency England.'),
    ('The Great Gatsby', 'F. Scott Fitzgerald', 'Fiction', '279.00', 4.5, 1020, 'In Stock', 'A dazzling portrait of ambition and illusion in the Jazz Age.'),
    ('The Kite Runner', 'Khaled Hosseini', 'Fiction', '425.00', 4.8, 1130, 'In Stock', 'A moving story of friendship, betrayal, and redemption in Kabul.'),
    ('Wings of Fire', 'A. P. J. Abdul Kalam', 'Non-Fiction', '399.00', 4.9, 1840, 'In Stock', 'An inspiring autobiography of India’s Missile Man and former President.'),
    ('The Jungle Book', 'Rudyard Kipling', 'Children', '499.00', 4.5, 618, 'In Stock', 'Mowgli’s unforgettable adventures in the Indian jungle alongside Baloo and Bagheera.'),
    ('The Silent Patient', 'Alex Michaelides', 'Fiction', '389.00', 4.3, 640, 'In Stock', 'A gripping psychological thriller about a woman who refuses to speak.'),
    ('The Shadow of the Wind', 'Carlos Ruiz Zafon', 'Fiction', '599.00', 4.8, 540, 'In Stock', 'Signed collector edition set inside Barcelona’s Cemetery of Forgotten Books.'),
    ('Jane Eyre', 'Charlotte Bronte', 'Fiction', '319.00', 4.6, 470, 'In Stock', 'An independent heroine’s fierce journey for dignity and love.'),
    ('Brave New World', 'Aldous Huxley', 'Fiction', '329.00', 4.4, 590, 'In Stock', 'A futuristic society engineered for comfort at the cost of individuality.'),
    ('The Book Thief', 'Markus Zusak', 'Fiction', '459.00', 4.8, 910, 'In Stock', 'A luminous tale of words and resilience narrated by Death.'),
    ('Life of Pi', 'Yann Martel', 'Fiction', '379.00', 4.5, 680, 'In Stock', 'A shipwrecked boy shares a lifeboat across the Pacific with a Bengal tiger.'),
    ('A Gentleman in Moscow', 'Amor Towles', 'Fiction', '499.00', 4.7, 515, 'In Stock', 'Decades of wit and friendship inside the grand Hotel Metropol.'),
    ('Grit', 'Angela Duckworth', 'Non-Fiction', '439.00', 4.5, 670, 'In Stock', 'Why passion and perseverance beat raw talent over the long haul.'),
    # 18: signed Fiction
    ('The Secret History', 'Donna Tartt', 'Fiction', '649.00', 4.7, 610, 'In Stock', 'Signed special hardcover of a dark academic thriller at Hampden College.'),

    # 19-30: Non-Fiction (12 more + Wings of Fire + Grit = 14 total)
    ('Atomic Habits', 'James Clear', 'Non-Fiction', '549.00', 4.9, 2150, 'In Stock', 'Tiny changes, remarkable results: an easy and proven way to build good habits.'),
    ('Sapiens: A Brief History of Humankind', 'Yuval Noah Harari', 'Non-Fiction', '699.00', 4.8, 1730, 'In Stock', 'Signed edition tracing humanity from ancient foragers to the digital age.'),
    ('Deep Work', 'Cal Newport', 'Non-Fiction', '429.00', 4.6, 860, 'In Stock', 'Rules for focused success in a distracted world.'),
    ('The Psychology of Money', 'Morgan Housel', 'Non-Fiction', '399.00', 4.8, 1490, 'In Stock', 'Timeless lessons on wealth, greed, and happiness.'),
    ('Thinking, Fast and Slow', 'Daniel Kahneman', 'Non-Fiction', '579.00', 4.6, 940, 'In Stock', 'Nobel laureate’s guide to the two systems that drive how we think.'),
    ('Educated', 'Tara Westover', 'Non-Fiction', '469.00', 4.7, 780, 'In Stock', 'A remarkable memoir of self-invention and the transformative power of learning.'),
    ('Man’s Search for Meaning', 'Viktor E. Frankl', 'Non-Fiction', '299.00', 4.9, 1320, 'In Stock', 'Lessons on purpose and resilience from a psychiatrist’s survival.'),
    ('Zero to One', 'Peter Thiel', 'Non-Fiction', '449.00', 4.3, 620, 'In Stock', 'Notes on startups and building companies that create genuinely new value.'),
    ('Ikigai', 'Hector Garcia & Francesc Miralles', 'Non-Fiction', '349.00', 4.5, 1110, 'In Stock', 'The Japanese secret to a long, joyful, and purposeful life.'),
    ('Cosmos', 'Carl Sagan', 'Non-Fiction', '599.00', 4.9, 890, 'In Stock', 'A poetic voyage across 14 billion years of stars, galaxies, and science.'),
    ('Quiet', 'Susan Cain', 'Non-Fiction', '419.00', 4.5, 530, 'In Stock', 'The power of introverts in a world that cannot stop talking.'),
    ('The 7 Habits of Highly Effective People', 'Stephen R. Covey', 'Non-Fiction', '499.00', 4.7, 1050, 'Out of Stock', 'Principle-centered habits for personal and professional effectiveness.'),

    # 31-42: Children (12 more + The Jungle Book = 13 total; 42 is signed)
    ('Charlotte’s Web', 'E. B. White', 'Children', '249.00', 4.8, 760, 'In Stock', 'A tender tale of friendship between Wilbur the pig and Charlotte the spider.'),
    ('Matilda', 'Roald Dahl', 'Children', '279.00', 4.9, 920, 'In Stock', 'A brilliant young reader discovers extraordinary powers and stands up to bullies.'),
    ('Charlie and the Chocolate Factory', 'Roald Dahl', 'Children', '269.00', 4.7, 840, 'In Stock', 'Five golden tickets unlock Willy Wonka’s magical chocolate factory.'),
    ('The Little Prince', 'Antoine de Saint-Exupery', 'Children', '229.00', 4.9, 1340, 'In Stock', 'A timeless story of wonder, friendship, and seeing with the heart.'),
    ('Percy Jackson & the Lightning Thief', 'Rick Riordan', 'Children', '349.00', 4.7, 1120, 'In Stock', 'Greek mythology comes alive in a fast-paced modern quest.'),
    ('Anne of Green Gables', 'L. M. Montgomery', 'Children', '259.00', 4.6, 540, 'In Stock', 'A spirited red-haired orphan transforms the quiet town of Avonlea.'),
    ('The Secret Garden', 'Frances Hodgson Burnett', 'Children', '239.00', 4.5, 480, 'In Stock', 'A hidden locked garden brings new life to two lonely children.'),
    ('Winnie-the-Pooh', 'A. A. Milne', 'Children', '299.00', 4.8, 690, 'In Stock', 'Gentle, funny stories from the Hundred Acre Wood.'),
    ('Alice’s Adventures in Wonderland', 'Lewis Carroll', 'Children', '219.00', 4.4, 610, 'In Stock', 'Fall down the rabbit hole into a whimsical world of puzzles and wonder.'),
    ('The Chronicles of Narnia: Lion, Witch & Wardrobe', 'C. S. Lewis', 'Children', '399.00', 4.8, 950, 'In Stock', 'Four siblings step through a wardrobe into the snowy kingdom of Narnia.'),
    ('Swami and Friends', 'R. K. Narayan', 'Children', '249.00', 4.6, 520, 'In Stock', 'Warm, humorous school-day adventures in the fictional town of Malgudi.'),
    ('The Hobbit', 'J. R. R. Tolkien', 'Children', '549.00', 4.9, 1430, 'In Stock', 'Signed illustrated edition following Bilbo Baggins on an unexpected journey.'),

    # 43-54: Comics (12 total; 50 is signed)
    ('Maus', 'Art Spiegelman', 'Comics', '599.00', 4.9, 870, 'In Stock', 'A Pulitzer Prize-winning graphic novel of survival and family memory.'),
    ('Persepolis', 'Marjane Satrapi', 'Comics', '529.00', 4.8, 640, 'In Stock', 'A witty and poignant coming-of-age memoir told in bold black-and-white art.'),
    ('Watchmen', 'Alan Moore', 'Comics', '799.00', 4.9, 1180, 'In Stock', 'The landmark graphic novel that redefined superhero storytelling.'),
    ('Tintin: The Secret of the Unicorn', 'Herge', 'Comics', '399.00', 4.7, 730, 'In Stock', 'Tintin and Snowy follow a centuries-old pirate mystery across the seas.'),
    ('Asterix the Gaul', 'Rene Goscinny', 'Comics', '349.00', 4.6, 580, 'In Stock', 'A clever Gaulish village outsmarts the Roman legions with magic potion.'),
    ('Batman: Year One', 'Frank Miller', 'Comics', '649.00', 4.8, 910, 'In Stock', 'Bruce Wayne’s gritty first year becoming Gotham’s Dark Knight.'),
    ('Calvin and Hobbes: Essential', 'Bill Watterson', 'Comics', '749.00', 4.9, 1420, 'In Stock', 'A boy, his stuffed tiger, and the funniest philosophical strips ever drawn.'),
    ('Spider-Man: Blue', 'Jeph Loeb', 'Comics', '699.00', 4.8, 520, 'In Stock', 'Signed hardcover edition celebrating Peter Parker’s earliest memories.'),
    ('Amulet: The Stonekeeper', 'Kazu Kibuishi', 'Comics', '399.00', 4.5, 490, 'In Stock', 'Two siblings enter a fantastical underground world to rescue their mother.'),
    ('Nimona', 'ND Stevenson', 'Comics', '499.00', 4.7, 630, 'In Stock', 'A rebellious shapeshifter teams up with a framed villain in a quirky kingdom.'),
    ('Amar Chitra Katha: Mahabharata', 'Anant Pai', 'Comics', '449.00', 4.6, 810, 'In Stock', 'Classic illustrated retelling of India’s timeless epic.'),
    ('Scott Pilgrim’s Precious Little Life', 'Bryan Lee O’Malley', 'Comics', '429.00', 4.4, 550, 'In Stock', 'Indie rock, video-game battles, and Toronto romance in comic form.'),
]


class Command(BaseCommand):
    help = 'Seed BookNest with Priya (seller), Arjun (reader), 54 books, and optional sample orders.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--with-orders',
            action='store_true',
            help='Also create 6 sample orders across the last 7 days for the seller dashboard.',
        )

    def handle(self, *args, **options):
        priya, priya_created = User.objects.get_or_create(
            username='Priya',
            defaults={
                'email': 'priya@booknest.local',
                'user_type': 'seller',
            },
        )
        if priya_created:
            priya.user_type = 'seller'
            priya.set_password('secret123')
            priya.save()

        arjun, arjun_created = User.objects.get_or_create(
            username='Arjun',
            defaults={
                'email': 'arjun@booknest.local',
                'user_type': 'reader',
            },
        )
        if arjun_created:
            arjun.user_type = 'reader'
            arjun.set_password('secret123')
            arjun.save()

        created_count = 0
        # Ensure deterministic IDs 1..54 on fresh DB, and safe update when re-run
        for idx, entry in enumerate(SEED_CATALOG, start=1):
            title, author, category, price, rating, reviews, availability, description = entry
            is_signed = idx in SIGNED_IDS
            cover_id = OPEN_LIBRARY_COVER_IDS.get(title)
            image_url = (
                f'https://covers.openlibrary.org/b/id/{cover_id}-L.jpg?default=false'
                if cover_id
                else ''
            )
            defaults = {
                'title': title,
                'author': author,
                'category': category,
                'price': Decimal(price),
                'imageUrl': image_url,
                'rating': rating,
                'total_reviews': reviews,
                'description': description,
                'availability': availability,
                'is_signed': is_signed,
                'seller': priya,
            }
            book = Book.objects.filter(id=idx).first()
            if book is None:
                Book.objects.create(id=idx, **defaults)
                created_count += 1
            elif book.title == title and book.author == author:
                existing_cover = (book.imageUrl or '').lower()
                generated_cover = existing_cover.startswith('/covers/custom/')
                legacy_placeholder = (
                    'unsplash.com' in existing_cover
                    or 'picsum.photos' in existing_cover
                    or ('/covers/' in existing_cover and not generated_cover)
                    or (existing_cover.endswith('.svg') and not generated_cover)
                )
                # Seed refreshes may fill missing or known dummy covers, but retain
                # working original covers and generated custom fallbacks.
                if image_url and (not existing_cover or legacy_placeholder):
                    book.imageUrl = image_url
                    book.save(update_fields=['imageUrl', 'updated_at'])
                elif not cover_id and legacy_placeholder:
                    book.imageUrl = ''
                    book.save(update_fields=['imageUrl', 'updated_at'])

        if options['with_orders'] and Order.objects.count() == 0:
            books = list(Book.objects.filter(seller=priya).order_by('id'))
            sample_plans = [
                (6, 'delivered', 'CARD', [(books[0], 2), (books[18], 1)]),
                (5, 'delivered', 'COD', [(books[7], 1), (books[21], 2)]),
                (4, 'delivered', 'CARD', [(books[1], 1)]),
                (3, 'shipped', 'CARD', [(books[19], 1), (books[43], 1)]),
                (1, 'placed', 'COD', [(books[8], 2)]),
                (0, 'placed', 'COD', [(books[32], 1), (books[45], 1)]),
            ]
            now = timezone.now()
            for days_ago, st, pay_method, items in sample_plans:
                created_dt = now - timedelta(days=days_ago, hours=2)
                total = sum((b.price * q for b, q in items), Decimal('0.00'))
                order = Order.objects.create(
                    user=arjun,
                    payment_method=pay_method,
                    full_name='Arjun Mehta',
                    phone='9876543210',
                    address='42 Bookworm Lane',
                    city='Hyderabad',
                    state='Telangana',
                    pincode='500001',
                    total_amount=total,
                    status=st,
                    is_paid=(pay_method == 'CARD' or st == 'delivered'),
                    created_at=created_dt,
                )
                for b, qty in items:
                    OrderItem.objects.create(
                        order=order,
                        book=b,
                        seller=priya,
                        book_title=b.title,
                        book_author=b.author,
                        book_image=b.imageUrl,
                        book_price=b.price,
                        quantity=qty,
                        status=st,
                        created_at=created_dt,
                    )

        self.stdout.write(
            self.style.SUCCESS(
                f'Seeded {Book.objects.count()} books ({created_count} new) for Priya (seller) '
                f'and Arjun (reader). Signed IDs: {sorted(SIGNED_IDS)}.'
            )
        )
