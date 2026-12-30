"""Translate only text in the current public indexes, in memory, on this device."""

import hashlib
import platform
import re
import threading
import time
from collections import OrderedDict
from typing import Callable

if __package__:
    from .terms import STREET, expand_numbers, prompt, template
    from .setup_translation import FILES, MODEL, REVISION, verified
else:
    from terms import STREET, expand_numbers, prompt, template
    from setup_translation import FILES, MODEL, REVISION, verified

TARGETS = {"en", "ko"}
NUMBERS = re.compile(r"[+−-]?\d+(?:[.,:]\d+)*")
LIMIT = 6


def validated(source: str, result: str, target: str) -> str | None:
    """Reject observable losses of identifiers, polarity and uncertainty."""
    if not result or len(result) > min(1100, len(source) * 4 + 30):
        return None
    if re.search(r"[<>\x00-\x1f\u202a-\u202e\u2066-\u2069]", result):
        return None
    if target == "ko" and not re.search("[가-힣]", result):
        return None
    if target == "en" and (not re.search("[a-zA-Z]", result) or source.casefold() == result.casefold()):
        return None
    if re.search(r"(.{5,}?)\1\1", result):
        return None

    def numbers(value: str) -> list[str]:
        return sorted(number.replace("−", "-").replace(",", ".") for number in NUMBERS.findall(value))

    if numbers(source) != numbers(result) or any(place not in result for place in STREET.findall(source)):
        return None
    negative = "없|아니|않|못|무혐의|안 돼|금지"
    if re.search(r"\bohne (?:eine[nr]? )?(?:Führerschein|Fahrerlaubnis)\b", source, re.I):
        negative += "|무면허"
    markers = [
        (r"\b(?:nicht|kein\w*|ohne|nie|weder)\b", r"\b(?:no|not|never|without|neither|none)\b|n't", negative),
        (r"\b(?:mutmaßlich\w*|verdacht\w*|vermutlich|offenbar|soll(?:en)?\b[^.!?]*\b(?:haben|sein))\b",
         r"alleg|suspect|suspici|apparent|presum|reportedly|believed", "의심|추정|혐의|알려|보이|보인|용의"),
    ]
    for de, en, ko in markers:
        if re.search(de, source, re.I) and not re.search(en if target == "en" else ko, result, re.I):
            return None
    return result


class LocalModel:
    """Load one verified GGUF on first use. No network activity at inference."""

    def __init__(self) -> None:
        filename, digest = next(iter(FILES.items()))
        path = MODEL / filename
        if not verified(path, digest):
            raise OSError("Translation data missing or invalid")
        from llama_cpp import Llama
        metal = platform.system() == "Darwin" and platform.machine() == "arm64"
        self.model = Llama(model_path=str(path), n_ctx=1024, n_batch=256, n_threads=3,
                           n_gpu_layers=-1 if metal else 0, seed=701, verbose=False)

    def convert(self, source: str, language: str) -> str | None:
        if re.search(r"[<>｜]", source):
            return None
        text = expand_numbers(source)
        literal = template(text, language)
        if literal is not None:
            return validated(text, literal, language)
        message = prompt(text, language)
        if len(self.model.tokenize(message.encode())) > 685:
            return None
        output = self.model.create_chat_completion(messages=[{"role": "user", "content": message}],
                                                   temperature=0, repeat_penalty=1.05, max_tokens=295)
        first = output["choices"][0]
        if first["finish_reason"] != "stop":
            return None
        result = " ".join((first["message"]["content"] or "").split()).rstrip(",")
        return validated(text, result, language)

    def __call__(self, texts: list[str], language: str) -> list[str | None]:
        return [self.convert(text, language) for text in texts]


class Catalog:
    """A content ID covers a complete field, even when a publisher reuses a URL."""

    def __init__(self, factory: Callable = LocalModel) -> None:
        self.lock = threading.Lock()
        self.worker = threading.Lock()
        self.index: dict[str, tuple[float, dict[str, str]]] = {}
        self.cache: OrderedDict[tuple[str, str], str | None] = OrderedDict()
        self.factory = factory
        self.translate = None
        self.unavailable_until = 0.0

    @staticmethod
    def add(entries: dict[str, str], value: str) -> str | None:
        if not isinstance(value, str) or not value.strip() or len(value) > 600:
            return None
        text = value.strip()
        key = hashlib.sha256((REVISION + "\n" + text).encode()).hexdigest()
        entries[key] = text
        return key

    def _active(self) -> dict[str, str]:
        now = time.time()
        self.index = {k: v for k, v in self.index.items() if 0 <= now - v[0] < 900}
        return {key: value for _, texts in self.index.values() for key, value in texts.items()}

    def replace(self, name: str, entries: dict[str, str]) -> None:
        with self.lock:
            self.index[name] = (time.time(), dict(entries))
            current = self._active()
            for item in list(self.cache):
                if item[1] not in current:
                    del self.cache[item]

    def read(self, language: str, ids: list[str]) -> dict[str, str | None]:
        """Coalesce requests from tabs. Never block a feed update on inference."""
        if (not isinstance(language, str) or language not in TARGETS or not isinstance(ids, list)
                or not 1 <= len(ids) <= LIMIT or any(not isinstance(i, str)
                or not re.fullmatch("[0-9a-f]{64}", i) for i in ids)):
            raise ValueError("Invalid translation request")
        if not self.worker.acquire(timeout=6):
            raise TimeoutError("Busy")
        try:
            with self.lock:
                current = self._active()
                ids = [key for key in dict.fromkeys(ids) if key in current]
                todo = [key for key in ids if (language, key) not in self.cache]
            ready: dict[str, str | None] = {}
            pending = []
            for key in todo:
                text = expand_numbers(current[key])
                phrase = template(text, language)
                if phrase:
                    ready[key] = validated(text, phrase, language)
                else:
                    pending.append(key)
            if pending and time.monotonic() >= self.unavailable_until:
                try:
                    if self.translate is None:
                        self.translate = self.factory()
                    results = self.translate([current[key] for key in pending], language)
                    ready.update(zip(pending, results, strict=True))
                except (ImportError, OSError, RuntimeError, ValueError, TypeError):
                    # Keep template results available on installations without a
                    # model. Missing keys remain retryable after a failed load.
                    self.unavailable_until = time.monotonic() + 60
            with self.lock:
                current = self._active()
                for key, result in ready.items():
                    if key in current:
                        self.cache[language, key] = result
                output = {key: self.cache[language, key] for key in ids
                          if key in current and (language, key) in self.cache}
                while len(self.cache) > 512:
                    self.cache.popitem(last=False)
                return output
        finally:
            self.worker.release()
