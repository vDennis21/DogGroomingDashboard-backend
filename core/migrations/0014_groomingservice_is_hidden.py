from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0013_groomingservice_alter_groomingprice_breed_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='groomingservice',
            name='is_hidden',
            field=models.BooleanField(default=False, help_text='Whether this service column is hidden in the pricing table'),
        ),
    ]
