from django.db import migrations, models


def forwards(apps, schema_editor):
    Subject = apps.get_model('subjects', 'Subject')
    for subject in Subject.objects.all():
        Subject.objects.filter(pk=subject.pk).update(status='OPEN' if subject.is_active else 'CLOSE')


def backwards(apps, schema_editor):
    Subject = apps.get_model('subjects', 'Subject')
    for subject in Subject.objects.all():
        Subject.objects.filter(pk=subject.pk).update(is_active=subject.status == 'OPEN')


class Migration(migrations.Migration):

    dependencies = [
        ('subjects', '0003_examschedule'),
    ]

    operations = [
        migrations.AddField(
            model_name='subject',
            name='status',
            field=models.CharField(choices=[('OPEN', 'Open'), ('CLOSE', 'Close')], db_index=True, default='OPEN', max_length=10),
        ),
        migrations.RunPython(forwards, backwards),
    ]
