"""Signal handlers for cleaning up breed image files when a GroomingPrice row is
created/updated/deleted.

These handlers ensure that the media directory does not accumulate orphaned
files. The logic is:

1. post_delete – after a GroomingPrice instance is removed, delete the image
   file on disk (if any).
2. pre_save – before saving an existing instance, check if its image is being
   replaced. If so, delete the old file.
"""

import os
from django.db.models.signals import pre_save, post_delete
from django.dispatch import receiver
from .models import GroomingPrice


def _remove_file_if_exists(path: str):
    """Helper that silently removes a file if it exists on disk."""
    if not path:
        return
    try:
        if os.path.isfile(path):
            os.remove(path)
    except OSError:
        # Ignore permissions / race-condition errors – worst case the file stays
        pass


@receiver(post_delete, sender=GroomingPrice)
def delete_breed_image_after_row(sender, instance: GroomingPrice, **kwargs):
    """Remove image file from storage after a GroomingPrice row is deleted."""
    if instance.breed_image:
        _remove_file_if_exists(instance.breed_image.path)


@receiver(pre_save, sender=GroomingPrice)
def delete_old_breed_image_on_change(sender, instance: GroomingPrice, **kwargs):
    """If the image is being replaced, delete the old image file.

    This runs *before* saving so we can compare the old vs. new path.
    """
    if not instance.pk:
        # New object – nothing to compare against.
        return

    try:
        old_instance = GroomingPrice.objects.get(pk=instance.pk)
    except GroomingPrice.DoesNotExist:
        return

    old_path = old_instance.breed_image.path if old_instance.breed_image else None
    new_path = instance.breed_image.path if instance.breed_image else None

    # If the file changed (or cleared) delete the old one.
    if old_path and old_path != new_path:
        _remove_file_if_exists(old_path)
