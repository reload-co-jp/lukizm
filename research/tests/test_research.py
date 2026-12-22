import numpy as np
import pytest

from lukizm_research.data import PEOPLE, read
from lukizm_research.preference import fit
from lukizm_research.reliability import fleiss_kappa, icc_oneway
from lukizm_research.synthesize import build


def test_fleiss_kappa_matches_published_example():
    # Fleiss (1971) の例としてよく引用される表。κ = 0.210
    counts = [
        [0, 0, 0, 0, 14],
        [0, 2, 6, 4, 2],
        [0, 0, 3, 5, 6],
        [0, 3, 9, 2, 0],
        [2, 2, 8, 1, 1],
        [7, 7, 0, 0, 0],
        [3, 2, 6, 3, 0],
        [2, 5, 3, 2, 2],
        [6, 5, 2, 1, 0],
        [0, 2, 2, 3, 7],
    ]
    assert fleiss_kappa(counts) == pytest.approx(0.210, abs=0.001)


def test_fleiss_kappa_rejects_uneven_raters():
    with pytest.raises(ValueError):
        fleiss_kappa([[1, 1], [2, 1]])


def test_icc_is_one_without_measurement_error():
    assert icc_oneway([[1, 1], [2, 2], [3, 3, 3]]) == pytest.approx(1)


def test_icc_recovers_known_variance_ratio():
    rng = np.random.default_rng(0)
    truth = rng.normal(0, 1, 3000)
    groups = truth[:, None] + rng.normal(0, 0.5, (3000, 2))
    assert icc_oneway(groups) == pytest.approx(0.8, abs=0.02)


def test_preference_model_recovers_direction():
    rng = np.random.default_rng(0)
    w = np.array([1.0, -0.5, 0.0])
    x = rng.normal(size=(3000, 3))
    y = rng.random(3000) < 1 / (1 + np.exp(-x @ w))
    estimate, covariance = fit(x, y)
    assert estimate == pytest.approx(w, abs=0.15)
    assert np.all(np.diag(covariance) > 0)


def test_dataset_is_reproducible():
    assert build() == read(PEOPLE)
