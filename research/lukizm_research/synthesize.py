"""合成人物データセットを生成する。

実在の人物の計測値は一切使わない。基準値と尺度は data/master/features.json の
設計値で、特徴量間の相関は LATENT で人工的に与えている。したがって、この
データの分析結果は手順の確認にしか使えない。
"""

import numpy as np

from .data import DATA, PEOPLE, read, write

SEED = 20261222
PERSON_COUNT = 60
MULTI_IMAGE_COUNT = 20
VERSION = "synthetic-0.1.0"
MODEL = "synthetic-generator-0.1.0"
CREATED = "2026-12-22T00:00:00Z"
LIMIT = 2.2
IMAGE_NOISE = 0.3
MIN_LIP_GAP = 0.025
NASION = 0.2826

# 潜在因子ごとの負荷量。値は設計値で、実在集団の相関ではない。
FACE_LATENT = [
    {"faceAspect": 0.7, "jawRatio": -0.4, "noseLength": 0.5, "chinHeight": 0.4},
    {"jawRatio": 0.6, "jawAngle": -0.7, "browHeight": -0.4, "browTilt": 0.4},
    {"eyeOpenness": 0.6, "eyeWidth": 0.5, "lipThickness": 0.4, "noseWidth": 0.3},
]
BODY_LATENT = [
    {
        "bustToHeight": 0.85,
        "waistToHeight": 0.88,
        "highHipToHeight": 0.88,
        "hipToHeight": 0.8,
        "shoulderToHeight": 0.3,
    },
    {
        "shoulderToHeight": 0.7,
        "bustToHeight": 0.3,
        "hipToHeight": -0.35,
        "highHipToHeight": -0.2,
    },
]


def correlated(rng, ids, latent):
    z = np.zeros(len(ids))
    shared = np.zeros(len(ids))
    for loadings in latent:
        factor = rng.standard_normal()
        for i, name in enumerate(ids):
            weight = loadings.get(name, 0.0)
            z[i] += weight * factor
            shared[i] += weight**2
    return z + np.sqrt(np.clip(1 - shared, 0.05, None)) * rng.standard_normal(len(ids))


def face_is_drawable(values):
    lip = values["lipThickness"] * values["mouthWidth"] / values["faceAspect"]
    gap = (1 - values["chinHeight"]) - lip - (NASION + values["noseLength"])
    return gap >= MIN_LIP_GAP


def body_is_plausible(values):
    return values["waistToHeight"] <= min(
        values["highHipToHeight"], values["bustToHeight"] + 0.02
    ) and values["highHipToHeight"] <= values["hipToHeight"] + 0.01


def to_values(z, features):
    return {
        f["id"]: round(float(f["reference"] + f["scale"] * value), 4)
        for f, value in zip(features, z, strict=True)
    }


def sample(rng, features, latent, valid):
    ids = [f["id"] for f in features]
    while True:
        z = correlated(rng, ids, latent)
        if np.abs(z).max() <= LIMIT and valid(to_values(z, features)):
            return z


def observe(rng, z, features, valid):
    while True:
        noisy = z + rng.normal(0, IMAGE_NOISE, len(z))
        values = to_values(noisy, features)
        if valid(values):
            return values


def average(records):
    return {
        key: round(float(np.mean([r[key] for r in records])), 4) for key in records[0]
    }


def build():
    rng = np.random.default_rng(SEED)
    master = read(DATA / "master" / "features.json")
    persons, images, features = [], [], []

    def add_feature(person_id, image_id, kind, values):
        features.append(
            {
                "personId": person_id,
                "imageId": image_id,
                "featureType": kind,
                "featureValues": values,
                "method": "synthetic",
                "modelVersion": MODEL,
                "featureVersion": master["version"],
                "confidence": None,
                "createdAt": CREATED,
            }
        )

    for n in range(1, PERSON_COUNT + 1):
        pid = f"syn-{n:03d}"
        persons.append(
            {
                "personId": pid,
                "kind": "synthetic",
                "name": f"合成モデル {n:03d}",
                "occupation": None,
                "description": "乱数から生成した架空の造形。実在の人物ではない。",
                "genderCategory": None,
                "externalReferences": [],
                "createdAt": CREATED,
                "updatedAt": CREATED,
            }
        )
        face_z = sample(rng, master["face"], FACE_LATENT, face_is_drawable)
        body_z = sample(rng, master["body"], BODY_LATENT, body_is_plausible)
        face_count = (2 + n % 2) if n <= MULTI_IMAGE_COUNT else 1
        kinds = [("face", i + 1) for i in range(face_count)]
        kinds += [("body", 1), ("full", 1)]
        observed = {"face": [], "body": []}
        for image_type, index in kinds:
            iid = f"{pid}-{image_type}-{index}"
            images.append(
                {
                    "imageId": iid,
                    "personId": pid,
                    "imagePath": None,
                    "imageSource": "Lukizmが特徴量から描画した図",
                    "sourceUrl": None,
                    "license": "自作図",
                    "attribution": "Lukizm",
                    "permissionStatus": "not-required",
                    "imageType": image_type,
                    "cameraAngle": "frontal",
                    "expression": "neutral",
                    "quality": "synthetic",
                    "featureExtractionStatus": "done",
                    "featureVersion": master["version"],
                }
            )
            if image_type in ("face", "full"):
                values = observe(rng, face_z, master["face"], face_is_drawable)
                observed["face"].append(values)
                add_feature(pid, iid, "face", values)
            if image_type in ("body", "full"):
                values = observe(rng, body_z, master["body"], body_is_plausible)
                observed["body"].append(values)
                add_feature(pid, iid, "body", values)
        for kind in ("face", "body"):
            add_feature(pid, None, kind, average(observed[kind]))

    return {
        "datasetVersion": VERSION,
        "kind": "synthetic",
        "note": "実在の人物・集団を表さない合成データ。",
        "seed": SEED,
        "persons": persons,
        "images": images,
        "features": features,
    }


if __name__ == "__main__":
    write(PEOPLE, build())
