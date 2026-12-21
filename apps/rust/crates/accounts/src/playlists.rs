//! A user's recitation playlists (the audio player's "Save to playlist"): every playlist with its
//! chapters and verses, kept whole as the app wrote it, like the watchlist. The app owns the order,
//! names and ids; the server checks the shape and stores it. One row per account in `user_playlists`
//! (created at startup by `db::init`).

use serde::{Deserialize, Serialize};

use crate::{AccountError, Accounts};

/// Most playlists kept.
const MAX_PLAYLISTS: usize = 100;
/// Most items in one playlist.
const MAX_ITEMS: usize = 500;
/// Longest name or title, in characters.
const MAX_TEXT: usize = 200;

/// One playlist.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Playlist {
    /// Made by the app (a short random id).
    pub id: String,
    /// The reader's name for it.
    pub name: String,
    /// In play order.
    pub items: Vec<PlaylistItem>,
}

/// A chapter's recording, or one verse of it (`verse` is its label, "2.47").
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PlaylistItem {
    /// The document.
    pub slug: String,
    /// Its chapter; none for a document without chapters.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub chapter: Option<u32>,
    /// One verse's label; none for the whole recording.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub verse: Option<String>,
    /// What the list shows ("भगवद्गीता · अध्याय २"), so it needs no lookup.
    pub title: String,
}

impl Accounts {
    /// Every playlist in the user's order; empty when they never saved one.
    ///
    /// # Errors
    ///
    /// The database failed.
    pub async fn get_playlists(&self, owner: &str) -> Result<Vec<Playlist>, AccountError> {
        let c = self.client().await?;
        let row = c
            .query_opt(
                "SELECT data FROM user_playlists WHERE user_id = $1",
                &[&owner],
            )
            .await?;
        Ok(row
            .and_then(|r| serde_json::from_str(&r.get::<_, String>(0)).ok())
            .unwrap_or_default())
    }

    /// Replaces every playlist after checking them.
    ///
    /// # Errors
    ///
    /// A malformed list (422), or the database failed.
    pub async fn set_playlists(&self, owner: &str, lists: &[Playlist]) -> Result<(), AccountError> {
        validate(lists)?;
        let json =
            serde_json::to_string(lists).map_err(|e| AccountError::Unprocessable(e.to_string()))?;
        let c = self.client().await?;
        c.execute(
            "INSERT INTO user_playlists (user_id, data, updated_at) VALUES ($1, $2, now())
             ON CONFLICT (user_id) DO UPDATE SET data = $2, updated_at = now()",
            &[&owner, &json],
        )
        .await?;
        Ok(())
    }
}

fn short(s: &str, max: usize) -> bool {
    !s.trim().is_empty() && s.chars().count() <= max
}

fn token(s: &str) -> bool {
    (1..=60).contains(&s.len())
        && s.bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_')
}

/// Short names and titles, slug-like ids, at most [`MAX_PLAYLISTS`] lists of [`MAX_ITEMS`].
///
/// # Errors
///
/// The first part that breaks the rule (422).
pub fn validate(lists: &[Playlist]) -> Result<(), AccountError> {
    let bad = |why: &str| Err(AccountError::Unprocessable(format!("bad playlists: {why}")));
    if lists.len() > MAX_PLAYLISTS {
        return bad("too many playlists");
    }
    for (i, list) in lists.iter().enumerate() {
        if !token(&list.id) || lists[..i].iter().any(|l| l.id == list.id) {
            return bad("id");
        }
        if !short(&list.name, 80) {
            return bad("name");
        }
        if list.items.len() > MAX_ITEMS {
            return bad("too many items");
        }
        for item in &list.items {
            let verse_ok = item.verse.as_deref().is_none_or(|v| short(v, 40));
            if !token(&item.slug) || !short(&item.title, MAX_TEXT) || !verse_ok {
                return bad("item");
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::{Playlist, PlaylistItem, validate};

    fn list(id: &str, items: Vec<PlaylistItem>) -> Playlist {
        Playlist {
            id: id.into(),
            name: "Morning".into(),
            items,
        }
    }
    fn item(slug: &str, verse: Option<&str>) -> PlaylistItem {
        PlaylistItem {
            slug: slug.into(),
            chapter: Some(2),
            verse: verse.map(Into::into),
            title: "Gita 2".into(),
        }
    }

    #[test]
    fn checks_playlists() {
        assert!(validate(&[list("a1", vec![item("gita", Some("2.47"))])]).is_ok());
        assert!(validate(&[]).is_ok(), "none saved");
        assert!(
            validate(&[list("a1", vec![]), list("a1", vec![])]).is_err(),
            "same id twice"
        );
        assert!(validate(&[list("a 1", vec![])]).is_err(), "space in id");
        assert!(
            validate(&[list("a1", vec![item("../x", None)])]).is_err(),
            "slug"
        );
        assert!(
            validate(&[list("a1", vec![item("gita", Some(" "))])]).is_err(),
            "blank verse"
        );
        let many: Vec<_> = (0..501).map(|_| item("gita", None)).collect();
        assert!(validate(&[list("a1", many)]).is_err(), "too many items");
    }

    #[test]
    fn rejects_unknown_fields() {
        let raw = r#"[{"id":"a","name":"n","items":[],"extra":1}]"#;
        assert!(serde_json::from_str::<Vec<Playlist>>(raw).is_err());
    }
}
