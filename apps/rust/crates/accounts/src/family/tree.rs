//! The family tree rules, with no database.
//!
//! A person's facts and parents belong to one tree; the person's id is a bare identity, so two
//! trees can later point at the same person without sharing (or overwriting) each other's facts.

use std::collections::{BTreeMap, HashMap, HashSet};

use serde::{Deserialize, Serialize};

/// Most people one tree may hold: the whole tree travels in one response.
// shortcut: whole tree per request, load a window of generations when trees outgrow this.
pub const MAX_PEOPLE: usize = 5_000;
/// Someone born longer ago than this counts as deceased when no death is recorded.
const MAX_AGE_YEARS: i16 = 110;
/// Bikram Sambat runs this many years ahead of the Gregorian year (56 or 57).
const BS_AHEAD: i16 = 57;

/// Gender, as far as the tree needs it: which parent someone is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
pub enum Sex {
    /// Male: a father.
    #[serde(rename = "m")]
    Male,
    /// Female: a mother.
    #[serde(rename = "f")]
    Female,
    /// Not recorded, or neither.
    #[default]
    #[serde(rename = "u")]
    Unknown,
}

/// Which calendar a date was given in.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Era {
    /// Bikram Sambat.
    Bs,
    /// Gregorian.
    Ad,
}

/// How sure a date is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "lowercase")]
pub enum Precision {
    /// As recorded.
    #[default]
    Exact,
    /// Around then.
    About,
    /// Some time before.
    Before,
    /// Some time after.
    After,
}

/// A historical date: a year at least, then month and day when known.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct PastDate {
    /// Calendar of `year`, `month` and `day`.
    pub era: Era,
    /// Year in that calendar.
    pub year: i16,
    /// Month, 1 to 12.
    #[serde(default)]
    pub month: Option<u8>,
    /// Day, 1 to 32 (Bikram Sambat months reach 32).
    #[serde(default)]
    pub day: Option<u8>,
    /// How sure it is.
    #[serde(default)]
    pub precision: Precision,
}

impl PastDate {
    fn valid(self) -> bool {
        (1..=2300).contains(&self.year)
            && self.month.is_none_or(|m| (1..=12).contains(&m))
            && self
                .day
                .is_none_or(|d| self.month.is_some() && (1..=32).contains(&d))
    }

    pub(super) fn gregorian_year(self) -> i16 {
        match self.era {
            Era::Bs => self.year - BS_AHEAD,
            Era::Ad => self.year,
        }
    }

    /// The year alone, as relatives see a living person's birth.
    #[must_use]
    pub const fn year_only(self) -> Self {
        Self {
            month: None,
            day: None,
            ..self
        }
    }
}

/// What one tree says about one person.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct Facts {
    /// Full name; empty only for an unknown person.
    pub name: String,
    /// Other spellings and historical names.
    pub other_names: String,
    /// Gender.
    pub sex: Sex,
    /// Birth, when anything is known.
    pub birth: Option<PastDate>,
    /// Whether the person has died.
    pub died: bool,
    /// Death, when anything is known.
    pub death: Option<PastDate>,
    /// Family name at birth: a married woman keeps hers here.
    pub thar: String,
    /// Gotra at birth.
    pub gotra: String,
    /// Birthplace.
    pub birthplace: String,
    /// Occupation and workplace.
    pub occupation: String,
    /// Education.
    pub education: String,
    /// Anything else.
    pub notes: String,
    /// A place kept for someone whose name is not known.
    pub unknown: bool,
    /// How sure the family is of a fact (a key of [`MARKED`]).
    #[serde(skip_serializing_if = "BTreeMap::is_empty")]
    pub marks: BTreeMap<String, Mark>,
}

/// The facts that can be marked; a source can support each of them, or the whole person.
pub const MARKED: [&str; 6] = ["name", "birth", "death", "father", "mother", "thar"];

/// How sure a fact is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Mark {
    /// Told by someone.
    Reported,
    /// Supported by a source.
    Verified,
    /// Worked out.
    Estimated,
    /// Relatives disagree.
    Disputed,
}

