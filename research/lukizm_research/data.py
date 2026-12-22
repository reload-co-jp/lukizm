"""マスターデータと人物データの読み込み。"""

import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
PEOPLE = DATA / "people" / "synthetic.json"


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def write(path, value):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False)
    path.write_text(text + "\n", encoding="utf-8")


def feature_matrix(dataset, feature_type, ids, level="person"):
    """特徴量行列と人物IDを返す。level は "person" または "image"。"""
    rows, people = [], []
    for record in dataset["features"]:
        if record["featureType"] != feature_type:
            continue
        if (record["imageId"] is None) != (level == "person"):
            continue
        rows.append([record["featureValues"][i] for i in ids])
        people.append(record["personId"])
    return np.array(rows, dtype=float), np.array(people)


def standardize(matrix):
    mean = matrix.mean(axis=0)
    scale = matrix.std(axis=0, ddof=1)
    return (matrix - mean) / scale, mean, scale
