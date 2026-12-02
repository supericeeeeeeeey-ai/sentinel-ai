from __future__ import annotations

import os
import tempfile
from pathlib import Path

TEST_DB_DIR = Path(tempfile.mkdtemp(prefix="sentinel-tests-"))
os.environ["SENTINEL_DATABASE_URL"] = f"sqlite:///{(TEST_DB_DIR / 'sentinel-test.db').as_posix()}"
