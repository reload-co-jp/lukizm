"""主成分分析とクラスタリング。"""

import warnings

import numpy as np
from sklearn.cluster import AgglomerativeClustering, KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import adjusted_rand_score, silhouette_score
from sklearn.mixture import GaussianMixture

from .data import standardize


def pca_stability(matrix, rng, components=3, repeats=200):
    """復元抽出した標本の主成分と、全標本の主成分の方向を比べる。"""
    z, _, _ = standardize(matrix)
    full = PCA().fit(z)
    scores = []
    for _ in range(repeats):
        index = rng.integers(0, len(z), len(z))
        part = PCA(components).fit(z[index])
        cosine = np.abs(part.components_ @ full.components_[:components].T)
        scores.append(np.diag(cosine))
    return full, np.array(scores)


def som_labels(z, k, seed, steps=3000):
    """1次元格子の自己組織化マップ。"""
    rng = np.random.default_rng(seed)
    nodes = z[rng.choice(len(z), k, replace=False)].copy()
    grid = np.arange(k)
    for t in range(steps):
        progress = t / steps
        x = z[rng.integers(len(z))]
        winner = np.argmin(((nodes - x) ** 2).sum(axis=1))
        radius = max(k / 2 * (1 - progress), 0.3)
        influence = np.exp(-((grid - winner) ** 2) / (2 * radius**2))
        nodes += 0.5 * (1 - progress) * influence[:, None] * (x - nodes)
    return np.argmin(((z[:, None] - nodes[None]) ** 2).sum(axis=2), axis=1)


def cluster(z, k, method, seed=0):
    if method == "kmeans":
        return KMeans(k, n_init=20, random_state=seed).fit_predict(z)
    if method == "hierarchical":
        return AgglomerativeClustering(k).fit_predict(z)
    if method == "gmm":
        model = GaussianMixture(
            k, covariance_type="diag", reg_covar=1e-2, n_init=5, random_state=seed
        )
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            return model.fit_predict(z)
    if method == "som":
        return som_labels(z, k, seed)
    raise ValueError(method)


def separation(z, labels):
    return float(silhouette_score(z, labels)) if len(set(labels)) > 1 else None


def kmeans_stability(z, k, rng, repeats=50):
    """復元抽出で学習した2つのモデルが全標本に付けるラベルのARI。"""
    values = []
    for _ in range(repeats):
        labels = []
        for _ in range(2):
            index = rng.integers(0, len(z), len(z))
            model = KMeans(k, n_init=5, random_state=int(rng.integers(1 << 31)))
            labels.append(model.fit(z[index]).predict(z))
        values.append(adjusted_rand_score(*labels))
    return float(np.mean(values))