impl Facts {
    /// Whether to treat the person as living: no death recorded and not impossibly old.
    #[must_use]
    pub fn living(&self, this_year: i16) -> bool {
        !self.unknown
            && !self.died
            && self
                .birth
                .is_none_or(|b| this_year - b.gregorian_year() <= MAX_AGE_YEARS)
    }

    /// Trims every text and checks lengths and dates.
    fn cleaned(&self) -> Result<Self, RuleError> {
        let mut f = self.clone();
        for (text, max) in [
            (&mut f.name, 120),
            (&mut f.other_names, 300),
            (&mut f.thar, 80),
            (&mut f.gotra, 80),
            (&mut f.birthplace, 200),
            (&mut f.occupation, 200),
            (&mut f.education, 200),
            (&mut f.notes, 4000),
        ] {
            *text = text.trim().to_owned();
            if text.chars().count() > max {
                return Err(RuleError::TooLong);
            }
        }
        if f.death.is_some() {
            f.died = true;
        }
        f.marks.retain(|key, _| MARKED.contains(&key.as_str()));
        if f.unknown {
            if !f.name.is_empty() {
                f.unknown = false;
            }
        } else if f.name.is_empty() {
            return Err(RuleError::NameRequired);
        }
        if [f.birth, f.death].into_iter().flatten().any(|d| !d.valid()) {
            return Err(RuleError::BadDate);
        }
        Ok(f)
    }

    fn placeholder(sex: Sex) -> Self {
        Self {
            sex,
            unknown: true,
            ..Self::default()
        }
    }
}

/// A person in one tree.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Person {
    /// Father's id.
    pub father: Option<String>,
    /// Mother's id.
    pub mother: Option<String>,
    /// Place among brothers and sisters, eldest first.
    pub order: i32,
    /// The facts.
    pub facts: Facts,
    /// Grows by one with every change.
    pub version: i32,
}

/// Which parent.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ParentSide {
    /// The father.
    Father,
    /// The mother.
    Mother,
}

/// How a new person is related to the one they are added to.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Relation {
    /// The first person of an empty tree.
    Root,
    /// Father of the anchor.
    Father,
    /// Mother of the anchor.
    Mother,
    /// Husband or wife of the anchor.
    Spouse,
    /// Son or daughter of the anchor.
    Child,
    /// Brother or sister of the anchor.
    Sibling,
}

/// One change to a tree, as it is submitted, reviewed and applied.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum Op {
    /// Adds someone (or links someone already in the tree, with `existing`).
    Add {
        /// The new person's id; the server chooses it.
        #[serde(default)]
        id: String,
        /// How they are related to `anchor`.
        relation: Relation,
        /// Who they are added to; none for the first person.
        #[serde(default)]
        anchor: Option<String>,
        /// A child's other parent, when known.
        #[serde(default)]
        other_parent: Option<String>,
        /// A brother or sister who shares only this parent.
        #[serde(default)]
        shares: Option<ParentSide>,
        /// Someone already in the tree, instead of a new person.
        #[serde(default)]
        existing: Option<String>,
        /// A new husband or wife's children with the anchor.
        #[serde(default)]
        parent_of: Vec<String>,
        /// The new person's facts.
        #[serde(default)]
        facts: Facts,
        /// Place among brothers and sisters; last when not given.
        #[serde(default)]
        order: Option<i32>,
    },
    /// Replaces a person's facts.
    Edit {
        /// Who.
        person: String,
        /// The new facts.
        facts: Facts,
        /// Their new place among brothers and sisters.
        #[serde(default)]
        order: Option<i32>,
    },
    /// Ends one parent link.
    Unlink {
        /// The child.
        person: String,
        /// Which parent.
        parent: ParentSide,
    },
    /// Ends a marriage record.
    Unspouse {
        /// One of the couple.
        person: String,
        /// The other.
        spouse: String,
    },
    /// Takes a person out, or leaves an unknown person where others hang from them.
    Remove {
        /// Who.
        person: String,
    },
}

