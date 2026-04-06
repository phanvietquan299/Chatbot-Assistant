from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("chat", "0007_remove_guest_id"),
        ("subjects", "0003_examschedule"),
    ]

    operations = [
        migrations.AlterField(
            model_name="chatsession",
            name="subject",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="chat_sessions",
                to="subjects.subject",
            ),
        ),
    ]