"""Tests for synthetic dataset schema and ordering invariants."""

from ml.datasets.generator import generate_synthetic_supply_chain_dataset
from ml.datasets.schema import validate_dataset_schema


def test_generated_dataset_matches_required_schema():
    df = generate_synthetic_supply_chain_dataset(n_records=80, seed=11)
    assert validate_dataset_schema(df) == []
    assert df["disrupted"].isin([0, 1]).all()
    assert (df["delay_days"] >= 0).all()