impl Op {
    /// Who the change is about.
    #[must_use]
    pub fn person(&self) -> &str {
        match self {
            Self::Add { id, existing, .. } => existing.as_deref().unwrap_or(id),
            Self::Edit { person, .. }
            | Self::Unlink { person, .. }
            | Self::Unspouse { person, .. }
            | Self::Remove { person } => person,
        }
    }

    /// The word kept with the change.
    #[must_use]
    pub const fn kind(&self) -> &'static str {
        match self {
            Self::Add { .. } => "add",
            Self::Edit { .. } => "edit",
            Self::Unlink { .. } => "unlink",
            Self::Unspouse { .. } => "unspouse",
            Self::Remove { .. } => "remove",
        }
    }
}

/// Why a change cannot be made.
#[derive(Debug, Clone, Copy, PartialEq, Eq, thiserror::Error)]
pub enum RuleError {
    /// The person is not in the tree.
    #[error("person_missing")]
    PersonMissing,
    /// That parent is already recorded.
    #[error("parent_exists")]
    ParentExists,
    /// The change would make someone their own ancestor.
    #[error("own_ancestor")]
    OwnAncestor,
    /// A father cannot be recorded as female, nor a mother as male; a parent needs a gender.
    #[error("wrong_sex")]
    WrongSex,
    /// Already recorded as a couple, or the same person twice.
    #[error("already_related")]
    AlreadyRelated,
    /// A brother or sister needs a parent in the tree first.
    #[error("parent_needed")]
    ParentNeeded,
    /// The tree already has its first person.
    #[error("not_empty")]
    NotEmpty,
    /// The tree is full.
    #[error("tree_full")]
    TreeFull,
    /// A name is required.
    #[error("name_required")]
    NameRequired,
    /// A date is out of range.
    #[error("bad_date")]
    BadDate,
    /// A text is too long.
    #[error("too_long")]
    TooLong,
}

/// A couple, the smaller id first.
pub type Couple = (String, String);

fn couple(a: &str, b: &str) -> Couple {
    if a < b {
        (a.to_owned(), b.to_owned())
    } else {
        (b.to_owned(), a.to_owned())
    }
}

/// A whole tree in memory.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Tree {
    /// Everyone by id.
    pub people: BTreeMap<String, Person>,
    /// Couples, with the order of the marriage.
    pub unions: BTreeMap<Couple, i32>,
}

/// One person before and after a change; `None` when not in the tree then.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PersonDelta {
    /// Who.
    pub id: String,
    /// Before.
    pub before: Option<Person>,
    /// After.
    pub after: Option<Person>,
}

/// One couple before and after a change.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct UnionDelta {
    /// The couple.
    pub couple: Couple,
    /// Its order before.
    pub before: Option<i32>,
    /// Its order after.
    pub after: Option<i32>,
}

/// Everything a change wrote: enough to save it and to undo it.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Delta {
    /// People.
    pub people: Vec<PersonDelta>,
    /// Couples.
    pub unions: Vec<UnionDelta>,
}

impl Delta {
    /// The change that takes this one back.
    #[must_use]
    pub fn reversed(&self) -> Self {
        Self {
            people: self
                .people
                .iter()
                .map(|p| PersonDelta {
                    id: p.id.clone(),
                    before: p.after.clone(),
                    after: p.before.clone().map(|mut b| {
                        // Versions only grow, so an edit started before the undo still conflicts.
                        b.version = p.after.as_ref().map_or(b.version, |a| a.version) + 1;
                        b
                    }),
                })
                .collect(),
            unions: self
                .unions
                .iter()
                .map(|u| UnionDelta {
                    couple: u.couple.clone(),
                    before: u.after,
                    after: u.before,
                })
                .collect(),
        }
    }
}

