"""研究パイプライン。data/ を読み、モデルと検証結果を書き出す。

    python -m lukizm_research.synthesize   # 合成データの再生成
    python -m lukizm_research.pipeline     # 分析の再実行
"""

import numpy as np
from sklearn.cluster import KMeans

from .data import DATA, PEOPLE, feature_matrix, read, standardize, write
from .preference import simulate
from .reliability import icc_oneway
from .shape import cluster, kmeans_stability, pca_stability, separation

SEED = 7
CREATED = "2026-12-22"
METHODS = ["kmeans", "hierarchical", "gmm", "som"]
CLUSTER_MODEL = "lk-face-cluster-0.1.0"
SYNTHETIC_LIMIT = (
    "合成データによる手順確認。実在の人物・集団について何も示さず、仮説の支持・不支持の根拠にならない。"
)


def percentile_interval(values, axis=0):
    low, high = np.percentile(values, [2.5, 97.5], axis=axis)
    return np.round(low, 4).tolist(), np.round(high, 4).tolist()


def result(experiment, metric, value, n, interval=None, limitations=SYNTHETIC_LIMIT):
    return {
        "resultId": f"{experiment}-{metric}",
        "experimentId": experiment,
        "metric": metric,
        "metricValue": round(float(value), 4),
        "sampleCount": int(n),
        "confidenceInterval": interval,
        "limitations": limitations,
        "createdAt": CREATED,
    }


def cluster_model(z, mean, scale, ids, k, dataset, features):
    """重心から最も離れた2特徴量で各クラスターを説明する。"""
    model = KMeans(k, n_init=20, random_state=SEED).fit(z)
    labels = {f["id"]: f for f in features}
    order = np.argsort(-np.bincount(model.labels_))
    clusters = []
    for rank, index in enumerate(order, 1):
        center = model.cluster_centers_[index]
        top = np.argsort(-np.abs(center))[:3]
        traits = [
            labels[ids[i]]["highLabel" if center[i] > 0 else "lowLabel"] for i in top
        ]
        clusters.append(
            {
                "id": f"lk-f{rank}",
                "name": f"LK-F{rank}",
                "nameJa": f"クラスター{rank}",
                "description": f"他のクラスターと比べた傾向: {'、'.join(traits)}。",
                "size": int((model.labels_ == index).sum()),
                "center": {i: round(float(v), 4) for i, v in zip(ids, center)},
            }
        )
    return {
        "modelVersion": CLUSTER_MODEL,
        "datasetVersion": dataset["datasetVersion"],
        "method": "kmeans",
        "k": k,
        "status": "provisional",
        "mean": {i: round(float(v), 6) for i, v in zip(ids, mean)},
        "scale": {i: round(float(v), 6) for i, v in zip(ids, scale)},
        "clusters": clusters,
    }


def run():
    rng = np.random.default_rng(SEED)
    dataset = read(PEOPLE)
    master = read(DATA / "master" / "features.json")
    ids = [f["id"] for f in master["face"]]
    names = {f["id"]: f["name"] for f in master["face"]}
    faces, _ = feature_matrix(dataset, "face", ids)
    z, mean, scale = standardize(faces)
    n = len(z)
    results, series = [], {}

    pca, stability = pca_stability(faces, rng)
    ratio = pca.explained_variance_ratio_
    low, high = percentile_interval(stability)
    for i in range(3):
        results.append(
            result("SIM-01", f"pc{i + 1}-stability", stability[:, i].mean(), n, [low[i], high[i]])
        )
    results.append(result("SIM-01", "variance-top3", ratio[:3].sum(), n))
    series["pcaVariance"] = [
        {
            "component": i + 1,
            "ratio": round(float(ratio[i]), 4),
            "loadings": [
                {"feature": names[ids[j]], "value": round(float(pca.components_[i, j]), 3)}
                for j in np.argsort(-np.abs(pca.components_[i]))[:4]
            ],
        }
        for i in range(8)
    ]

    rows = []
    for k in range(2, 9):
        row = {"k": k, "stability": round(kmeans_stability(z, k, rng), 4)}
        for method in METHODS:
            value = separation(z, cluster(z, k, method, SEED))
            row[method] = None if value is None else round(value, 4)
        rows.append(row)
    series["clustering"] = rows
    best = max(rows, key=lambda r: r["kmeans"])
    results.append(result("SIM-02", "best-silhouette", best["kmeans"], n))
    results.append(result("SIM-02", "best-k", best["k"], n))
    results.append(result("SIM-02", "stability-at-best-k", best["stability"], n))

    observed, people = feature_matrix(dataset, "face", ids, level="image")
    repeated = [p for p in dict.fromkeys(people) if (people == p).sum() >= 2]
    icc = []
    for j, name in enumerate(ids):
        groups = [observed[people == p, j] for p in repeated]
        draws = [
            icc_oneway([groups[i] for i in rng.integers(0, len(groups), len(groups))])
            for _ in range(200)
        ]
        lo, hi = percentile_interval(draws)
        value = round(icc_oneway(groups), 4)
        icc.append({"feature": names[name], "icc": value, "low": lo, "high": hi})
    series["icc"] = icc
    results.append(
        result("SIM-03", "icc-median", np.median([r["icc"] for r in icc]), len(repeated))
    )

    counts = [10, 20, 30, 40, 50]
    curves = {}
    for name, adaptive in (("random", False), ("adaptive", True)):
        runs = []
        for respondent in range(40):
            local = np.random.default_rng([SEED, respondent])
            true_w = local.normal(0, 0.5, len(ids))
            runs.append(simulate(z, true_w, local, counts, adaptive))
        curves[name] = np.array(runs)
    series["preference"] = []
    for i, count in enumerate(counts):
        row = {"count": count}
        for name, runs in curves.items():
            row[name] = round(float(runs[:, i].mean()), 4)
            error = 1.96 * runs[:, i].std(ddof=1) / np.sqrt(len(runs))
            row[f"{name}Error"] = round(float(error), 4)
        series["preference"].append(row)
        if count in (30, 50):
            for name in curves:
                half = row[f"{name}Error"]
                interval = [round(row[name] - half, 4), round(row[name] + half, 4)]
                results.append(
                    result("SIM-04", f"auc-{name}-{count}", row[name], 40, interval)
                )

    write(
        DATA / "models" / "face-clusters.json",
        cluster_model(z, mean, scale, ids, best["k"], dataset, master["face"]),
    )
    write(
        DATA / "research" / "results.json",
        {
            "datasetVersion": dataset["datasetVersion"],
            "pipelineVersion": "pipeline-0.1.0",
            "seed": SEED,
            "results": results,
            "series": series,
        },
    )


if __name__ == "__main__":
    run()
