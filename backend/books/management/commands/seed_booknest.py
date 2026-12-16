from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from accounts.models import UserProfile
from books.models import Book, Category


CATEGORIES = [
    {
        'name': 'Fiction & Literature',
        'slug': 'fiction-literature',
        'description': 'Timeless stories, contemporary novels, and inspiring literary journeys.',
        'icon': 'fa-feather-pointed',
    },
    {
        'name': 'Technology & Coding',
        'slug': 'technology-coding',
        'description': 'Software engineering, web development, Python, React, and AI guides.',
        'icon': 'fa-laptop-code',
    },
    {
        'name': 'Self-Help & Growth',
        'slug': 'self-help-growth',
        'description': 'Habit-building, productivity, mindfulness, and personal mastery.',
        'icon': 'fa-seedling',
    },
    {
        'name': 'Business & Finance',
        'slug': 'business-finance',
        'description': 'Entrepreneurship, investing, strategy, and wealth-building classics.',
        'icon': 'fa-chart-line',
    },
    {
        'name': 'Science & History',
        'slug': 'science-history',
        'description': 'Big ideas across physics, biology, human history, and the cosmos.',
        'icon': 'fa-atom',
    },
    {
        'name': 'Mystery & Thriller',
        'slug': 'mystery-thriller',
        'description': 'Page-turning suspense, detective puzzles, and psychological twists.',
        'icon': 'fa-magnifying-glass',
    },
]

