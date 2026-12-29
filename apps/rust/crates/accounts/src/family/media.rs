//! Where a family's photos and documents are kept, and what is taken out of them first.

use std::path::PathBuf;

use common::r2_signing::{R2Signing, hex, hmac_sha256};

use crate::{AccountError, Accounts, db::now};

/// Largest file taken.
pub const MAX_BYTES: usize = 12 * 1024 * 1024;
/// How long a link to a file works.
const LINK_SECONDS: i64 = 6 * 3600;

/// The kinds of file taken, told by their first bytes and never by their name.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FileType {
    /// A JPEG picture.
    Jpeg,
    /// A PNG picture.
    Png,
    /// A PDF document.
    Pdf,
}

impl FileType {
    /// The type of these bytes, when it is one that is taken.
    #[must_use]
    pub fn of(bytes: &[u8]) -> Option<Self> {
        if bytes.starts_with(&[0xFF, 0xD8, 0xFF]) {
            Some(Self::Jpeg)
        } else if bytes.starts_with(b"\x89PNG\r\n\x1a\n") {
            Some(Self::Png)
        } else if bytes.starts_with(b"%PDF-") {
            Some(Self::Pdf)
        } else {
            None
        }
    }

    /// Its media type.
    #[must_use]
    pub const fn mime(self) -> &'static str {
        match self {
            Self::Jpeg => "image/jpeg",
            Self::Png => "image/png",
            Self::Pdf => "application/pdf",
        }
    }

    /// Whether it is a picture.
    #[must_use]
    pub const fn is_picture(self) -> bool {
        matches!(self, Self::Jpeg | Self::Png)
    }
}

/// The file without the place, time and device a phone writes into a photo. `None` when a picture
/// cannot be read.
#[must_use]
pub fn without_metadata(kind: FileType, bytes: &[u8]) -> Option<Vec<u8>> {
    match kind {
        FileType::Jpeg => strip_jpeg(bytes),
        FileType::Png => strip_png(bytes),
        FileType::Pdf => Some(bytes.to_vec()),
    }
}

fn be16(b: &[u8], at: usize) -> Option<usize> {
    Some(usize::from(u16::from_be_bytes([
        *b.get(at)?,
        *b.get(at + 1)?,
    ])))
}

/// Drops every application segment and comment, keeping only how the picture is turned.
fn strip_jpeg(b: &[u8]) -> Option<Vec<u8>> {
    let mut out = vec![0xFF, 0xD8];
    let mut at = 2;
    let mut turn = None;
    let mut kept = Vec::new();
    loop {
        if *b.get(at)? != 0xFF {
            return None;
        }
        let marker = *b.get(at + 1)?;
        if marker == 0xFF {
            at += 1;
            continue;
        }
        if marker == 0xDA {
            kept.extend_from_slice(b.get(at..)?);
            break;
        }
        let length = be16(b, at + 2)?;
        let segment = b.get(at..at + 2 + length)?;
        if length < 2 {
            return None;
        }
        match marker {
            0xE1 => turn = turn.or_else(|| exif_orientation(segment.get(4..)?)),
            // JFIF and Adobe say how to decode the colours.
            0xE0 | 0xEE => kept.extend_from_slice(segment),
            0xE2..=0xEF | 0xFE => {}
            _ => kept.extend_from_slice(segment),
        }
        at += 2 + length;
    }
    if let Some(turn) = turn.filter(|t| (2..=8).contains(t)) {
        out.extend_from_slice(&[0xFF, 0xE1, 0x00, 0x22]);
        out.extend_from_slice(b"Exif\0\0MM\0\x2a\0\0\0\x08\0\x01\x01\x12\0\x03\0\0\0\x01\0");
        out.extend_from_slice(&[turn, 0, 0, 0, 0, 0, 0]);
    }
    out.extend_from_slice(&kept);
    Some(out)
}

fn exif_orientation(b: &[u8]) -> Option<u8> {
    let tiff = b.strip_prefix(b"Exif\0\0")?;
    let little = tiff.starts_with(b"II");
    let u16_at = |at: usize| -> Option<u16> {
        let pair = [*tiff.get(at)?, *tiff.get(at + 1)?];
        Some(if little {
            u16::from_le_bytes(pair)
        } else {
            u16::from_be_bytes(pair)
        })
    };
    let ifd = {
        let four: [u8; 4] = tiff.get(4..8)?.try_into().ok()?;
        usize::try_from(if little {
            u32::from_le_bytes(four)
        } else {
            u32::from_be_bytes(four)
        })
        .ok()?
    };
    let count = usize::from(u16_at(ifd)?);
    (0..count).find_map(|i| {
        let entry = ifd + 2 + i * 12;
        (u16_at(entry)? == 0x0112)
            .then(|| u16_at(entry + 8))
            .flatten()
            .and_then(|v| u8::try_from(v).ok())
    })
}

