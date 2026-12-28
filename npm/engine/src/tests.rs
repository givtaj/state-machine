use super::*;

fn gate() -> Value {
    json!({
        "rules_version": "v1",
        "machine": "gate",
        "machine_version": "v2",
        "initial": "closed",
        "states": ["closed", "open"],
        "rules": [
            {"from": "closed", "event": "unlock", "to": "open",
             "guard": {"field": "key_valid", "code": "wrong_key"}},
            {"from": "open", "event": "lock", "to": "closed"}
        ]
    })
}

fn decode(result: Result<String, String>) -> Value {
    serde_json::from_str(&result.unwrap()).unwrap()
}

#[test]
fn decisions_use_current_state_before_guard() {
    let mut machine = Engine::new(&gate().to_string()).unwrap();
    let bad = r#"{"type":"unlock","key_valid":false}"#;
    let good = r#"{"key_valid":true,"type":"unlock"}"#;
    assert_eq!(
        decode(machine.apply(bad)),
        json!({"type":"guard","code":"wrong_key"})
    );
    let preview = machine.preview(good);
    assert_eq!(machine.state(), "closed");
    assert_eq!(machine.apply(good), preview);
    assert_eq!(decode(preview), json!({"type":"transition","to":"open"}));
    assert_eq!(
        decode(machine.apply(bad)),
        json!({"type":"invalid_transition"})
    );
    assert_eq!(machine.state(), "open");
    machine.apply(r#"{"type":"lock"}"#).unwrap();
    assert_eq!(machine.state(), "closed");
}

#[test]
fn malformed_events_are_errors_even_on_an_unavailable_transition() {
    let mut machine = Engine::new(&gate().to_string()).unwrap();
    for event in [
        r#"{"type":"unknown"}"#,
        r#"{"type":"unlock"}"#,
        r#"{"type":"unlock","key_valid":"true"}"#,
        r#"{"type":"unlock","key_valid":false,"key_valid":true}"#,
        r#"{"type":"unlock","type":"lock"}"#,
        r#"{"type":"unlock","other":true}"#,
        r#"{"type":"lock","extra":false}"#,
        r#"["unlock",true]"#,
        r#"{"type":"lock"} {}"#,
    ] {
        assert!(machine.preview(event).is_err(), "{event}");
        assert!(machine.apply(event).is_err(), "{event}");
        assert_eq!(machine.state(), "closed");
    }
}

#[test]
fn malformed_definitions_fail_before_execution() {
    for (pointer, value) in [
        ("/rules_version", json!("v2")),
        ("/machine", json!("Gate")),
        ("/machine_version", json!("")),
        ("/states/1", json!("closed")),
        ("/initial", json!("pending")),
        ("/rules/0/to", json!("pending")),
        ("/rules/1/from", json!("pending")),
        ("/rules/0/guard/field", json!("type")),
        ("/rules/0/guard/code", json!("wrong-key")),
        ("/rules/0/guard", Value::Null),
        ("/rules/0", json!(["closed", "unlock", "open"])),
        ("/rules/1/event", json!("unlock")),
        ("/rules/1", gate()["rules"][0].clone()),
    ] {
        let mut def = gate();
        *def.pointer_mut(pointer).unwrap() = value;
        assert!(Engine::new(&def.to_string()).is_err(), "{def}");
    }
    let mut def = gate();
    def["rules"][0]["extra"] = json!(true);
    assert!(Engine::new(&def.to_string()).is_err());
}

#[test]
fn shared_event_shape_can_have_distinct_guard_codes() {
    let mut def = gate();
    def["rules"][1] = json!({"from":"open","event":"unlock","to":"open",
                            "guard":{"field":"key_valid","code":"expired_key"}});
    let mut machine = Engine::new(&def.to_string()).unwrap();
    machine
        .apply(r#"{"type":"unlock","key_valid":true}"#)
        .unwrap();
    assert_eq!(
        decode(machine.apply(r#"{"type":"unlock","key_valid":false}"#)),
        json!({"type":"guard","code":"expired_key"})
    );
    def["rules"][1]["guard"]["field"] = json!("alternate");
    assert!(Engine::new(&def.to_string()).is_err());
}
