from django.db import migrations


def set_is_deleted_false(apps, schema_editor):
    """Ensure all existing rows are marked as not deleted after adding the soft-delete fields."""
    for model_name in ("Customer", "Pet", "GroomingPrice"):
        Model = apps.get_model("core", model_name)
        Model.objects.filter(is_deleted__isnull=True).update(is_deleted=False)


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0017_alter_groomingprice_unique_together_and_more"),
    ]

    operations = [
        migrations.RunPython(set_is_deleted_false, reverse_code=migrations.RunPython.noop),
    ]
