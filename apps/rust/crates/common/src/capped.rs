//! Upstream replies read with a byte cap, so one feed or service streaming a huge body is
//! refused as it arrives instead of after it is all in memory.

/// The body of `response`, at most `max` bytes.
///
/// # Errors
///
/// The body is larger than `max`, or the connection failed while reading it.
pub async fn body(mut response: reqwest::Response, max: usize) -> Result<Vec<u8>, String> {
    if let Some(len) = response.content_length().filter(|&n| n > max as u64) {
        return Err(format!("reply too large: {len} bytes (cap {max})"));
    }
    let mut out = Vec::new();
    while let Some(chunk) = response
        .chunk()
        .await
        .map_err(|e| e.without_url().to_string())?
    {
        if out.len() + chunk.len() > max {
            return Err(format!("reply over the {max}-byte cap"));
        }
        out.extend_from_slice(&chunk);
    }
    Ok(out)
}

/// The body of `response` as JSON, at most `max` bytes.
///
/// # Errors
///
/// As [`body`], or the body is not JSON of type `T`.
pub async fn json<T: serde::de::DeserializeOwned>(
    response: reqwest::Response,
    max: usize,
) -> Result<T, String> {
    serde_json::from_slice(&body(response, max).await?).map_err(|e| e.to_string())
}