BOOKS = [
    {
        'title': 'Atomic Habits',
        'author': 'James Clear',
        'category_slug': 'self-help-growth',
        'description': 'An easy and proven way to build good habits and break bad ones. Tiny changes compound into remarkable results over time through four practical laws of behavior change.',
        'price': '150.00',
        'stock': 28,
        'isbn': '9780735211292',
        'publisher': 'Avery Publishing',
        'published_year': 2018,
        'pages': 320,
        'language': 'English',
        'cover_image': '/covers/atomic-habits.svg',
        'rating': '4.9',
        'is_featured': True,
        'is_bestseller': True,
    },
    {
        'title': 'The Alchemist',
        'author': 'Paulo Coelho',
        'category_slug': 'fiction-literature',
        'description': 'A magical fable about following your dreams. Follow Santiago, an Andalusian shepherd boy who journeys to the Egyptian desert in search of treasure and discovers his Personal Legend.',
        'price': '180.00',
        'stock': 35,
        'isbn': '9780062315007',
        'publisher': 'HarperOne',
        'published_year': 2014,
        'pages': 208,
        'language': 'English',
        'cover_image': '/covers/the-alchemist.svg',
        'rating': '4.8',
        'is_featured': True,
        'is_bestseller': True,
    },
    {
        'title': 'Clean Code',
        'author': 'Robert C. Martin',
        'category_slug': 'technology-coding',
        'description': 'A handbook of agile software craftsmanship. Learn how to write readable, maintainable, and testable code with practical case studies and refactoring principles.',
        'price': '240.00',
        'stock': 19,
        'isbn': '9780132350884',
        'publisher': 'Prentice Hall',
        'published_year': 2008,
        'pages': 464,
        'language': 'English',
        'cover_image': '/covers/clean-code.svg',
        'rating': '4.8',
        'is_featured': True,
        'is_bestseller': True,
    },
    {
        'title': 'The Psychology of Money',
        'author': 'Morgan Housel',
        'category_slug': 'business-finance',
        'description': 'Timeless lessons on wealth, greed, and happiness. Nineteen short stories exploring the strange ways people think about money and how to make smarter financial decisions.',
        'price': '200.00',
        'stock': 24,
        'isbn': '9780857197689',
        'publisher': 'Harriman House',
        'published_year': 2020,
        'pages': 256,
        'language': 'English',
        'cover_image': '/covers/psychology-of-money.svg',
        'rating': '4.9',
        'is_featured': True,
        'is_bestseller': True,
    },
    {
        'title': 'Deep Work',
        'author': 'Cal Newport',
        'category_slug': 'self-help-growth',
        'description': 'Rules for focused success in a distracted world. Master the ability to focus without distraction on cognitively demanding tasks and produce elite work in less time.',
        'price': '175.00',
        'stock': 22,
        'isbn': '9781455586691',
        'publisher': 'Grand Central Publishing',
        'published_year': 2016,
        'pages': 304,
        'language': 'English',
        'cover_image': '/covers/deep-work.svg',
        'rating': '4.7',
        'is_featured': False,
        'is_bestseller': True,
    },
    {
        'title': 'Sapiens: A Brief History of Humankind',
        'author': 'Yuval Noah Harari',
        'category_slug': 'science-history',
        'description': 'From foraging bands to modern empires, explore how Homo sapiens came to dominate the planet through shared myths, agriculture, science, and global cooperation.',
        'price': '220.00',
        'stock': 16,
        'isbn': '9780062316097',
        'publisher': 'Harper',
        'published_year': 2015,
        'pages': 464,
        'language': 'English',
        'cover_image': '/covers/sapiens.svg',
        'rating': '4.8',
        'is_featured': True,
        'is_bestseller': False,
    },
    {
        'title': 'The Pragmatic Programmer',
        'author': 'David Thomas & Andrew Hunt',
        'category_slug': 'technology-coding',
        'description': 'Your journey to mastery. Packed with timeless insights on software design, debugging, automation, and career growth for developers at every level.',
        'price': '295.00',
        'stock': 14,
        'isbn': '9780135957059',
        'publisher': 'Addison-Wesley',
        'published_year': 2019,
        'pages': 352,
        'language': 'English',
        'cover_image': '/covers/pragmatic-programmer.svg',
        'rating': '4.9',
        'is_featured': False,
        'is_bestseller': True,
    },
    {
        'title': 'The Silent Patient',
        'author': 'Alex Michaelides',
        'category_slug': 'mystery-thriller',
        'description': 'Alicia Berenson never speaks another word after a shocking crime. A criminal psychotherapist becomes obsessed with uncovering the truth behind her silence.',
        'price': '160.00',
        'stock': 20,
        'isbn': '9781250301697',
        'publisher': 'Celadon Books',
        'published_year': 2019,
        'pages': 336,
        'language': 'English',
        'cover_image': '/covers/silent-patient.svg',
        'rating': '4.6',
        'is_featured': True,
        'is_bestseller': False,
    },
    {
        'title': 'Django for APIs',
        'author': 'William S. Vincent',
        'category_slug': 'technology-coding',
        'description': 'Build web APIs with Python and Django REST Framework. Step-by-step coverage of serializers, authentication, permissions, and deployment best practices.',
        'price': '250.00',
        'stock': 18,
        'isbn': '9781735467221',
        'publisher': 'WelcomeToCode',
        'published_year': 2022,
        'pages': 290,
        'language': 'English',
        'cover_image': '/covers/django-for-apis.svg',
        'rating': '4.8',
        'is_featured': False,
        'is_bestseller': False,
    },
    {
        'title': 'The Midnight Library',
        'author': 'Matt Haig',
        'category_slug': 'fiction-literature',
        'description': 'Between life and death there is a library filled with infinite books, each representing another life Nora Seed could have lived. A heartfelt tale about choices and second chances.',
        'price': '190.00',
        'stock': 26,
        'isbn': '9780525559474',
        'publisher': 'Viking',
        'published_year': 2020,
        'pages': 304,
        'language': 'English',
        'cover_image': '/covers/midnight-library.svg',
        'rating': '4.5',
        'is_featured': False,
        'is_bestseller': True,
    },
    {
        'title': 'Zero to One',
        'author': 'Peter Thiel',
        'category_slug': 'business-finance',
        'description': 'Notes on startups, or how to build the future. Why creating something genuinely new matters more than copying what already works.',
        'price': '210.00',
        'stock': 15,
        'isbn': '9780804139298',
        'publisher': 'Crown Business',
        'published_year': 2014,
        'pages': 224,
        'language': 'English',
        'cover_image': '/covers/zero-to-one.svg',
        'rating': '4.6',
        'is_featured': False,
        'is_bestseller': False,
    },
    {
        'title': 'Cosmos',
        'author': 'Carl Sagan',
        'category_slug': 'science-history',
        'description': 'A poetic journey through 14 billion years of cosmic evolution, exploring stars, galaxies, ancient astronomers, and humanity’s place in the universe.',
        'price': '270.00',
        'stock': 12,
        'isbn': '9780345539434',
        'publisher': 'Ballantine Books',
        'published_year': 2013,
        'pages': 432,
        'language': 'English',
        'cover_image': '/covers/cosmos.svg',
        'rating': '4.9',
        'is_featured': False,
        'is_bestseller': True,
    },
    {
        'title': 'Gone Girl',
        'author': 'Gillian Flynn',
        'category_slug': 'mystery-thriller',
        'description': 'On his fifth wedding anniversary, Nick Dunne reports his wife Amy missing—and suddenly becomes the prime suspect in a razor-sharp thriller full of twists.',
        'price': '155.00',
        'stock': 17,
        'isbn': '9780307588371',
        'publisher': 'Crown Publishing',
        'published_year': 2012,
        'pages': 432,
        'language': 'English',
        'cover_image': '/covers/gone-girl.svg',
        'rating': '4.5',
        'is_featured': False,
        'is_bestseller': False,
    },
    {
        'title': 'Thinking, Fast and Slow',
        'author': 'Daniel Kahneman',
        'category_slug': 'science-history',
        'description': 'Nobel laureate Daniel Kahneman reveals the two systems that drive the way we think—fast intuitive judgment and slower deliberate reasoning.',
        'price': '230.00',
        'stock': 19,
        'isbn': '9780374533557',
        'publisher': 'Farrar, Straus and Giroux',
        'published_year': 2013,
        'pages': 512,
        'language': 'English',
        'cover_image': '/covers/thinking-fast-slow.svg',
        'rating': '4.7',
        'is_featured': False,
        'is_bestseller': False,
    },
    {
        'title': 'The 7 Habits of Highly Effective People',
        'author': 'Stephen R. Covey',
        'category_slug': 'self-help-growth',
        'description': 'A principle-centered approach for solving personal and professional problems with integrity, clarity, and proactive leadership.',
        'price': '185.00',
        'stock': 21,
        'isbn': '9781982137274',
        'publisher': 'Simon & Schuster',
        'published_year': 2020,
        'pages': 464,
        'language': 'English',
        'cover_image': '/covers/seven-habits.svg',
        'rating': '4.8',
        'is_featured': False,
        'is_bestseller': False,
    },
    {
        'title': 'The Great Gatsby',
        'author': 'F. Scott Fitzgerald',
        'category_slug': 'fiction-literature',
        'description': 'A dazzling portrait of the Jazz Age, ambition, and illusion on Long Island, told through Nick Carraway’s eyes as he meets the enigmatic Jay Gatsby.',
        'price': '300.00',
        'stock': 30,
        'isbn': '9780743273565',
        'publisher': 'Scribner',
        'published_year': 2004,
        'pages': 180,
        'language': 'English',
        'cover_image': '/covers/great-gatsby.svg',
        'rating': '4.7',
        'is_featured': False,
        'is_bestseller': False,
    },
]


