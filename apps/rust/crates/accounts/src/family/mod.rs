//! Banshabali: private family trees kept by the relatives who belong to them.
//!
//! [`tree`] holds the rules (who may be whose parent, what a removal leaves behind) with no
//! database; [`store`] keeps trees, members, invitations and every change on Postgres.

pub mod evidence;
pub mod links;
pub mod media;
pub mod notify;
pub mod public;
pub mod store;
pub mod tree;

pub use store::{Decision, NewInvite, Role, TreeDetails};
pub use tree::{Facts, Op, RuleError};
