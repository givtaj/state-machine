use crate::trace::{Report, Trace};
use serde_json::{Value, json};
use std::sync::LazyLock;

const JOB: &str = include_str!("../../../contracts/v1/fixtures/job.json");
const DOCUMENT: &str = include_str!("../../../contracts/v1/fixtures/document.json");
static SCHEMA: LazyLock<jsonschema::Validator> = LazyLock::new(|| {
    let schema = parse(include_str!("../../../contracts/v1/trace.schema.json"));
    jsonschema::draft202012::meta::validate(&schema).unwrap();
    jsonschema::draft202012::new(&schema).unwrap()
});

fn parse(text: &str) -> Value {
    serde_json::from_str(text).unwrap()
}

fn round_trip(value: &Value) -> Trace {
    SCHEMA.validate(value).unwrap();
    let trace = Trace::decode(&serde_json::to_vec(value).unwrap()).unwrap();
    assert_eq!(serde_json::to_value(&trace).unwrap(), *value);
    trace
}

#[test]
fn shared_fixtures_round_trip_and_replay() {
    for (fixture, attempts, transitions, end) in
        [(JOB, 4, 2, "completed"), (DOCUMENT, 6, 4, "published")]
    {
        assert_eq!(
            round_trip(&parse(fixture)).replay().unwrap(),
            Report {
                attempts,
                transitions,
                final_state: json!(end),
            }
        );
    }
}

#[test]
fn empty_trace_preserves_its_initial_state() {
    let mut trace = parse(JOB);
    trace["initial"] = json!("running");
    trace["attempts"] = json!([]);
    assert_eq!(round_trip(&trace).replay().unwrap().final_state, "running");
}

#[test]
fn cancelled_job_rejects_start_before_checking_worker_availability() {
    let mut trace = parse(JOB);
    trace["attempts"] = json!([
        {"from":"queued", "event":{"type":"cancel"}, "outcome":{"type":"transition", "to":"cancelled"}},
        {"from":"cancelled", "event":{"type":"start","worker_available":false}, "outcome":{"type":"invalid_transition"}}
    ]);
    assert_eq!(
        round_trip(&trace).replay().unwrap().final_state,
        "cancelled"
    );
}

#[test]
fn schema_and_decoder_reject_invalid_wire_formats() {
    for (fixture, pointer, replacement) in [
        (JOB, "/contract_version", json!("v2")),
        (JOB, "/machine_version", json!("v2")),
        (JOB, "/machine", json!("unknown")),
        (JOB, "/initial", json!("Queued")),
        (JOB, "/initial", json!({"queued": null})),
        (
            JOB,
            "/attempts/0",
            json!(["queued", {"type":"cancel"}, {"type":"transition","to":"cancelled"}]),
        ),
        (JOB, "/attempts/0/event", json!({"type":"start"})),
        (JOB, "/attempts/0/event/worker_available", json!("false")),
        (JOB, "/attempts/0/event/type", json!(0)),
        (JOB, "/attempts/0/outcome/code", json!("self_approval")),
        (JOB, "/attempts/1/outcome/to", json!("published")),
        (
            JOB,
            "/attempts/2/event",
            json!({"type":"finish","worker_available":true}),
        ),
        (
            JOB,
            "/attempts/3/outcome",
            json!({"type":"invalid_transition","to":"cancelled"}),
        ),
        (DOCUMENT, "/attempts/0/event", json!({"type":"cancel"})),
        (DOCUMENT, "/attempts/3/event", json!({"type":"approve"})),
        (
            DOCUMENT,
            "/attempts/3/outcome",
            json!({"type":"guard","code":"no_worker"}),
        ),
    ] {
        let mut value = parse(fixture);
        *value.pointer_mut(pointer).unwrap() = replacement;
        assert!(!SCHEMA.is_valid(&value), "schema accepted {value}");
        assert!(
            Trace::decode(&serde_json::to_vec(&value).unwrap()).is_err(),
            "decoder accepted {value}"
        );
    }
}

#[test]
fn duplicate_fields_are_rejected_before_json_normalization() {
    let duplicate = JOB.replace(
        r#""initial": "queued""#,
        r#""initial":"running","initial":"queued""#,
    );
    assert!(Trace::decode(duplicate.as_bytes()).is_err());
}

#[test]
fn well_formed_but_incorrect_histories_fail_at_the_first_disagreement() {
    for (fixture, pointer, replacement, field) in [
        (
            JOB,
            "/attempts/0/outcome",
            json!({"type":"invalid_transition"}),
            "attempts[0].outcome",
        ),
        (
            JOB,
            "/attempts/1/from",
            json!("running"),
            "attempts[1].from",
        ),
        (
            JOB,
            "/attempts/2/outcome/to",
            json!("cancelled"),
            "attempts[2].outcome",
        ),
        (
            DOCUMENT,
            "/attempts/3/event/independent_reviewer",
            json!(true),
            "attempts[3].outcome",
        ),
    ] {
        let mut value = parse(fixture);
        *value.pointer_mut(pointer).unwrap() = replacement;
        let err = round_trip(&value).replay().unwrap_err();
        assert!(err.to_string().starts_with(field), "{err}");
    }
}
