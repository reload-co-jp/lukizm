"""特徴量つきBradley-Terryモデル。

lib/analysis/preference.ts と同じ定義: P(左 > 右) = σ(w・(x左 − x右))、
w の事前分布は N(0, PRIOR_SD²)、不確実性はラプラス近似。
"""

import numpy as np
from scipy.special import expit
from sklearn.metrics import roc_auc_score

PRIOR_SD = 0.5


def fit(differences, outcomes, prior_sd=PRIOR_SD, iterations=50):
    x = np.asarray(differences, dtype=float)
    y = np.asarray(outcomes, dtype=float)
    dims = x.shape[1]
    precision = np.eye(dims) / prior_sd**2
    w = np.zeros(dims)
    for _ in range(iterations):
        p = expit(x @ w)
        gradient = x.T @ (y - p) - precision @ w
        hessian = (x * (p * (1 - p))[:, None]).T @ x + precision
        step = np.linalg.solve(hessian, gradient)
        w += step
        if np.abs(step).max() < 1e-9:
            break
    p = expit(x @ w)
    hessian = (x * (p * (1 - p))[:, None]).T @ x + precision
    return w, np.linalg.inv(hessian)


def choose_pair(z, w, covariance, rng, adaptive, candidates=40):
    pairs = [rng.choice(len(z), 2, replace=False) for _ in range(candidates)]
    if not adaptive:
        return pairs[0]
    d = np.array([z[a] - z[b] for a, b in pairs])
    p = expit(d @ w)
    information = p * (1 - p) * np.einsum("ij,jk,ik->i", d, covariance, d)
    return pairs[int(np.argmax(information))]


def simulate(z, true_w, rng, counts, adaptive, warmup=10):
    """学習用と評価用で人物を分け、回答数ごとのAUCを返す。"""
    order = rng.permutation(len(z))
    split = int(len(z) * 0.6)
    train, test = z[order[:split]], z[order[split:]]
    a, b = rng.integers(0, len(test), (2, 400))
    keep = a != b
    test_d = test[a[keep]] - test[b[keep]]
    test_y = rng.random(len(test_d)) < expit(test_d @ true_w)

    x, y, result = [], [], []
    w, covariance = np.zeros(z.shape[1]), np.eye(z.shape[1]) * PRIOR_SD**2
    for n in range(1, max(counts) + 1):
        use_adaptive = adaptive and n > warmup
        i, j = choose_pair(train, w, covariance, rng, use_adaptive)
        d = train[i] - train[j]
        x.append(d)
        y.append(rng.random() < expit(d @ true_w))
        if adaptive or n in counts:
            w, covariance = fit(x, y)
        if n in counts:
            result.append(roc_auc_score(test_y, test_d @ w))
    return result