/// Keeps only the chunks a picture needs.
fn strip_png(b: &[u8]) -> Option<Vec<u8>> {
    let mut out = b.get(..8)?.to_vec();
    let mut at = 8;
    while at < b.len() {
        let four: [u8; 4] = b.get(at..at + 4)?.try_into().ok()?;
        let length = usize::try_from(u32::from_be_bytes(four)).ok()?;
        let chunk = b.get(at..at.checked_add(12)?.checked_add(length)?)?;
        let name = chunk.get(4..8)?;
        if !matches!(name, b"eXIf" | b"tEXt" | b"iTXt" | b"zTXt" | b"tIME") {
            out.extend_from_slice(chunk);
        }
        at += chunk.len();
        if name == b"IEND" {
            return Some(out);
        }
    }
    None
}

/// Where files are kept.
#[derive(Debug, Clone)]
pub enum Storage {
    /// The private R2 bucket.
    R2(R2Signing),
    /// A folder (development).
    Folder(PathBuf),
}

impl Storage {
    /// From `PATRO_RS_FAMILY_MEDIA_DIR`, else the four `R2_*` settings; `None` when neither is set.
    #[must_use]
    pub fn from_env() -> Option<Self> {
        let var = |name: &str| std::env::var(name).ok().filter(|v| !v.trim().is_empty());
        if let Some(dir) = var("PATRO_RS_FAMILY_MEDIA_DIR") {
            return Some(Self::Folder(PathBuf::from(dir)));
        }
        R2Signing::new(
            &var("R2_S3_ENDPOINT")?,
            &var("R2_BUCKET")?,
            &var("R2_ACCESS_KEY_ID")?,
            &var("R2_SECRET_ACCESS_KEY")?,
            None,
            None,
        )
        .map(Self::R2)
    }

    fn path(dir: &std::path::Path, key: &str) -> PathBuf {
        dir.join(key.replace('/', "_"))
    }

    /// Keeps `bytes` as `key`.
    ///
    /// # Errors
    ///
    /// The storage refused it.
    pub async fn put(
        &self,
        http: &reqwest::Client,
        key: &str,
        bytes: Vec<u8>,
    ) -> Result<(), AccountError> {
        match self {
            Self::R2(r2) => {
                http.put(r2.signed("PUT", key, unix()))
                    .body(bytes)
                    .send()
                    .await
                    .and_then(reqwest::Response::error_for_status)
                    .map_err(|e| failed(&e.without_url()))?;
            }
            Self::Folder(dir) => {
                std::fs::create_dir_all(dir).map_err(|e| failed(&e))?;
                std::fs::write(Self::path(dir, key), bytes).map_err(|e| failed(&e))?;
            }
        }
        Ok(())
    }

    /// The bytes kept as `key`.
    ///
    /// # Errors
    ///
    /// The storage has none, or cannot be reached.
    pub async fn get(&self, http: &reqwest::Client, key: &str) -> Result<Vec<u8>, AccountError> {
        match self {
            Self::R2(r2) => {
                let response = http
                    .get(r2.signed("GET", key, unix()))
                    .send()
                    .await
                    .and_then(reqwest::Response::error_for_status)
                    .map_err(|e| failed(&e.without_url()))?;
                common::capped::body(response, MAX_BYTES)
                    .await
                    .map_err(|e| failed(&e))
            }
            Self::Folder(dir) => std::fs::read(Self::path(dir, key)).map_err(|e| failed(&e)),
        }
    }

    /// Deletes `key`; a file already gone is fine.
    ///
    /// # Errors
    ///
    /// The storage cannot be reached.
    pub async fn delete(&self, http: &reqwest::Client, key: &str) -> Result<(), AccountError> {
        match self {
            Self::R2(r2) => {
                let response = http
                    .delete(r2.signed("DELETE", key, unix()))
                    .send()
                    .await
                    .map_err(|e| failed(&e.without_url()))?;
                // A 403 or 500 must fail, so the sweep keeps the row and tries again.
                if response.status() != reqwest::StatusCode::NOT_FOUND {
                    response
                        .error_for_status()
                        .map_err(|e| failed(&e.without_url()))?;
                }
            }
            Self::Folder(dir) => match std::fs::remove_file(Self::path(dir, key)) {
                Err(e) if e.kind() != std::io::ErrorKind::NotFound => return Err(failed(&e)),
                _ => {}
            },
        }
        Ok(())
    }
}