class Command(BaseCommand):
    help = 'Seed BookNest database with sample categories, books, and demo accounts.'

    def handle(self, *args, **options):
        cat_map = {}
        for cat_data in CATEGORIES:
            category, _ = Category.objects.update_or_create(
                slug=cat_data['slug'],
                defaults={
                    'name': cat_data['name'],
                    'description': cat_data['description'],
                    'icon': cat_data['icon'],
                },
            )
            cat_map[cat_data['slug']] = category

        created_books = 0
        for book_data in BOOKS:
            category = cat_map[book_data['category_slug']]
            _, created = Book.objects.update_or_create(
                isbn=book_data['isbn'],
                defaults={
                    'title': book_data['title'],
                    'author': book_data['author'],
                    'category': category,
                    'description': book_data['description'],
                    'price': book_data['price'],
                    'stock': book_data['stock'],
                    'publisher': book_data['publisher'],
                    'published_year': book_data['published_year'],
                    'pages': book_data['pages'],
                    'language': book_data['language'],
                    'cover_image': book_data['cover_image'],
                    'rating': book_data['rating'],
                    'is_featured': book_data['is_featured'],
                    'is_bestseller': book_data['is_bestseller'],
                },
            )
            if created:
                created_books += 1

        # Create default admin, seller, buyer, and reader accounts if missing
        admin_user, _ = User.objects.get_or_create(
            username='admin',
            defaults={
                'email': 'admin@booknest.local',
                'first_name': 'BookNest',
                'last_name': 'Admin',
                'is_staff': True,
                'is_superuser': True,
            },
        )
        if not admin_user.has_usable_password():
            admin_user.set_password('Admin@123')
            admin_user.save()
        UserProfile.objects.update_or_create(
            user=admin_user,
            defaults={'role': 'seller', 'store_name': 'BookNest Official'},
        )

        seller_user, seller_created = User.objects.get_or_create(
            username='seller',
            defaults={
                'email': 'seller@booknest.local',
                'first_name': 'Maya',
                'last_name': 'Books',
            },
        )
        if seller_created or not seller_user.has_usable_password():
            seller_user.set_password('Seller@123')
            seller_user.save()
        UserProfile.objects.update_or_create(
            user=seller_user,
            defaults={'role': 'seller', 'store_name': 'Horizon Book House'},
        )

        buyer_user, buyer_created = User.objects.get_or_create(
            username='buyer',
            defaults={
                'email': 'buyer@booknest.local',
                'first_name': 'Aarav',
                'last_name': 'Sharma',
            },
        )
        if buyer_created or not buyer_user.has_usable_password():
            buyer_user.set_password('Buyer@123')
            buyer_user.save()
        UserProfile.objects.update_or_create(
            user=buyer_user,
            defaults={'role': 'buyer', 'store_name': ''},
        )

        reader_user, reader_created = User.objects.get_or_create(
            username='reader',
            defaults={
                'email': 'reader@booknest.local',
                'first_name': 'Aarav',
                'last_name': 'Sharma',
            },
        )
        if reader_created or not reader_user.has_usable_password():
            reader_user.set_password('Reader@123')
            reader_user.save()
        UserProfile.objects.update_or_create(
            user=reader_user,
            defaults={'role': 'buyer', 'store_name': ''},
        )

        # Assign unassigned seeded books to the demo seller so seller dashboard has inventory
        Book.objects.filter(seller__isnull=True).update(seller=seller_user)

        self.stdout.write(
            self.style.SUCCESS(
                f'BookNest seeded: {len(cat_map)} categories, '
                f'{Book.objects.count()} total books ({created_books} new), '
                'plus demo accounts (buyer / Buyer@123, seller / Seller@123, admin / Admin@123).'
            )
        )
