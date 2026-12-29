//! Values made on first use that are tried again after a failure.
//!
//! An `OnceLock<Option<T>>` kept its first failure for the life of the process: Redis down for a
//! moment at the first request left the response cache and the rate limits off until a restart,
//! and a full disk at the first open of a store made its feature fail until then, fixed disk or
//! not. These keep only a success.

use std::{
    future::Future,
    sync::{Mutex, OnceLock, PoisonError},
    time::{Duration, Instant},
};

/// How long a failure stands before the next use tries again.
pub const RETRY_AFTER: Duration = Duration::from_secs(30);

/// A value made by its first successful attempt. A failed attempt is tried again by a use after
/// [`RETRY_AFTER`]; until then that failure is the answer. Attempts run one at a time.
#[derive(Debug)]
pub struct Retry<T, E = ()> {
    value: OnceLock<T>,
    failed: Mutex<Option<(Instant, E)>>,
}

impl<T, E> Default for Retry<T, E> {
    fn default() -> Self {
        Self::new()
    }
}

impl<T, E> Retry<T, E> {
    /// Nothing made yet.
    #[must_use]
    pub const fn new() -> Self {
        Self {
            value: OnceLock::new(),
            failed: Mutex::new(None),
        }
    }
}

impl<T, E: Clone> Retry<T, E> {
    /// The value, made by `make` unless it failed less than [`RETRY_AFTER`] ago.
    ///
    /// # Errors
    ///
    /// The last attempt's error, when it failed.
    pub fn get_or_try_result(&self, make: impl FnOnce() -> Result<T, E>) -> Result<&T, E> {
        if let Some(value) = self.value.get() {
            return Ok(value);
        }
        let mut failed = self.failed.lock().unwrap_or_else(PoisonError::into_inner);
        if let Some(value) = self.value.get() {
            return Ok(value);
        }
        if let Some((at, error)) = failed.as_ref()
            && at.elapsed() < RETRY_AFTER
        {
            return Err(error.clone());
        }
        match make() {
            Ok(value) => {
                *failed = None;
                Ok(self.value.get_or_init(|| value))
            }
            Err(error) => {
                *failed = Some((Instant::now(), error.clone()));
                Err(error)
            }
        }
    }
}

impl<T> Retry<T> {
    /// [`Self::get_or_try_result`] for an attempt that says only whether it worked.
    pub fn get_or_try(&self, make: impl FnOnce() -> Option<T>) -> Option<&T> {
        self.get_or_try_result(|| make().ok_or(())).ok()
    }
}

/// [`Retry`] for a value made by an async attempt (a connection).
#[derive(Debug)]
pub struct RetryAsync<T> {
    value: tokio::sync::OnceCell<T>,
    failed_at: Mutex<Option<Instant>>,
}

impl<T> Default for RetryAsync<T> {
    fn default() -> Self {
        Self::new()
    }
}

impl<T> RetryAsync<T> {
    /// Nothing made yet.
    #[must_use]
    pub const fn new() -> Self {
        Self {
            value: tokio::sync::OnceCell::const_new(),
            failed_at: Mutex::new(None),
        }
    }

    /// The value, made by `make` unless an attempt failed less than [`RETRY_AFTER`] ago.
    pub async fn get_or_try<F>(&self, make: impl FnOnce() -> F) -> Option<&T>
    where
        F: Future<Output = Option<T>>,
    {
        if let Some(value) = self.value.get() {
            return Some(value);
        }
        if self
            .failed_at
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .is_some_and(|at| at.elapsed() < RETRY_AFTER)
        {
            return None;
        }
        let value = self
            .value
            .get_or_try_init(|| async { make().await.ok_or(()) })
            .await;
        if value.is_err() {
            *self
                .failed_at
                .lock()
                .unwrap_or_else(PoisonError::into_inner) = Some(Instant::now());
        }
        value.ok()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_failure_stands_for_a_while_and_a_success_for_good() {
        let cell: Retry<u8> = Retry::new();
        assert_eq!(cell.get_or_try(|| None), None);
        assert_eq!(cell.get_or_try(|| Some(1)), None, "within the back-off");
        *cell.failed.lock().unwrap_or_else(PoisonError::into_inner) = Some((
            Instant::now()
                .checked_sub(RETRY_AFTER)
                .unwrap_or_else(Instant::now),
            (),
        ));
        assert_eq!(cell.get_or_try(|| Some(1)), Some(&1), "retried after it");
        assert_eq!(cell.get_or_try(|| Some(2)), Some(&1), "kept");
        let named: Retry<u8, String> = Retry::new();
        assert_eq!(
            named.get_or_try_result(|| Err("gone".into())),
            Err("gone".into())
        );
        assert_eq!(named.get_or_try_result(|| Ok(3)), Err("gone".into()));
    }
}
