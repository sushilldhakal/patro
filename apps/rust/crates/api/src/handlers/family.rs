//! Banshabali: private family trees (`accounts::family`). Every route but the invitation preview
//! needs a signed-in member; the store decides what that member may do.
#![expect(
    clippy::result_large_err,
    reason = "a rejected request is answered with its axum Response, built once"
)]

use std::{collections::HashMap, time::Instant};

use accounts::{
    AccountError, Accounts,
    family::{
        Decision, NewInvite, Op, Role, TreeDetails,
        evidence::{Answer, Evidence, NewMedia, NewSource, PrivateDetails},
        links::{LinkAction, PairAction},
        public::{Notices, Ruling, Wish},
    },
};
use axum::{
    body::Bytes,
    extract::{Path, Query as AxumQuery, State},
    http::{HeaderMap, StatusCode, header},
    response::{IntoResponse as _, Response},
};
use serde::{Deserialize, de::DeserializeOwned};
use serde_json::Value;

use crate::{
    handlers::{
        account::{current_user, error, json_status, layer, no_content},
        analytics::admin,
    },
    respond::detail,
    state::AppState,
};

type Q = AxumQuery<HashMap<String, String>>;

#[derive(Debug, Deserialize)]
struct CreateBody {
    #[serde(flatten)]
    details: TreeDetails,
    my_name: String,
}

#[derive(Debug, Deserialize)]
struct ChangeBody {
    op: Op,
    #[serde(default)]
    base_version: Option<i32>,
    #[serde(default)]
    note: String,
    /// A public contributor's name.
    #[serde(default)]
    my_name: String,
}

#[derive(Debug, Default, Deserialize)]
#[serde(default)]
struct DecisionBody {
    reason: String,
    anyway: bool,
}

#[derive(Debug, Deserialize)]
struct MemberBody {
    #[serde(default)]
    role: Option<Role>,
    /// Absent: unchanged. Empty: nobody.
    #[serde(default)]
    person: Option<String>,
}

#[derive(Debug, Deserialize)]
struct JoinBody {
    my_name: String,
}

fn body<T: DeserializeOwned>(bytes: &[u8]) -> Result<T, Response> {
    serde_json::from_slice(bytes)
        .map_err(|_| detail(StatusCode::UNPROCESSABLE_ENTITY, "invalid_request"))
}

/// The account layer and the signed-in account's id.
async fn caller<'a>(
    state: &'a AppState,
    headers: &HeaderMap,
) -> Result<(&'a Accounts, String), Response> {
    let acc = layer(state)?;
    let user = current_user(acc, headers).await?;
    Ok((acc, user.id))
}

fn json(
    result: Result<Value, AccountError>,
    q: &HashMap<String, String>,
    headers: &HeaderMap,
    started: Instant,
) -> Result<Response, Response> {
    let out = result.map_err(|e| error(&e))?;
    Ok(json_status(StatusCode::OK, &out, q, headers, started))
}

fn empty(result: Result<(), AccountError>, started: Instant) -> Result<Response, Response> {
    result.map_err(|e| error(&e))?;
    Ok(no_content(started))
}

