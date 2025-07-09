from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth.decorators import login_required

import json

from .models import GroomingPrice, GroomingService, ServicePrice


def _clean_decimal(val):
    """Return a cleaned positive decimal (float) or None. Raises ValueError for invalid input."""
    if val in ("", None):
        return None
    try:
        val = float(val)
        if val < 0:
            raise ValueError
        # Round to two decimals to align with model DecimalField(decimal_places=2)
        return round(val, 2)
    except (TypeError, ValueError):
        raise ValueError("Price fields must be non-negative numbers or null")


@csrf_exempt
@login_required
@require_http_methods(["PUT", "PATCH", "POST"])
def breed_detail_api(request, breed_id):
    """Protected endpoint to fully/partially update a breed and its prices.

    Expected JSON payload – any subset of:
        breed_name: str
        species: "dog" | "cat" | "other"
        bath_price, bath_trim_price, furminator_price, full_grooming_price: number | "" | null
        notes: str
        custom_prices: [ {"service_id": int, "price": number | "" | null}, ... ]
    """
    try:
        # Determine payload type (JSON vs multipart/form-data)
        if request.content_type and "multipart/form-data" in request.content_type.lower():
            data = request.POST.dict()
        else:
            try:
                data = json.loads(request.body.decode("utf-8")) if request.body else {}
            except json.JSONDecodeError:
                return JsonResponse({"status": "error", "message": "Invalid JSON data"}, status=400)

        grooming_price = get_object_or_404(GroomingPrice, id=breed_id)

        # ----------------------
        # Handle image upload
        # ----------------------
        if request.FILES.get("breed_image"):
            grooming_price.breed_image = request.FILES["breed_image"]

        # ----------------------
        # Update scalar fields
        # ----------------------
        if "breed_name" in data:
            name = str(data["breed_name"]).strip()
            if not name:
                return JsonResponse({"status": "error", "message": "breed_name cannot be empty"}, status=400)
            grooming_price.breed = name

        if "species" in data:
            grooming_price.species = data["species"]

        if "notes" in data:
            grooming_price.notes = data["notes"]

        if "size_range" in data:
            grooming_price.size_range = data["size_range"]

        # Update fur type (comma-separated string)
        if "fur_type" in data:
            grooming_price.fur_type = data["fur_type"]

        for fld in [
            "bath_price",
            "bath_trim_price",
            "furminator_price",
            "full_grooming_price",
        ]:
            if fld in data:
                try:
                    setattr(grooming_price, fld, _clean_decimal(data[fld]))
                except ValueError as exc:
                    return JsonResponse({"status": "error", "message": str(exc)}, status=400)

        # ---------------------------
        # Update custom service prices
        # ---------------------------
        # If coming from multipart the value might be string JSON
        custom_prices = data.get("custom_prices")
        if isinstance(custom_prices, str):
            try:
                custom_prices = json.loads(custom_prices)
            except json.JSONDecodeError:
                custom_prices = None

        if isinstance(custom_prices, list):
            for entry in custom_prices:
                service_id = entry.get("service_id")
                price_val = entry.get("price")
                if service_id is None:
                    continue  # skip malformed entry
                try:
                    service = GroomingService.objects.get(id=service_id)
                except GroomingService.DoesNotExist:
                    continue
                try:
                    cleaned_price = _clean_decimal(price_val)
                except ValueError as exc:
                    return JsonResponse({"status": "error", "message": str(exc)}, status=400)

                ServicePrice.objects.update_or_create(
                    grooming_price=grooming_price,
                    service=service,
                    defaults={"price": cleaned_price},
                )

        grooming_price.save()
        return JsonResponse(
            {
                "status": "success",
                "message": f"Breed '{grooming_price.breed}' updated successfully",
            }
        )

    except Exception as exc:
        return JsonResponse({"status": "error", "message": str(exc)}, status=500)
