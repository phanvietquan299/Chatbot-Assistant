from django.core.management.base import BaseCommand
from django.core.management import call_command

class Command(BaseCommand):
    help = 'Load fake data from fixtures'
    
    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS('Loading fixture data...'))
        try:
            call_command('loaddata', 'users/fixtures/users.json')
            self.stdout.write(self.style.SUCCESS('✓ Fixture data loaded successfully!'))
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'✗ Error loading fixture: {e}'))
