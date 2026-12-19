from pathlib import Path
from threading import RLock


class DatasetStore:
    def __init__(self):
        self._items = {}
        self._lock = RLock()

    def put(self, dataset_id, frame, filename):
        with self._lock:
            self._items[dataset_id] = {"frame": frame, "filename": filename, "cleaned": None}

    def get(self, dataset_id):
        with self._lock:
            return self._items.get(dataset_id)

    def set_cleaned(self, dataset_id, frame):
        with self._lock:
            if dataset_id not in self._items:
                return False
            self._items[dataset_id]["cleaned"] = frame
            return True


store = DatasetStore()


def safe_filename(filename):
    return Path(filename).name
