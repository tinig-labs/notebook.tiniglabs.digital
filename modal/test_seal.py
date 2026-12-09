# SPDX-License-Identifier: AGPL-3.0-or-later
"""The worker opens what src/lib/crypto/e2ee.ts sealed. Run: python -m pytest modal/test_seal.py
(tests/e2ee.test.ts checks the other direction with the same vector)."""

import base64
import json
from pathlib import Path

import pytest

from notebook_phonemes import EPH_PUB_RE, open_request, seal_response

V = json.loads((Path(__file__).parent.parent / "tests/fixtures/ipa-seal-vector.json").read_text(encoding="utf-8"))


def test_opens_browser_seal():
    wav, resp_key = open_request(V["testOnlyModalPrivateKeyPem"], V["ephPub"], V["recordingId"], base64.b64decode(V["sealedRequest"]))
    assert wav == base64.b64decode(V["wav"])
    assert base64.b64encode(resp_key).decode() == V["respKey"]


def test_bound_to_recording():
    with pytest.raises(Exception):
        open_request(V["testOnlyModalPrivateKeyPem"], V["ephPub"], "rec_someone_else", base64.b64decode(V["sealedRequest"]))


def test_reply_round_trip():
    _, resp_key = open_request(V["testOnlyModalPrivateKeyPem"], V["ephPub"], V["recordingId"], base64.b64decode(V["sealedRequest"]))
    sealed = base64.b64decode(seal_response(resp_key, V["recordingId"], V["reply"]))
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM

    assert json.loads(AESGCM(resp_key).decrypt(sealed[:12], sealed[12:], f"ipa-resp:{V['recordingId']}".encode())) == V["reply"]


def test_header_check_accepts_browser_key():
    assert EPH_PUB_RE.fullmatch(V["ephPub"])
    assert not EPH_PUB_RE.fullmatch("A" * 86 + "==")


def test_loads_key_pasted_without_pem_headers():
    from notebook_phonemes import _load_seal_key

    pem = V["testOnlyModalPrivateKeyPem"]
    body = " ".join(l for l in pem.strip().splitlines() if not l.startswith("-----"))
    a = _load_seal_key(pem).private_numbers().private_value
    assert _load_seal_key(body).private_numbers().private_value == a
    assert _load_seal_key(pem.replace("\n", "\n")).private_numbers().private_value == a
