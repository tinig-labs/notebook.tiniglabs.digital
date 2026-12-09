# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright 2026 tinig labs. See modal/LICENSE.
"""
Makes the transcription sealing key pair (P-256).

    python modal/gen_seal_key.py

Prints:
  * the private key (PEM): store it ONLY in the Modal secret, as SEAL_PRIVATE_KEY;
  * the public key (raw point, base64): commit it as MODAL_SEAL_PUBLIC_KEY in
    src/lib/constants.ts (or set NEXT_PUBLIC_MODAL_SEAL_PUBLIC_KEY at build time).

Changing the pair: deploy Modal with the new private key and the app with the new public key at
the same time; clips sealed to the old key in the meantime fail and can simply be re-requested.
"""

import base64

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec

priv = ec.generate_private_key(ec.SECP256R1())
pem = priv.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()).decode()
pub = priv.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)

print("SEAL_PRIVATE_KEY (Modal secret only, never commit):\n")
print(pem)
print("MODAL_SEAL_PUBLIC_KEY (commit in src/lib/constants.ts):\n")
print(base64.b64encode(pub).decode())
