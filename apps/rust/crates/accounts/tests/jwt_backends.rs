//! jsonwebtoken needs a crypto backend chosen at build time (10.x: `rust_crypto`). Without one every
//! sign/verify fails at run time, so each algorithm the server uses is exercised here: HS256 (access
//! tokens, covered in credentials.rs), ES256 (APNs provider tokens, api/src/card.rs) and RS256
//! verified from a JWK (Google / Apple sign-in, accounts/src/providers.rs).
use jsonwebtoken::{Algorithm, DecodingKey, EncodingKey, Header, Validation, jwk::Jwk};
use serde_json::{Value, json};

/// Keys made for this run only with the openssl CLI (nothing private is kept in the repo).
struct Keys {
    ec_private: Vec<u8>,
    ec_public: Vec<u8>,
    rsa_private: Vec<u8>,
    /// The RSA modulus, base64url without padding, as a JWK carries it.
    rsa_n: String,
}

fn openssl(args: &[&str], input: Option<&[u8]>) -> Vec<u8> {
    use std::io::Write as _;
    use std::process::{Command, Stdio};
    let mut child = Command::new("openssl")
        .args(args)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .expect("openssl on PATH");
    if let Some(bytes) = input {
        child
            .stdin
            .take()
            .expect("stdin")
            .write_all(bytes)
            .expect("write");
    }
    drop(child.stdin.take());
    let out = child.wait_with_output().expect("openssl ran");
    assert!(out.status.success(), "openssl {args:?}");
    out.stdout
}

fn keys() -> Keys {
    let ec = openssl(
        &["ecparam", "-name", "prime256v1", "-genkey", "-noout"],
        None,
    );
    let ec_private = openssl(&["pkcs8", "-topk8", "-nocrypt"], Some(&ec));
    let ec_public = openssl(&["ec", "-pubout"], Some(&ec_private));
    let rsa_private = openssl(
        &[
            "genpkey",
            "-algorithm",
            "RSA",
            "-pkeyopt",
            "rsa_keygen_bits:2048",
        ],
        None,
    );
    let modulus = String::from_utf8(openssl(&["rsa", "-noout", "-modulus"], Some(&rsa_private)))
        .expect("utf8");
    let hex = modulus.trim().trim_start_matches("Modulus=");
    let bytes: Vec<u8> = (0..hex.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&hex[i..i + 2], 16).expect("hex"))
        .collect();
    use base64::Engine as _;
    let rsa_n = base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(bytes);
    Keys {
        ec_private,
        ec_public,
        rsa_private,
        rsa_n,
    }
}

fn claims() -> Value {
    json!({"iss": "test", "aud": "app", "sub": "u1", "exp": 4_000_000_000_i64})
}

#[test]
fn es256_signs_like_apns() {
    let k = keys();
    let mut header = Header::new(Algorithm::ES256);
    header.kid = Some("KEY1".into());
    let key = EncodingKey::from_ec_pem(&k.ec_private).expect("EC key");
    let token = jsonwebtoken::encode(&header, &claims(), &key).expect("ES256 signs");
    let mut v = Validation::new(Algorithm::ES256);
    v.set_audience(&["app"]);
    let decoded = jsonwebtoken::decode::<Value>(
        &token,
        &DecodingKey::from_ec_pem(&k.ec_public).expect("EC public"),
        &v,
    );
    assert_eq!(decoded.expect("ES256 verifies").claims["sub"], "u1");
}

#[test]
fn rs256_verifies_from_a_jwk_like_google_and_apple() {
    let k = keys();
    let mut header = Header::new(Algorithm::RS256);
    header.kid = Some("k1".into());
    let token = jsonwebtoken::encode(
        &header,
        &claims(),
        &EncodingKey::from_rsa_pem(&k.rsa_private).expect("RSA key"),
    )
    .expect("RS256 signs");
    let jwk: Jwk = serde_json::from_value(
        json!({"kty": "RSA", "kid": "k1", "alg": "RS256", "use": "sig", "n": k.rsa_n, "e": "AQAB"}),
    )
    .expect("JWK");
    let mut v = Validation::new(Algorithm::RS256);
    v.set_audience(&["app"]);
    v.set_issuer(&["test"]);
    let key = DecodingKey::from_jwk(&jwk).expect("JWK key");
    assert_eq!(
        jsonwebtoken::decode::<Value>(&token, &key, &v)
            .expect("RS256 verifies")
            .claims["sub"],
        "u1"
    );
    v.set_audience(&["other"]);
    assert!(
        jsonwebtoken::decode::<Value>(&token, &key, &v).is_err(),
        "a wrong audience is refused"
    );
}
