import pandas as pd
from sklearn.ensemble import RandomForestClassifier
import joblib
import os
import sys
import json

MODEL_PATH = os.path.join(os.path.dirname(__file__), 'rf_model.joblib')


def train_and_save(csv_path: str = None):
    """Train a RandomForest model from CSV and save it to MODEL_PATH."""
    if csv_path is None:
        # Default to repo-level data/survey_responses.csv
        csv_path = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', 'data', 'survey_responses.csv'))
    df = pd.read_csv(csv_path)
    X = df.drop('risk_label', axis=1)
    y = df['risk_label']

    clf = RandomForestClassifier(n_estimators=100, random_state=42)
    clf.fit(X, y)

    joblib.dump(clf, MODEL_PATH)


def load_model():
    """Load a previously saved RandomForest model or return None."""
    try:
        if not os.path.exists(MODEL_PATH):
            return None
        model = joblib.load(MODEL_PATH)
        if isinstance(model, RandomForestClassifier):
            return model
        return None
    except Exception:
        return None


def predict_responses(model, responses: dict):
    """Predict the risk label given a model and response dict."""
    df = pd.DataFrame([responses])
    if model is None or not hasattr(model, 'predict'):
        raise ValueError("Invalid model object or model not loaded correctly")
    prediction = model.predict(df)
    return prediction[0]


if __name__ == '__main__':
    """
    CLI behavior:
    - If called with one JSON argument (survey responses), output ONLY the predicted label.
    - If called with no args, train the model (silent) and exit.
    """
    try:
        if len(sys.argv) == 1:
            # Train mode (no console noise expected by the Node server)
            train_and_save()
            sys.exit(0)

        # Predict mode
        input_json = sys.argv[1]
        responses = json.loads(input_json)

        model = load_model()
        if model is None:
            # Attempt to train then load again
            train_and_save()
            model = load_model()
            if model is None:
                print("error")
                sys.exit(1)

        label = predict_responses(model, responses)
        # Print ONLY the label, as server.js expects output[0] to be the label string
        print(str(label))
    except Exception:
        # Print a minimal error token so the caller can handle it
        print("error")
        sys.exit(1)
