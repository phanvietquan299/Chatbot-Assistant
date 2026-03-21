from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("documents", "0003_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="document",
            name="file",
            field=models.FileField(blank=True, null=True, upload_to="documents/"),
        ),
        migrations.AlterField(
            model_name="document",
            name="file_path",
            field=models.TextField(blank=True, default=""),
        ),
    ]