impl Tree {
    /// The tree with `op` applied, and what that changed.
    ///
    /// # Errors
    ///
    /// The change breaks a family rule; the tree is untouched.
    pub fn apply(&self, op: &Op) -> Result<(Self, Delta), RuleError> {
        let mut next = self.clone();
        next.run(op)?;
        if next.people.len() > MAX_PEOPLE {
            return Err(RuleError::TreeFull);
        }
        let mut people = Vec::new();
        for id in self
            .people
            .keys()
            .chain(next.people.keys().filter(|k| !self.people.contains_key(*k)))
        {
            let before = self.people.get(id);
            let after = next.people.get(id);
            if before != after {
                people.push(PersonDelta {
                    id: id.clone(),
                    before: before.cloned(),
                    after: after.cloned(),
                });
            }
        }
        for p in &mut people {
            if let (Some(before), Some(after)) = (&p.before, &mut p.after) {
                after.version = before.version + 1;
                if let Some(stored) = next.people.get_mut(&p.id) {
                    stored.version = after.version;
                }
            }
        }
        let unions = self
            .unions
            .keys()
            .chain(next.unions.keys().filter(|k| !self.unions.contains_key(*k)))
            .filter(|c| self.unions.get(*c) != next.unions.get(*c))
            .map(|c| UnionDelta {
                couple: c.clone(),
                before: self.unions.get(c).copied(),
                after: next.unions.get(c).copied(),
            })
            .collect();
        Ok((next, Delta { people, unions }))
    }

    /// Whether the tree still holds exactly what this change left (so it can be taken back).
    #[must_use]
    pub fn unchanged_since(&self, delta: &Delta) -> bool {
        delta
            .people
            .iter()
            .all(|p| self.people.get(&p.id) == p.after.as_ref())
            && delta
                .unions
                .iter()
                .all(|u| self.unions.get(&u.couple).copied() == u.after)
    }

    /// Whether everyone `delta` would leave in the tree has parents and spouses that exist.
    #[must_use]
    pub fn holds_after(&self, delta: &Delta) -> bool {
        let mut next = self.clone();
        for p in &delta.people {
            match &p.after {
                Some(after) => next.people.insert(p.id.clone(), after.clone()),
                None => next.people.remove(&p.id),
            };
        }
        for u in &delta.unions {
            match u.after {
                Some(position) => next.unions.insert(u.couple.clone(), position),
                None => next.unions.remove(&u.couple),
            };
        }
        next.people.values().all(|p| {
            [&p.father, &p.mother]
                .into_iter()
                .flatten()
                .all(|id| next.people.contains_key(id))
        }) && next
            .unions
            .keys()
            .all(|(a, b)| next.people.contains_key(a) && next.people.contains_key(b))
            && next.people.keys().all(|id| !next.is_own_ancestor(id))
    }

    fn get(&self, id: &str) -> Result<&Person, RuleError> {
        self.people.get(id).ok_or(RuleError::PersonMissing)
    }

    fn get_mut(&mut self, id: &str) -> Result<&mut Person, RuleError> {
        self.people.get_mut(id).ok_or(RuleError::PersonMissing)
    }

    /// Whether `ancestor` is `id` or above them.
    pub(super) fn is_ancestor_or_self(&self, ancestor: &str, id: &str) -> bool {
        let mut seen = HashSet::new();
        let mut stack = vec![id];
        while let Some(at) = stack.pop() {
            if at == ancestor {
                return true;
            }
            if !seen.insert(at) {
                continue;
            }
            if let Some(p) = self.people.get(at) {
                stack.extend(
                    [&p.father, &p.mother]
                        .into_iter()
                        .flatten()
                        .map(String::as_str),
                );
            }
        }
        false
    }

    fn is_own_ancestor(&self, id: &str) -> bool {
        self.people.get(id).is_some_and(|p| {
            [&p.father, &p.mother]
                .into_iter()
                .flatten()
                .any(|up| self.is_ancestor_or_self(id, up))
        })
    }

    fn parent_of(&self, child: &str, side: ParentSide) -> Result<Option<&String>, RuleError> {
        let p = self.get(child)?;
        Ok(match side {
            ParentSide::Father => p.father.as_ref(),
            ParentSide::Mother => p.mother.as_ref(),
        })
    }

