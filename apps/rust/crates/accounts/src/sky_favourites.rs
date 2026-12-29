//! A user's starred sky objects (`planet:mars`, `star:3:Aldebaran`), so the 3D sky's favourites
//! follow the user to every device. The ids come from the apps' sky catalogue, which may grow, so
//! only their number and size are checked here.

use crate::{AccountError, Accounts};

/// Most ids kept.
const MAX_IDS: usize = 200;
/// Longest id kept, in bytes.
const MAX_ID_BYTES: usize = 100;

impl Accounts {
    /// The ids in the order the user starred them; empty when they never saved any.
    ///
    /// # Errors
    ///
    /// The database failed.
    pub async fn get_sky_favourites(&self, owner: &str) -> Result<Vec<String>, AccountError> {
        let c = self.client().await?;
        let row = c
            .query_opt(
                "SELECT ids FROM user_sky_favourites WHERE user_id = $1",
                &[&owner],
            )
            .await?;
        Ok(row
            .and_then(|r| serde_json::from_str::<Vec<String>>(&r.get::<_, String>(0)).ok())
            .unwrap_or_default())
    }

    /// Replaces the list after checking every id.
    ///
    /// # Errors
    ///
    /// Too many ids or a malformed one (422), or the database failed.
    pub async fn set_sky_favourites(
        &self,
        owner: &str,
        ids: &[String],
    ) -> Result<(), AccountError> {
        validate(ids)?;
        let json =
            serde_json::to_string(ids).map_err(|e| AccountError::Unprocessable(e.to_string()))?;
        let c = self.client().await?;
        c.execute(
            "INSERT INTO user_sky_favourites (user_id, ids, updated_at) VALUES ($1, $2, now())
             ON CONFLICT (user_id) DO UPDATE SET ids = $2, updated_at = now()",
            &[&owner, &json],
        )
        .await?;
        Ok(())
    }
}

/// At most [`MAX_IDS`] ids, each non-empty, at most [`MAX_ID_BYTES`] long, with no control characters.
///
/// # Errors
///
/// The first id that breaks the rule (422).
pub fn validate(ids: &[String]) -> Result<(), AccountError> {
    if ids.len() > MAX_IDS {
        return Err(AccountError::Unprocessable(format!(
            "at most {MAX_IDS} favourites"
        )));
    }
    match ids
        .iter()
        .find(|id| id.is_empty() || id.len() > MAX_ID_BYTES || id.chars().any(char::is_control))
    {
        Some(bad) => Err(AccountError::Unprocessable(format!(
            "bad sky favourite {bad:?}"
        ))),
        None => Ok(()),
    }
}

#[cfg(test)]
mod tests {
    use super::{MAX_IDS, validate};

    #[test]
    fn checks_ids() {
        assert!(
            validate(&["planet:mars".into(), "star:3:Alpha Tauri".into()]).is_ok(),
            "catalogue ids pass"
        );
        assert!(validate(&[String::new()]).is_err(), "empty id");
        assert!(validate(&["x".repeat(101)]).is_err(), "too long");
        assert!(
            validate(&["planet:\nmars".into()]).is_err(),
            "control character"
        );
        assert!(
            validate(&vec!["planet:mars".to_owned(); MAX_IDS + 1]).is_err(),
            "too many"
        );
    }
}
