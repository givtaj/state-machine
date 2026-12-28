//! Compile declarative rules once and evaluate them through the Rust SDK.

use serde::de::{Error, MapAccess, Visitor};
use serde::{Deserialize, Deserializer, Serialize};
use serde_json::{Value, json};
use state_machine::{Rejection, State};
use std::collections::{BTreeMap, BTreeSet};
use std::fmt;

#[cfg(test)]
mod tests;

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct Definition {
    rules_version: String,
    machine: String,
    machine_version: String,
    initial: String,
    states: Vec<String>,
    rules: Vec<Rule>,
}

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct Rule {
    from: String,
    event: String,
    to: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    guard: Option<Guard>,
}

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct Guard {
    field: String,
    code: String,
}

struct EventRules {
    field: Option<String>,
    by_state: BTreeMap<String, Target>,
}

struct Target {
    to: String,
    rejection: Option<String>,
}

/// A compiled definition and its current in-memory state.
pub struct Engine {
    events: BTreeMap<String, EventRules>,
    state: String,
}

#[derive(Clone, Copy)]
struct Cursor<'a>(&'a str);

struct Event<'a> {
    rules: &'a EventRules,
    satisfied: bool,
}

impl<'a> State for Cursor<'a> {
    type Event = Event<'a>;
    type GuardError = &'a str;

    fn next(self, event: &Event<'a>) -> Result<Self, Rejection<&'a str>> {
        let target = event
            .rules
            .by_state
            .get(self.0)
            .ok_or(Rejection::InvalidTransition)?;
        if let (false, Some(code)) = (event.satisfied, target.rejection.as_deref()) {
            return Err(Rejection::Guard(code));
        }
        Ok(Self(&target.to))
    }
}

fn outcome(result: Result<Cursor<'_>, Rejection<&str>>) -> String {
    match result {
        Ok(Cursor(to)) => json!({"type": "transition", "to": to}),
        Err(Rejection::Guard(code)) => json!({"type": "guard", "code": code}),
        Err(Rejection::InvalidTransition) => json!({"type": "invalid_transition"}),
    }
    .to_string()
}

fn identifier(value: &str) -> Result<(), String> {
    if value.starts_with(|c: char| c.is_ascii_lowercase())
        && value
            .bytes()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'_')
    {
        Ok(())
    } else {
        Err(format!("invalid identifier: {value:?}"))
    }
}

impl Engine {
    /// Validate a v1 rules document and index it by event and source state.
    pub fn new(definition: &str) -> Result<Self, String> {
        let def: Definition = serde_json::from_str(definition).map_err(|e| e.to_string())?;
        // Serde also accepts positional arrays for structs and null for Option.
        // Neither is a valid spelling of a v1 rule.
        if serde_json::to_value(&def).map_err(|e| e.to_string())?
            != serde_json::from_str::<Value>(definition).map_err(|e| e.to_string())?
        {
            return Err("invalid rules representation".into());
        }
        if def.rules_version != "v1" {
            return Err("unsupported rules_version".into());
        }
        identifier(&def.machine)?;
        identifier(&def.machine_version)?;
        let mut states = BTreeSet::new();
        for state in &def.states {
            identifier(state)?;
            if !states.insert(state) {
                return Err(format!("duplicate state: {state}"));
            }
        }
        if !states.contains(&def.initial) {
            return Err(format!("undeclared initial state: {}", def.initial));
        }

        let mut events = BTreeMap::new();
        for rule in def.rules {
            if !states.contains(&rule.from) || !states.contains(&rule.to) {
                return Err(format!("undeclared state in {} -> {}", rule.from, rule.to));
            }
            identifier(&rule.event)?;
            if let Some(guard) = &rule.guard {
                identifier(&guard.field)?;
                identifier(&guard.code)?;
                if guard.field == "type" {
                    return Err("guard field cannot be type".into());
                }
            }
            let field = rule.guard.as_ref().map(|g| &g.field);
            let rules = events
                .entry(rule.event.clone())
                .or_insert_with(|| EventRules {
                    field: field.cloned(),
                    by_state: BTreeMap::new(),
                });
            if rules.field.as_ref() != field {
                return Err(format!(
                    "inconsistent guard field for event: {}",
                    rule.event
                ));
            }
            let target = Target {
                to: rule.to,
                rejection: rule.guard.map(|g| g.code),
            };
            if rules.by_state.insert(rule.from, target).is_some() {
                return Err(format!("duplicate rule for event: {}", rule.event));
            }
        }
        Ok(Self {
            events,
            state: def.initial,
        })
    }

    pub fn state(&self) -> &str {
        &self.state
    }

    fn event(&self, input: &str) -> Result<Event<'_>, String> {
        let raw: Input = serde_json::from_str(input).map_err(|e| e.to_string())?;
        let rules = self
            .events
            .get(&raw.name)
            .ok_or_else(|| format!("unknown event: {}", raw.name))?;
        let satisfied = match (&rules.field, raw.fact) {
            (None, None) => true,
            (Some(expected), Some((field, value))) if *expected == field => value,
            (Some(field), _) => return Err(format!("{} requires boolean field {field}", raw.name)),
            (None, Some(_)) => return Err(format!("{} takes no fields", raw.name)),
        };
        Ok(Event { rules, satisfied })
    }

    /// Return the v1 outcome without changing state.
    pub fn preview(&self, event: &str) -> Result<String, String> {
        Ok(outcome(Cursor(self.state()).next(&self.event(event)?)))
    }

    /// Only accepted transitions change state. Malformed events are errors.
    pub fn apply(&mut self, event: &str) -> Result<String, String> {
        let mut cursor = Cursor(self.state());
        let result = state_machine::apply(&mut cursor, self.event(event)?).map(|t| t.to);
        let accepted = result.is_ok();
        let output = outcome(result);
        if accepted {
            self.state = cursor.0.to_owned();
        }
        Ok(output)
    }
}

// Read the single dynamic guard field directly so that duplicate JSON keys
// cannot silently replace an earlier value when passed through a map.
struct Input {
    name: String,
    fact: Option<(String, bool)>,
}

impl<'de> Deserialize<'de> for Input {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        struct InputVisitor;

        impl<'de> Visitor<'de> for InputVisitor {
            type Value = Input;

            fn expecting(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
                f.write_str("an event object with type and at most one boolean field")
            }

            fn visit_map<A: MapAccess<'de>>(self, mut map: A) -> Result<Input, A::Error> {
                let mut name = None;
                let mut fact = None;
                while let Some(key) = map.next_key::<String>()? {
                    if key == "type" {
                        if name.is_some() {
                            return Err(A::Error::duplicate_field("type"));
                        }
                        name = Some(map.next_value()?);
                    } else if fact.is_none() {
                        fact = Some((key, map.next_value()?));
                    } else {
                        return Err(A::Error::custom("unexpected additional event field"));
                    }
                }
                Ok(Input {
                    name: name.ok_or_else(|| A::Error::missing_field("type"))?,
                    fact,
                })
            }
        }
        deserializer.deserialize_map(InputVisitor)
    }
}
