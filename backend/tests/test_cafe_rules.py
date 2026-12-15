# Unit tests for the cafe_rules library: this has no FastAPI or database,
# just plain Python functions.
# Worked example: Latte 350 + Large 50 + Oat 40 = 440, two of them = 880.

import pytest

from cafe_rules.rules import OrderRuleError, order_price_cents

LATTE = 350


# Prices

def test_one_large_oat_latte_costs_440():
    assert order_price_cents(LATTE, "large", "oat", [], 1) == 440


def test_two_large_oat_lattes_cost_880():
    assert order_price_cents(LATTE, "large", "oat", [], 2) == 880


def test_extras_are_added():
    # 350 + small 0 + whole 0 + extra shot 50 + vanilla 30
    price = order_price_cents(
        LATTE, "small", "whole", ["extra_shot", "vanilla_syrup"], 1
    )
    assert price == 430


# choice rules: unknown size, milk, or extra is rejected

def test_unknown_size_is_rejected():
    # With pytest.raises, the test passes only if this line raises the error.
    with pytest.raises(OrderRuleError, match="size"):
        order_price_cents(LATTE, "huge", "oat", [], 1)


def test_unknown_milk_is_rejected():
    with pytest.raises(OrderRuleError, match="milk"):
        order_price_cents(LATTE, "large", "goat", [], 1)


def test_unknown_extra_is_rejected():
    with pytest.raises(OrderRuleError, match="extra"):
        order_price_cents(LATTE, "large", "oat", ["gold_flakes"], 1)


# Quantity rules: must be a whole number from 1 to 6

def test_quantity_1_and_6_are_allowed():
    assert order_price_cents(LATTE, "large", "oat", [], 1) == 440
    assert order_price_cents(LATTE, "large", "oat", [], 6) == 2640


def test_quantity_0_is_rejected():
    with pytest.raises(OrderRuleError, match="quantity"):
        order_price_cents(LATTE, "large", "oat", [], 0)


def test_quantity_7_is_rejected():
    with pytest.raises(OrderRuleError, match="quantity"):
        order_price_cents(LATTE, "large", "oat", [], 7)


def test_quantity_must_be_a_whole_number():
    with pytest.raises(OrderRuleError, match="quantity"):
        order_price_cents(LATTE, "large", "oat", [], 2.5)
