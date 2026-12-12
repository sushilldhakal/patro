//! `PATRO_RS_RECORD_GOLDENS=1 cargo test -p vedic-patro`: rewrite each fixture with what the
//! server answers now. Read the failures first: record only differences that are wanted.

use std::{collections::HashMap, sync::Mutex};

use axum::http::HeaderMap;
use serde_json::Value;

/// Each fixture as first read (to find a case) and as recorded so far.
type Files = HashMap<&'static str, (Vec<Value>, Vec<Value>)>;
static FILES: Mutex<Option<Files>> = Mutex::new(None);

/// In record mode, store this answer in `fixture` and return true, so the caller skips its checks.
pub(crate) fn case(
    fixture: &'static str,
    case: &Value,
    status: u16,
    body: &str,
    headers: &HeaderMap,
) -> bool {
    if std::env::var_os("PATRO_RS_RECORD_GOLDENS").is_none() {
        return false;
    }
    let path = format!("{}/tests/fixtures/{fixture}", env!("CARGO_MANIFEST_DIR"));
    let mut guard = FILES.lock().expect("record lock");
    let files = guard.get_or_insert_with(HashMap::new);
    let (original, current) = files.entry(fixture).or_insert_with(|| {
        let text = std::fs::read_to_string(&path).expect("fixture");
        let list: Vec<Value> = serde_json::from_str(&text).expect("fixture JSON");
        (list.clone(), list)
    });
    let i = original
        .iter()
        .position(|c| c == case)
        .expect("case is in its fixture");
    let entry = &mut current[i];
    entry["status"] = status.into();
    entry["body"] = body.into();
    if let Some(recorded) = entry.get_mut("headers").and_then(Value::as_object_mut) {
        for (k, v) in recorded.iter_mut() {
            if let Some(now) = headers.get(k.as_str()).and_then(|h| h.to_str().ok()) {
                *v = now.into();
            }
        }
    }
    // The fixtures are written with a one-space indent (JSON strings hold no raw newlines).
    let pretty = serde_json::to_string_pretty(current).expect("fixture JSON");
    let mut out = String::with_capacity(pretty.len());
    for line in pretty.lines() {
        let body = line.trim_start_matches(' ');
        let depth = (line.len() - body.len()) / 2;
        out.push_str(&" ".repeat(depth));
        out.push_str(body);
        out.push('\n');
    }
    std::fs::write(&path, out).expect("write fixture");
    true
}
