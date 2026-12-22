"""評価者間一致度と計測再現性。"""

import numpy as np


def fleiss_kappa(counts):
    """counts[i, j] = 対象 i をカテゴリー j と判定した評価者数。"""
    counts = np.asarray(counts, dtype=float)
    raters = counts.sum(axis=1)
    if not np.allclose(raters, raters[0]) or raters[0] < 2:
        raise ValueError("すべての対象で評価者数が同じ(2人以上)である必要があります")
    n = raters[0]
    observed = ((counts**2).sum(axis=1) - n) / (n * (n - 1))
    expected = ((counts.sum(axis=0) / counts.sum()) ** 2).sum()
    if np.isclose(expected, 1):
        return float("nan")
    return float((observed.mean() - expected) / (1 - expected))


def icc_oneway(groups):
    """反復数が異なる場合にも使える一元配置変量モデルの ICC(1,1)。"""
    groups = [np.asarray(g, dtype=float) for g in groups if len(g) >= 2]
    k = len(groups)
    if k < 2:
        raise ValueError("2回以上計測した対象が2つ以上必要です")
    sizes = np.array([len(g) for g in groups])
    total = sizes.sum()
    grand = np.concatenate(groups).mean()
    between = sum(len(g) * (g.mean() - grand) ** 2 for g in groups) / (k - 1)
    within = sum(((g - g.mean()) ** 2).sum() for g in groups) / (total - k)
    n0 = (total - (sizes**2).sum() / total) / (k - 1)
    denominator = between + (n0 - 1) * within
    return float((between - within) / denominator) if denominator else float("nan")