    fn set_parent(&mut self, child: &str, side: ParentSide, parent: &str) -> Result<(), RuleError> {
        if self.parent_of(child, side)?.is_some() {
            return Err(RuleError::ParentExists);
        }
        let barred = match side {
            ParentSide::Father => Sex::Female,
            ParentSide::Mother => Sex::Male,
        };
        if self.get(parent)?.facts.sex == barred {
            return Err(RuleError::WrongSex);
        }
        if self.is_ancestor_or_self(child, parent) {
            return Err(RuleError::OwnAncestor);
        }
        let p = self.get_mut(child)?;
        match side {
            ParentSide::Father => p.father = Some(parent.to_owned()),
            ParentSide::Mother => p.mother = Some(parent.to_owned()),
        }
        if let (Some(f), Some(m)) = (p.father.clone(), p.mother.clone()) {
            self.marry(&f, &m);
        }
        Ok(())
    }

    /// Records a couple after either's earlier marriages; nothing to do when already recorded.
    fn marry(&mut self, a: &str, b: &str) {
        let position = self
            .unions
            .iter()
            .filter(|((x, y), _)| {
                [x.as_str(), y.as_str()]
                    .iter()
                    .any(|id| *id == a || *id == b)
            })
            .map(|(_, position)| position + 1)
            .max()
            .unwrap_or(1);
        self.unions.entry(couple(a, b)).or_insert(position);
    }

    fn has_children(&self, id: &str) -> bool {
        self.people
            .values()
            .any(|p| p.father.as_deref() == Some(id) || p.mother.as_deref() == Some(id))
    }

    fn next_order(&self, father: Option<&str>, mother: Option<&str>) -> i32 {
        self.people
            .values()
            .filter(|p| {
                (father.is_some() && p.father.as_deref() == father)
                    || (mother.is_some() && p.mother.as_deref() == mother)
            })
            .map(|p| p.order + 1)
            .max()
            .unwrap_or(1)
    }

    /// How many separate groups the tree is in.
    fn groups(&self) -> usize {
        let mut links: HashMap<&str, Vec<&str>> = HashMap::new();
        for (id, p) in &self.people {
            for up in [&p.father, &p.mother].into_iter().flatten() {
                links.entry(id).or_default().push(up);
                links.entry(up).or_default().push(id);
            }
        }
        for (a, b) in self.unions.keys() {
            links.entry(a).or_default().push(b);
            links.entry(b).or_default().push(a);
        }
        let mut seen = HashSet::new();
        let mut groups = 0;
        for id in self.people.keys() {
            if !seen.insert(id.as_str()) {
                continue;
            }
            groups += 1;
            let mut stack = vec![id.as_str()];
            while let Some(at) = stack.pop() {
                for next in links.get(at).into_iter().flatten() {
                    if seen.insert(next) {
                        stack.push(next);
                    }
                }
            }
        }
        groups
    }

    fn run(&mut self, op: &Op) -> Result<(), RuleError> {
        match op {
            Op::Add { .. } => self.add(op),
            Op::Edit {
                person,
                facts,
                order,
            } => {
                let clean = facts.cleaned()?;
                let old = self.get(person)?.facts.sex;
                if clean.sex != old && self.sex_is_fixed(person, clean.sex) {
                    return Err(RuleError::WrongSex);
                }
                let p = self.get_mut(person)?;
                p.facts = clean;
                if let Some(order) = order {
                    p.order = (*order).clamp(1, 99);
                }
                Ok(())
            }
            Op::Unlink { person, parent } => {
                let p = self.get_mut(person)?;
                match parent {
                    ParentSide::Father => p.father = None,
                    ParentSide::Mother => p.mother = None,
                }
                Ok(())
            }
            Op::Unspouse { person, spouse } => self
                .unions
                .remove(&couple(person, spouse))
                .map(|_| ())
                .ok_or(RuleError::PersonMissing),
            Op::Remove { person } => self.remove(person),
        }
    }

    /// Whether `sex` contradicts being someone's father or mother.
    fn sex_is_fixed(&self, id: &str, sex: Sex) -> bool {
        self.people.values().any(|p| {
            (p.father.as_deref() == Some(id) && sex != Sex::Male)
                || (p.mother.as_deref() == Some(id) && sex != Sex::Female)
        })
    }

