from django import template

register = template.Library()

@register.filter
def finditem(value, arg):
    """Check if arg is in a comma-separated list value"""
    if not value:
        return False
    items = [item.strip() for item in value.split(',')]
    return arg in items
