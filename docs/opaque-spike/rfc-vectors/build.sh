#!/usr/bin/env bash
set -euo pipefail

VERSION="4.0.1"
CRATE_SHA256="ded22991b43cd15561b62b2e1cf9ace1344a8534eebec96202d5c96a77a6616a"
TAG_COMMIT="75fe4cdddb7946440054da0c8e7cdd73828af3f9"
TEST_FILES="mod full_test full_test_vectors mock_rng parser rfc9807_vectors test_opaque_vectors"
OUT="${OUT:-/out}"

rustc --version
rustup target add wasm32-wasip1 >/dev/null

WORK="$(mktemp -d)"
cd "$WORK"
curl -sSfL -o opaque-ke.crate \
  "https://static.crates.io/crates/opaque-ke/opaque-ke-${VERSION}.crate"
echo "${CRATE_SHA256}  opaque-ke.crate" | sha256sum -c -
tar -xzf opaque-ke.crate
cd "opaque-ke-${VERSION}"

mkdir -p src/tests
for name in $TEST_FILES; do
  curl -sSfL -o "src/tests/${name}.rs" \
    "https://raw.githubusercontent.com/facebook/opaque-ke/${TAG_COMMIT}/src/tests/${name}.rs"
done

perl -0pi -e 's/\[dev-dependencies\.(criterion|cryptoki|rustyline)\]\nversion = "[^"]+"\n\n//g' Cargo.toml
perl -0pi -e 's/\[\[(example|test|bench)\]\].*?(?=\n\[)//gs' Cargo.toml
perl -0pi -e 's/(\[dev-dependencies\.proptest\]\nversion = "[^"]+"\n)/$1default-features = false\nfeatures = ["std"]\n/' Cargo.toml

FEATURES="--features curve25519"
cargo test --lib --release $FEATURES tests::test_opaque_vectors

build_wasi() {
  local target_dir="$1" output="$2"
  cargo test --lib --release $FEATURES --target wasm32-wasip1 \
    --target-dir "$target_dir" --no-run
  cp "$(ls "$target_dir"/wasm32-wasip1/release/build/opaque-ke/*/out/opaque_ke-*.wasm | head -1)" "$output"
}

mkdir -p "$OUT"
build_wasi target-real "$OUT/opaque-ke-${VERSION}-vectors.wasm"

grep -q "export_key: 1ef15b4fa99e" src/tests/rfc9807_vectors.rs
sed -i '0,/export_key: 1ef15b4fa99e/s//export_key: 1ef15b4ea99e/' src/tests/rfc9807_vectors.rs
build_wasi target-mutated "$OUT/opaque-ke-${VERSION}-mutated-control.wasm"

sha256sum "$OUT"/*.wasm