    fn add(&mut self, op: &Op) -> Result<(), RuleError> {
        let Op::Add {
            id,
            relation,
            anchor,
            other_parent,
            shares,
            existing,
            parent_of,
            facts,
            order,
        } = op
        else {
            return Ok(());
        };
        let anchor = anchor.as_deref();
        if *relation == Relation::Root {
            if !self.people.is_empty() {
                return Err(RuleError::NotEmpty);
            }
        } else {
            self.get(anchor.ok_or(RuleError::PersonMissing)?)?;
        }
        let who: &str = if let Some(existing) = existing {
            self.get(existing)?;
            if Some(existing.as_str()) == anchor {
                return Err(RuleError::AlreadyRelated);
            }
            existing
        } else {
            let mut clean = facts.cleaned()?;
            match relation {
                Relation::Father => clean.sex = Sex::Male,
                Relation::Mother => clean.sex = Sex::Female,
                _ => {}
            }
            self.people.insert(
                id.clone(),
                Person {
                    father: None,
                    mother: None,
                    order: 1,
                    facts: clean,
                    version: 1,
                },
            );
            id
        };
        let Some(anchor) = anchor else {
            return Ok(());
        };
        match relation {
            Relation::Root => {}
            Relation::Father => self.set_parent(anchor, ParentSide::Father, who)?,
            Relation::Mother => self.set_parent(anchor, ParentSide::Mother, who)?,
            Relation::Spouse => {
                if self.unions.contains_key(&couple(anchor, who)) {
                    return Err(RuleError::AlreadyRelated);
                }
                self.marry(anchor, who);
                for child in parent_of {
                    let c = self.get(child)?;
                    let side = if c.father.as_deref() == Some(anchor) {
                        ParentSide::Mother
                    } else if c.mother.as_deref() == Some(anchor) {
                        ParentSide::Father
                    } else {
                        return Err(RuleError::PersonMissing);
                    };
                    self.set_parent(child, side, who)?;
                }
            }
            Relation::Child => {
                let side = match self.get(anchor)?.facts.sex {
                    Sex::Male => ParentSide::Father,
                    Sex::Female => ParentSide::Mother,
                    Sex::Unknown => return Err(RuleError::WrongSex),
                };
                let (father, mother) = match side {
                    ParentSide::Father => (Some(anchor), other_parent.as_deref()),
                    ParentSide::Mother => (other_parent.as_deref(), Some(anchor)),
                };
                self.place(who, father, mother, *order)?;
            }
            Relation::Sibling => {
                let a = self.get(anchor)?;
                let father = a
                    .father
                    .clone()
                    .filter(|_| *shares != Some(ParentSide::Mother));
                let mother = a
                    .mother
                    .clone()
                    .filter(|_| *shares != Some(ParentSide::Father));
                if father.is_none() && mother.is_none() {
                    return Err(RuleError::ParentNeeded);
                }
                self.place(who, father.as_deref(), mother.as_deref(), *order)?;
            }
        }
        Ok(())
    }

    fn place(
        &mut self,
        child: &str,
        father: Option<&str>,
        mother: Option<&str>,
        order: Option<i32>,
    ) -> Result<(), RuleError> {
        let last = self.next_order(father, mother);
        if let Some(f) = father {
            self.set_parent(child, ParentSide::Father, f)?;
        }
        if let Some(m) = mother {
            self.set_parent(child, ParentSide::Mother, m)?;
        }
        self.get_mut(child)?.order = order.unwrap_or(last).clamp(1, 99);
        Ok(())
    }