fn failed(e: &dyn std::fmt::Display) -> AccountError {
    AccountError::Database(format!("family media: {e}"))
}

fn unix() -> u64 {
    u64::try_from(now().as_second()).unwrap_or_default()
}

impl Accounts {
    fn link_mark(&self, media: &str, until: i64) -> String {
        let text = format!("family-media:{media}:{until}");
        hex(&hmac_sha256(
            self.config().jwt_secret.as_bytes(),
            text.as_bytes(),
        ))
    }

    /// A link to a file that stops working after some hours. The same all hour, so it can be cached.
    #[must_use]
    pub fn media_link(&self, media: &str) -> String {
        let at = now().as_second();
        let until = at - at.rem_euclid(3600) + LINK_SECONDS;
        format!(
            "/family-media/{media}?until={until}&mark={}",
            self.link_mark(media, until)
        )
    }

    /// Whether a link is one this server made and still works.
    #[must_use]
    pub fn media_link_works(&self, media: &str, until: i64, mark: &str) -> bool {
        let want = self.link_mark(media, until);
        until > now().as_second()
            && want.len() == mark.len()
            && want
                .bytes()
                .zip(mark.bytes())
                .fold(0_u8, |acc, (a, b)| acc | (a ^ b))
                == 0
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn segment(marker: u8, body: &[u8]) -> Vec<u8> {
        let n = u16::try_from(body.len() + 2).expect("short");
        let mut out = vec![0xFF, marker];
        out.extend_from_slice(&n.to_be_bytes());
        out.extend_from_slice(body);
        out
    }

    #[test]
    fn a_photo_loses_its_place_and_keeps_its_turn() {
        let mut exif = b"Exif\0\0II\x2a\0\x08\0\0\0\x02\0".to_vec();
        exif.extend_from_slice(&[0x12, 0x01, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0]);
        exif.extend_from_slice(&[0x25, 0x88, 4, 0, 1, 0, 0, 0, 9, 9, 9, 9]);
        exif.extend_from_slice(b"GPSPLACE");
        let mut photo = vec![0xFF, 0xD8];
        photo.extend(segment(0xE1, &exif));
        photo.extend(segment(0xFE, b"taken at home"));
        photo.extend(segment(0xDB, &[1, 2, 3]));
        photo.extend([0xFF, 0xDA, 0, 2, 7, 7, 0xFF, 0xD9]);
        let clean = without_metadata(FileType::Jpeg, &photo).expect("readable");
        let has = |needle: &[u8]| clean.windows(needle.len()).any(|w| w == needle);
        assert!(!has(b"GPSPLACE") && !has(b"taken"), "no place, no comment");
        assert!(clean.ends_with(&[7, 7, 0xFF, 0xD9]), "the picture itself");
        assert_eq!(
            exif_orientation(clean.get(6..).expect("exif kept")),
            Some(6),
            "still turned the right way"
        );
        assert_eq!(FileType::of(&clean), Some(FileType::Jpeg), "still a JPEG");
        assert!(
            without_metadata(FileType::Jpeg, &photo[..20]).is_none(),
            "cut off"
        );
    }

    #[test]
    fn a_png_loses_its_text() {
        let chunk = |name: &[u8; 4], body: &[u8]| {
            let mut c = u32::try_from(body.len())
                .expect("short")
                .to_be_bytes()
                .to_vec();
            c.extend_from_slice(name);
            c.extend_from_slice(body);
            c.extend_from_slice(&[0; 4]);
            c
        };
        let mut png = b"\x89PNG\r\n\x1a\n".to_vec();
        png.extend(chunk(b"IHDR", &[0; 13]));
        png.extend(chunk(b"tEXt", b"where"));
        png.extend(chunk(b"IEND", b""));
        let clean = without_metadata(FileType::Png, &png).expect("readable");
        assert!(!clean.windows(5).any(|w| w == b"where"), "text gone");
        assert!(clean.len() < png.len(), "shorter");
    }

    #[test]
    fn only_known_files() {
        assert_eq!(FileType::of(b"%PDF-1.7"), Some(FileType::Pdf));
        assert_eq!(FileType::of(b"<script>"), None, "never served");
    }
}