/// `GET /banshabali`.
pub async fn list(State(state): State<AppState>, AxumQuery(q): Q, headers: HeaderMap) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        json(acc.family_trees(&user).await, &q, &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali`.
pub async fn create(
    State(state): State<AppState>,
    AxumQuery(q): Q,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let b: CreateBody = body(&bytes)?;
        let made = acc.create_family_tree(&user, &b.details, &b.my_name).await;
        json(made, &q, &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `GET /banshabali/{tree}`.
pub async fn show(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        json(acc.family_tree(&user, &tree).await, &q, &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `PATCH /banshabali/{tree}`.
pub async fn update(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let details: TreeDetails = body(&bytes)?;
        empty(
            acc.update_family_tree(&user, &tree, &details).await,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `DELETE /banshabali/{tree}`.
pub async fn remove(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        empty(acc.delete_family_tree(&user, &tree).await, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `GET /banshabali/{tree}/changes`.
pub async fn history(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        json(
            acc.family_history(&user, &tree).await,
            &q,
            &headers,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali/{tree}/changes`.
pub async fn submit(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let b: ChangeBody = body(&bytes)?;
        let done = acc
            .submit_family_change(&user, &tree, b.op, b.base_version, &b.note, &b.my_name)
            .await;
        json(done, &q, &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali/{tree}/changes/{change}/{approve|reject|undo|withdraw}`.
pub async fn act_on_change(
    State(state): State<AppState>,
    Path((tree, change, action)): Path<(String, String, String)>,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let b: DecisionBody = if bytes.is_empty() {
            DecisionBody::default()
        } else {
            body(&bytes)?
        };
        let decision = match action.as_str() {
            "approve" if b.anyway => Decision::ApproveAnyway,
            "approve" => Decision::Approve,
            "reject" => Decision::Reject,
            "undo" => return empty(acc.undo_family_change(&user, &tree, &change).await, started),
            "withdraw" => {
                return empty(
                    acc.withdraw_family_change(&user, &tree, &change).await,
                    started,
                );
            }
            _ => return Err(detail(StatusCode::NOT_FOUND, "Not Found")),
        };
        let done = acc
            .decide_family_change(&user, &tree, &change, decision, &b.reason)
            .await;
        empty(done, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `DELETE /banshabali/{tree}/people/{person}`: removes and erases.
pub async fn erase_person(
    State(state): State<AppState>,
    Path((tree, person)): Path<(String, String)>,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        empty(
            acc.erase_family_person(&user, &tree, &person).await,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `PATCH /banshabali/{tree}/members/{member}`.
pub async fn set_member(
    State(state): State<AppState>,
    Path((tree, member)): Path<(String, String)>,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let b: MemberBody = body(&bytes)?;
        let done = acc
            .set_family_member(&user, &tree, &member, b.role, b.person)
            .await;
        empty(done, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `DELETE /banshabali/{tree}/members/{member}`.
pub async fn remove_member(
    State(state): State<AppState>,
    Path((tree, member)): Path<(String, String)>,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        empty(
            acc.remove_family_member(&user, &tree, &member).await,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `GET /banshabali/{tree}/invites`.
pub async fn invites(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        json(
            acc.family_invites(&user, &tree).await,
            &q,
            &headers,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali/{tree}/invites`.
pub async fn create_invite(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let b: NewInvite = body(&bytes)?;
        let made = acc.create_family_invite(&user, &tree, &b).await;
        json(made, &q, &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `DELETE /banshabali/{tree}/invites/{invite}`.
pub async fn delete_invite(
    State(state): State<AppState>,
    Path((tree, invite)): Path<(String, String)>,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        empty(
            acc.delete_family_invite(&user, &tree, &invite).await,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `GET /banshabali/join/{token}`: no sign-in, and nobody in the tree is named.
pub async fn invite_preview(
    State(state): State<AppState>,
    Path(token): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let acc = layer(&state)?;
        json(
            acc.family_invite_preview(&token).await,
            &q,
            &headers,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali/join/{token}`.
pub async fn accept_invite(
    State(state): State<AppState>,
    Path(token): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let b: JoinBody = body(&bytes)?;
        let joined = acc.accept_family_invite(&user, &token, &b.my_name).await;
        json(joined, &q, &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

// ── files, sources, claims and private details ──────────────────────────────

#[derive(Debug, Default, Deserialize)]
#[serde(default)]
struct Reason {
    reason: String,
}

fn answer(action: &str) -> Result<Answer, Response> {
    match action {
        "approve" => Ok(Answer::Approve),
        "reject" => Ok(Answer::Reject),
        _ => Err(detail(StatusCode::NOT_FOUND, "Not Found")),
    }
}

fn evidence(kind: &str) -> Result<Evidence, Response> {
    match kind {
        "media" => Ok(Evidence::Media),
        "sources" => Ok(Evidence::Source),
        _ => Err(detail(StatusCode::NOT_FOUND, "Not Found")),
    }
}

/// `GET /banshabali/{tree}/evidence`.
pub async fn list_evidence(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        json(
            acc.family_evidence(&user, &tree).await,
            &q,
            &headers,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// Media uploads buffered at once: each holds up to 12 MiB a few times over while it is checked
/// and sent to storage, so a crowd of them cannot fill the box's memory.
static UPLOADS: tokio::sync::Semaphore = tokio::sync::Semaphore::const_new(4);

/// Admits a media upload before its body is read: four at once, the rest wait up to 10 s, then 503.
pub async fn upload_gate(
    request: axum::extract::Request,
    next: axum::middleware::Next,
) -> Response {
    let wait = std::time::Duration::from_secs(10);
    let Ok(Ok(_slot)) = tokio::time::timeout(wait, UPLOADS.acquire()).await else {
        let mut busy = detail(
            StatusCode::SERVICE_UNAVAILABLE,
            "Server busy, please retry shortly.",
        );
        busy.headers_mut()
            .insert(header::RETRY_AFTER, header::HeaderValue::from_static("5"));
        return busy;
    };
    next.run(request).await
}

/// `POST /banshabali/{tree}/media?person=&kind=&title=`: the file is the body.
pub async fn add_media(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(new): AxumQuery<NewMedia>,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let kept = acc
            .add_family_media(&user, &tree, &new, bytes.to_vec())
            .await;
        json(kept, &HashMap::new(), &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `GET /family-media/{media}?until=&mark=`: a file, by a link that stops working.
pub async fn media_file(
    State(state): State<AppState>,
    Path(media): Path<String>,
    AxumQuery(q): Q,
) -> Response {
    let run = async {
        let acc = layer(&state)?;
        let until = q.get("until").and_then(|u| u.parse().ok()).unwrap_or(0);
        let mark = q.get("mark").map_or("", String::as_str);
        if !acc.media_link_works(&media, until, mark) {
            return Err(detail(StatusCode::NOT_FOUND, "Not Found"));
        }
        let (kind, bytes) = acc.family_media_file(&media).await.map_err(|e| error(&e))?;
        Ok((
            [
                (header::CONTENT_TYPE, kind.as_str()),
                (header::CACHE_CONTROL, "private, max-age=3600"),
                (header::X_CONTENT_TYPE_OPTIONS, "nosniff"),
                (
                    header::CONTENT_SECURITY_POLICY,
                    "default-src 'none'; sandbox",
                ),
                (header::CONTENT_DISPOSITION, "inline"),
            ],
            bytes,
        )
            .into_response())
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali/{tree}/sources`.
pub async fn add_source(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let new: NewSource = body(&bytes)?;
        json(
            acc.add_family_source(&user, &tree, &new).await,
            &q,
            &headers,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali/{tree}/evidence/{media|sources}/{id}/{approve|reject}`.
pub async fn answer_evidence(
    State(state): State<AppState>,
    Path((tree, kind, id, action)): Path<(String, String, String, String)>,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let done = acc
            .answer_family_evidence(&user, &tree, evidence(&kind)?, &id, answer(&action)?)
            .await;
        empty(done, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `DELETE /banshabali/{tree}/evidence/{media|sources}/{id}`.
pub async fn delete_evidence(
    State(state): State<AppState>,
    Path((tree, kind, id)): Path<(String, String, String)>,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let done = acc
            .delete_family_evidence(&user, &tree, evidence(&kind)?, &id)
            .await;
        empty(done, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali/{tree}/people/{person}/claim`.
pub async fn claim(
    State(state): State<AppState>,
    Path((tree, person)): Path<(String, String)>,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let b: Reason = body(&bytes)?;
        empty(
            acc.claim_family_person(&user, &tree, &person, &b.reason)
                .await,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali/{tree}/claims/{claim}/{approve|reject}`.
pub async fn answer_claim(
    State(state): State<AppState>,
    Path((tree, claim, action)): Path<(String, String, String)>,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let done = acc
            .answer_family_claim(&user, &tree, &claim, answer(&action)?)
            .await;
        empty(done, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `GET /banshabali/{tree}/people/{person}/private`.
pub async fn private_details(
    State(state): State<AppState>,
    Path((tree, person)): Path<(String, String)>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        json(
            acc.family_private(&user, &tree, &person).await,
            &q,
            &headers,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `PUT /banshabali/{tree}/people/{person}/private`.
pub async fn set_private_details(
    State(state): State<AppState>,
    Path((tree, person)): Path<(String, String)>,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let details: PrivateDetails = body(&bytes)?;
        empty(
            acc.set_family_private(&user, &tree, &person, &details)
                .await,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

// ── public trees ────────────────────────────────────────────────────────────

#[derive(Debug, Deserialize)]
struct SharingBody {
    #[serde(default)]
    visibility: Option<Wish>,
    #[serde(default)]
    discoverable: Option<bool>,
    #[serde(default)]
    notices: Option<bool>,
}

/// `PATCH /banshabali/{tree}/sharing`: who may see the tree (the owner), and one's own notices.
pub async fn sharing(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let b: SharingBody = body(&bytes)?;
        if let Some(on) = b.notices {
            let on = if on { Notices::On } else { Notices::Off };
            acc.set_family_notices(&user, &tree, on)
                .await
                .map_err(|e| error(&e))?;
        }
        if b.visibility.is_some() || b.discoverable.is_some() {
            acc.set_family_visibility(&user, &tree, b.visibility, b.discoverable)
                .await
                .map_err(|e| error(&e))?;
        }
        Ok(no_content(started))
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `GET /banshabali/public?q=`.
pub async fn public_list(
    State(state): State<AppState>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let acc = layer(&state)?;
        let query = q.get("q").map_or("", String::as_str);
        json(acc.public_family_trees(query).await, &q, &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `GET /banshabali/public/{tree}`.
pub async fn public_show(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let acc = layer(&state)?;
        json(acc.public_family_tree(&tree).await, &q, &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `GET /banshabali/public/{tree}/evidence`.
pub async fn public_evidence(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let acc = layer(&state)?;
        json(
            acc.public_family_evidence(&tree).await,
            &q,
            &headers,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali/{tree}/report`.
pub async fn report(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let b: Reason = body(&bytes)?;
        empty(
            acc.report_family_tree(&user, &tree, &b.reason).await,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `GET /banshabali/{tree}/blocks`.
pub async fn blocks(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        json(acc.family_blocks(&user, &tree).await, &q, &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali/{tree}/blocks/{id}`: whoever sent this change, file or source.
pub async fn block(
    State(state): State<AppState>,
    Path((tree, id)): Path<(String, String)>,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        empty(acc.block_family_sender(&user, &tree, &id).await, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `DELETE /banshabali/{tree}/blocks/{id}`.
pub async fn unblock(
    State(state): State<AppState>,
    Path((tree, id)): Path<(String, String)>,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        empty(acc.unblock_family_sender(&user, &tree, &id).await, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

// ── connected families ──────────────────────────────────────────────────────

#[derive(Debug, Deserialize)]
struct AskBody {
    #[serde(default)]
    code: Option<String>,
    #[serde(default)]
    tree: Option<String>,
}

#[derive(Debug, Deserialize)]
struct PairBody {
    mine: String,
    theirs: String,
}

/// `POST /banshabali/{tree}/connect-code`.
pub async fn connect_code(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        json(
            acc.create_connect_code(&user, &tree).await,
            &q,
            &headers,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `GET /banshabali/{tree}/links`.
pub async fn links(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        json(acc.family_links(&user, &tree).await, &q, &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali/{tree}/links`.
pub async fn ask_link(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let b: AskBody = body(&bytes)?;
        let asked = acc
            .ask_family_link(&user, &tree, b.code.as_deref(), b.tree.as_deref())
            .await;
        json(asked, &q, &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `GET /banshabali/{tree}/suggestions`.
pub async fn suggestions(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        // The heaviest family read (it compares other trees): 20 per account and 60 per address in ten minutes.
        crate::limit::check(
            "family-suggestions",
            &headers,
            60,
            Some((&user, 20)),
            crate::limit::TEN_MINUTES,
        )?;
        json(
            acc.family_suggestions(&user, &tree).await,
            &q,
            &headers,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali/{tree}/links/{link}/{agree|end}`.
pub async fn act_on_link(
    State(state): State<AppState>,
    Path((tree, link, action)): Path<(String, String, String)>,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let action = match action.as_str() {
            "agree" => LinkAction::Agree,
            "end" => LinkAction::End,
            "pairs" => {
                let b: PairBody = body(&bytes)?;
                let done = acc
                    .propose_family_pair(&user, &tree, &link, &b.mine, &b.theirs)
                    .await;
                return empty(done, started);
            }
            _ => return Err(detail(StatusCode::NOT_FOUND, "Not Found")),
        };
        empty(
            acc.act_on_family_link(&user, &tree, &link, action).await,
            started,
        )
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /banshabali/{tree}/links/{link}/pairs/{pair}/{approve|end}`.
pub async fn act_on_pair(
    State(state): State<AppState>,
    Path((tree, link, pair, action)): Path<(String, String, String, String)>,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let (acc, user) = caller(&state, &headers).await?;
        let action = match action.as_str() {
            "approve" => PairAction::Approve,
            "end" => PairAction::End,
            _ => return Err(detail(StatusCode::NOT_FOUND, "Not Found")),
        };
        let done = acc
            .act_on_family_pair(&user, &tree, &link, &pair, action)
            .await;
        empty(done, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

// ── the site's admin ────────────────────────────────────────────────────────

/// `GET /v1/admin/banshabali`.
pub async fn admin_list(
    State(state): State<AppState>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let acc = layer(&state)?;
        admin(acc, &headers).await?;
        json(acc.admin_family().await, &q, &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `GET /v1/admin/banshabali/trees/{tree}`: what the public would see.
pub async fn admin_preview(
    State(state): State<AppState>,
    Path(tree): Path<String>,
    AxumQuery(q): Q,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let acc = layer(&state)?;
        admin(acc, &headers).await?;
        json(acc.admin_family_preview(&tree).await, &q, &headers, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}

/// `POST /v1/admin/banshabali/{trees|reports}/{id}/{approve|refuse|suspend|close}`.
pub async fn admin_act(
    State(state): State<AppState>,
    Path((kind, id, action)): Path<(String, String, String)>,
    headers: HeaderMap,
) -> Response {
    let started = Instant::now();
    let run = async {
        let acc = layer(&state)?;
        admin(acc, &headers).await?;
        let ruling = match (kind.as_str(), action.as_str()) {
            ("trees", "approve") => Ruling::Approve,
            ("trees", "refuse") => Ruling::Refuse,
            ("trees", "suspend") => Ruling::Suspend,
            ("reports", "close") => return empty(acc.close_family_report(&id).await, started),
            _ => return Err(detail(StatusCode::NOT_FOUND, "Not Found")),
        };
        empty(acc.rule_family_tree(&id, ruling).await, started)
    };
    run.await.unwrap_or_else(|r: Response| r)
}