    fn remove(&mut self, id: &str) -> Result<(), RuleError> {
        let sex = self.get(id)?.facts.sex;
        let before = self.groups();
        let mut without = self.clone();
        without.people.remove(id);
        without.unions.retain(|(a, b), _| a != id && b != id);
        if self.has_children(id) || without.groups() > before {
            self.get_mut(id)?.facts = Facts::placeholder(sex);
        } else {
            *self = without;
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn facts(name: &str, sex: Sex) -> Facts {
        Facts {
            name: name.to_owned(),
            sex,
            ..Facts::default()
        }
    }

    fn add(id: &str, relation: Relation, anchor: Option<&str>, sex: Sex) -> Op {
        Op::Add {
            id: id.to_owned(),
            relation,
            anchor: anchor.map(str::to_owned),
            other_parent: None,
            shares: None,
            existing: None,
            parent_of: Vec::new(),
            facts: facts(id, sex),
            order: None,
        }
    }

    fn grow(ops: &[Op]) -> Tree {
        ops.iter().fold(Tree::default(), |t, op| {
            t.apply(op).expect("each step keeps the rules").0
        })
    }

    /// me, father, mother, brother, and mother's own father.
    fn family() -> Tree {
        grow(&[
            add("me", Relation::Root, None, Sex::Male),
            add("fa", Relation::Father, Some("me"), Sex::Unknown),
            add("mo", Relation::Mother, Some("me"), Sex::Unknown),
            add("bro", Relation::Sibling, Some("me"), Sex::Male),
            add("nana", Relation::Father, Some("mo"), Sex::Unknown),
        ])
    }

    #[test]
    fn builds_both_sides() {
        let t = family();
        assert_eq!(t.people["me"].father.as_deref(), Some("fa"), "father set");
        assert_eq!(
            t.people["mo"].father.as_deref(),
            Some("nana"),
            "mother's side"
        );
        assert_eq!(t.people["fa"].facts.sex, Sex::Male, "a father is male");
        assert!(
            t.unions.contains_key(&couple("fa", "mo")),
            "parents are a couple"
        );
        assert_eq!(
            t.people["bro"].mother.as_deref(),
            Some("mo"),
            "sibling shares both"
        );
        assert_eq!(t.people["bro"].order, 2, "born after me");
    }

    #[test]
    fn half_sibling_shares_one_parent() {
        let mut op = add("half", Relation::Sibling, Some("me"), Sex::Female);
        if let Op::Add { shares, .. } = &mut op {
            *shares = Some(ParentSide::Father);
        }
        let (t, _) = family().apply(&op).expect("half sibling");
        assert_eq!(
            t.people["half"].father.as_deref(),
            Some("fa"),
            "shared father"
        );
        assert_eq!(t.people["half"].mother, None, "other mother not invented");
    }

    #[test]
    fn a_wife_added_later_is_the_mother_of_the_chosen_children() {
        let t = grow(&[
            add("f", Relation::Root, None, Sex::Male),
            add("a", Relation::Child, Some("f"), Sex::Male),
            add("b", Relation::Child, Some("f"), Sex::Female),
        ]);
        let mut wife = add("w", Relation::Spouse, Some("f"), Sex::Female);
        if let Op::Add { parent_of, .. } = &mut wife {
            parent_of.push("a".to_owned());
        }
        let (t, _) = t.apply(&wife).expect("wife and mother");
        assert_eq!(t.people["a"].mother.as_deref(), Some("w"), "chosen");
        assert_eq!(t.people["b"].mother, None, "not chosen");
        if let Op::Add { id, parent_of, .. } = &mut wife {
            *id = "w2".to_owned();
            *parent_of = vec!["a".to_owned()];
        }
        assert_eq!(
            t.apply(&wife).expect_err("already has a mother"),
            RuleError::ParentExists
        );
    }

    #[test]
    fn refuses_impossible_families() {
        let t = family();
        let twice = add("x", Relation::Father, Some("me"), Sex::Male);
        assert_eq!(
            t.apply(&twice).expect_err("second father"),
            RuleError::ParentExists
        );
        let mut loops = add("", Relation::Father, Some("nana"), Sex::Male);
        if let Op::Add { existing, .. } = &mut loops {
            *existing = Some("me".to_owned());
        }
        assert_eq!(
            t.apply(&loops).expect_err("own ancestor"),
            RuleError::OwnAncestor
        );
        let mut wrong = add("", Relation::Father, Some("fa"), Sex::Male);
        if let Op::Add { existing, .. } = &mut wrong {
            *existing = Some("mo".to_owned());
        }
        assert_eq!(
            t.apply(&wrong).expect_err("female father"),
            RuleError::WrongSex
        );
        let lone = grow(&[add("a", Relation::Root, None, Sex::Male)]);
        let sib = add("b", Relation::Sibling, Some("a"), Sex::Male);
        assert_eq!(
            lone.apply(&sib).expect_err("no parent yet"),
            RuleError::ParentNeeded
        );
        let second = add("c", Relation::Root, None, Sex::Male);
        assert_eq!(
            lone.apply(&second).expect_err("one root"),
            RuleError::NotEmpty
        );
        let sex = Op::Edit {
            person: "fa".into(),
            facts: facts("fa", Sex::Female),
            order: None,
        };
        assert_eq!(
            t.apply(&sex).expect_err("a father stays male"),
            RuleError::WrongSex
        );
    }

    #[test]
    fn removal_never_breaks_the_line() {
        let remove = |t: &Tree, id: &str| {
            t.apply(&Op::Remove { person: id.into() })
                .expect("removable")
                .0
        };
        let t = remove(&family(), "fa");
        assert!(t.people["fa"].facts.unknown, "a parent becomes unknown");
        assert_eq!(
            t.people["me"].father.as_deref(),
            Some("fa"),
            "children stay linked"
        );
        let t = remove(&family(), "bro");
        assert!(!t.people.contains_key("bro"), "a leaf goes");
        // A childless wife whose own parents are recorded joins two families.
        let t = grow(&[
            add("h", Relation::Root, None, Sex::Male),
            add("w", Relation::Spouse, Some("h"), Sex::Female),
            add("wf", Relation::Father, Some("w"), Sex::Male),
            add("wm", Relation::Mother, Some("w"), Sex::Female),
        ]);
        let t = remove(&t, "w");
        assert!(t.people["w"].facts.unknown, "the join is kept");
    }

    #[test]
    fn undo_restores_and_notices_later_edits() {
        let t = family();
        let edit = |name: &str| Op::Edit {
            person: "bro".into(),
            facts: facts(name, Sex::Male),
            order: None,
        };
        let (edited, delta) = t.apply(&edit("Deepak")).expect("edit");
        assert_eq!(edited.people["bro"].version, 2, "version grows");
        assert!(edited.unchanged_since(&delta), "nothing since");
        let back = delta.reversed();
        assert!(edited.holds_after(&back), "undo keeps the rules");
        assert_eq!(
            back.people[0].after.as_ref().map(|p| p.version),
            Some(3),
            "undo is a newer version"
        );
        let (again, _) = edited.apply(&edit("Dipak")).expect("second edit");
        assert!(
            !again.unchanged_since(&delta),
            "a later edit blocks the undo"
        );
        // Taking back the father while the mother's father hangs from nothing else is refused
        // only when someone would be left pointing at a missing person.
        let (with, added) = t
            .apply(&add("kid", Relation::Child, Some("bro"), Sex::Male))
            .expect("child");
        let (grown, _) = with
            .apply(&add("grandkid", Relation::Child, Some("kid"), Sex::Male))
            .expect("grandchild");
        assert!(
            !grown.holds_after(&added.reversed()),
            "kid still has a child"
        );
    }

    #[test]
    fn living_and_names() {
        let mut f = facts("a", Sex::Male);
        assert!(f.living(2026), "no death recorded");
        f.birth = Some(PastDate {
            era: Era::Bs,
            year: 1950,
            month: None,
            day: None,
            precision: Precision::About,
        });
        assert!(!f.living(2026), "born about 1893");
        assert_eq!(
            facts("  ", Sex::Male).cleaned().expect_err("blank name"),
            RuleError::NameRequired
        );
        f.birth = Some(PastDate {
            era: Era::Ad,
            year: 1990,
            month: None,
            day: Some(3),
            precision: Precision::Exact,
        });
        assert_eq!(
            f.cleaned().expect_err("day without month"),
            RuleError::BadDate
        );
    }

    #[test]
    fn op_json_shape() {
        let op: Op = serde_json::from_str(
            r#"{"kind":"add","relation":"child","anchor":"a","facts":{"name":"x","sex":"f","birth":{"era":"bs","year":2060}}}"#,
        )
        .expect("the client's shape");
        assert_eq!(op.kind(), "add", "tagged by kind");
    }
}
