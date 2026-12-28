use super::{Book::*, Event::*, *};

fn library(connection: Connection) -> Library {
    let desk = Library::new(connection).unwrap();
    desk.add_book(42).unwrap();
    desk
}

fn history(desk: &Library) -> Vec<String> {
    let mut statement = desk.0.prepare(
        "SELECT revision || ':' || previous || ':' || event || ':' || reader || ':' || destination
         FROM history WHERE book = 42 ORDER BY revision",
    ).unwrap();
    statement
        .query_map([], |row| row.get(0))
        .unwrap()
        .collect::<rusqlite::Result<_>>()
        .unwrap()
}

#[test]
fn preview_is_read_only_and_commits_survive_reopening() {
    let dir = tempfile::tempdir().unwrap();
    let file = dir.path().join("library.db");
    let mut desk = library(Connection::open(&file).unwrap());
    let (next, revision) = desk.preview(42, &Reserve(7)).unwrap();
    assert_eq!(next, Reserved(7));
    assert_eq!(desk.read(42).unwrap(), (Available, 0));
    assert!(history(&desk).is_empty());

    let change = desk.commit(42, revision, Reserve(7)).unwrap();
    assert_eq!(change.to, next);
    drop(desk);

    let mut reopened = Library::new(Connection::open(&file).unwrap()).unwrap();
    assert_eq!(reopened.read(42).unwrap(), (Reserved(7), 1));
    reopened.commit(42, 1, Collect(7)).unwrap();
    assert_eq!(reopened.read(42).unwrap(), (OnLoan(7), 2));
    assert_eq!(
        history(&reopened),
        [
            "1:available:reserve:7:reserved",
            "2:reserved:collect:7:on_loan",
        ]
    );
}

#[test]
fn invalid_events_and_guard_failures_leave_no_writes() {
    let mut desk = library(Connection::open_in_memory().unwrap());
    assert!(matches!(
        desk.commit(42, 0, Collect(7)),
        Err(Error::Rejected(Rejection::InvalidTransition))
    ));
    desk.commit(42, 0, Reserve(7)).unwrap();
    assert!(matches!(
        desk.commit(42, 1, Collect(8)),
        Err(Error::Rejected(Rejection::Guard(Guard::WrongReader)))
    ));
    assert_eq!(desk.read(42).unwrap(), (Reserved(7), 1));
    assert_eq!(history(&desk), ["1:available:reserve:7:reserved"]);
}

#[test]
fn a_stale_preview_cannot_overwrite_another_desks_reservation() {
    let dir = tempfile::tempdir().unwrap();
    let file = dir.path().join("library.db");
    let mut first = library(Connection::open(&file).unwrap());
    let mut second = Library::new(Connection::open(&file).unwrap()).unwrap();
    let (_, version) = second.preview(42, &Reserve(8)).unwrap();
    first.commit(42, 0, Reserve(7)).unwrap();
    assert!(matches!(
        second.commit(42, version, Reserve(8)),
        Err(Error::StaleRevision)
    ));
    assert_eq!(second.read(42).unwrap(), (Reserved(7), 1));
    assert_eq!(history(&second), ["1:available:reserve:7:reserved"]);
}

#[test]
fn failed_history_insert_rolls_back_the_state_and_revision() {
    let mut desk = library(Connection::open_in_memory().unwrap());
    desk.0
        .execute_batch(
            "CREATE TRIGGER fail_log BEFORE INSERT ON history
         BEGIN SELECT RAISE(ABORT, 'log unavailable'); END;",
        )
        .unwrap();
    assert!(matches!(
        desk.commit(42, 0, Reserve(7)),
        Err(Error::Database(_))
    ));
    assert_eq!(desk.read(42).unwrap(), (Available, 0));
    assert!(history(&desk).is_empty());
}

#[test]
fn silently_skipped_history_insert_also_rolls_back() {
    let mut desk = library(Connection::open_in_memory().unwrap());
    desk.0
        .execute_batch(
            "CREATE TRIGGER skip_log BEFORE INSERT ON history
             BEGIN SELECT RAISE(IGNORE); END;",
        )
        .unwrap();
    assert!(matches!(
        desk.commit(42, 0, Reserve(7)),
        Err(Error::Database(rusqlite::Error::StatementChangedRows(0)))
    ));
    assert_eq!(desk.read(42).unwrap(), (Available, 0));
    assert!(history(&desk).is_empty());
}
