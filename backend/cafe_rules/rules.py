# The cafe's order rules: check each choice, then add up the price.
# Prices are whole cents (350 = EUR 3.50)
# Limitation: option prices live in this file, not in the database, so
# changing one means a code change and a redeploy.

SIZE_PRICES = {"small": 0, "medium": 30, "large": 50}
MILK_PRICES = {"whole": 0, "skimmed": 0, "oat": 40, "soya": 40}
EXTRA_PRICES = {"extra_shot": 50, "vanilla_syrup": 30, "caramel_syrup": 30}
MAX_QUANTITY = 6


class OrderRuleError(ValueError):
    """Raised when an order breaks one of the cafe's rules."""


def order_price_cents(base_price_cents, size, milk, extras, quantity):
    """Check the order, then return its total price in cents."""
    # Check every choice
    if size not in SIZE_PRICES:
        raise OrderRuleError(f"Unknown size: {size}")
    if milk not in MILK_PRICES:
        raise OrderRuleError(f"Unknown milk: {milk}")
    for extra in extras:
        if extra not in EXTRA_PRICES:
            raise OrderRuleError(f"Unknown extra: {extra}")
    if not isinstance(quantity, int) or not 1 <= quantity <= MAX_QUANTITY:
        raise OrderRuleError(
            f"The quantity must be a whole number from 1 to {MAX_QUANTITY}"
        )

    # Add up the price of one drink, then times by the quantity
    one_drink = base_price_cents + SIZE_PRICES[size] + MILK_PRICES[milk]
    for extra in extras:
        one_drink += EXTRA_PRICES[extra]
    return one_drink * quantity
