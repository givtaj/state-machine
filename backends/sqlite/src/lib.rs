//! A library desk that reserves and lends books. The caller supplies the
//! authenticated reader ID. SQLite owns the durable state and history.

use rusqlite::{Connection, params};
use state_machine::{Rejection, State, Transition, apply};

#[cfg(test)]
mod tests;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Book {
    Available,
    Reserved(i64),
    OnLoan(i64),
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Event {
    Reserve(i64),
    Collect(i64),
}

#[derive(Debug, PartialEq, Eq)]
pub enum Guard {
    WrongReader,
}

impl State for Book {
    type Event = Event;
    type GuardError = Guard;

    fn next(self, event: &Event) -> Result<Self, Rejection<Guard>> {
        match (self, *event) {
            (Self::Available, Event::Reserve(reader)) => Ok(Self::Reserved(reader)),
            (Self::Reserved(owner), Event::Collect(reader)) if owner == reader => {
                Ok(Self::OnLoan(reader))
            }
            (Self::Reserved(_), Event::Collect(_)) => Err(Rejection::Guard(Guard::WrongReader)),
            _ => Err(Rejection::InvalidTransition),
        }
    }
}

impl Book {
    fn status(self) -> &'static str {
        match self {
            Self::Available => "available",
            Self::Reserved(_) => "reserved",
            Self::OnLoan(_) => "on_loan",
        }
    }
}

#[derive(Debug)]
pub enum Error {
    Database(rusqlite::Error),
    InvalidStoredState,
    StaleRevision,
    Rejected(Rejection<Guard>),
}

impl From<rusqlite::Error> for Error {
    fn from(error: rusqlite::Error) -> Self {
        Self::Database(error)
    }
}

pub struct Library(Connection);

impl Library {
    pub fn new(db: Connection) -> rusqlite::Result<Self> {
        db.execute_batch(
            "CREATE TABLE IF NOT EXISTS books (
                id INTEGER PRIMARY KEY,
                status TEXT NOT NULL DEFAULT 'available',
                reader INTEGER,
                revision INTEGER NOT NULL DEFAULT 0
             ) STRICT;
             CREATE TABLE IF NOT EXISTS history (
                book INTEGER NOT NULL REFERENCES books(id),
                revision INTEGER NOT NULL,
                previous TEXT NOT NULL,
                event TEXT NOT NULL,
                reader INTEGER NOT NULL,
                destination TEXT NOT NULL,
                PRIMARY KEY (book, revision)
             ) STRICT;",
        )?;
        Ok(Self(db))
    }

    pub fn add_book(&self, id: i64) -> rusqlite::Result<()> {
        self.0
            .prepare("INSERT INTO books(id) VALUES (?)")?
            .insert([id])?;
        Ok(())
    }

    pub fn read(&self, id: i64) -> Result<(Book, i64), Error> {
        let (status, reader, revision): (String, Option<i64>, i64) = self.0.query_row(
            "SELECT status, reader, revision FROM books WHERE id = ?",
            [id],
            |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
        )?;
        let book = match (status.as_str(), reader) {
            ("available", None) => Book::Available,
            ("reserved", Some(owner)) => Book::Reserved(owner),
            ("on_loan", Some(owner)) => Book::OnLoan(owner),
            _ => return Err(Error::InvalidStoredState),
        };
        Ok((book, revision))
    }

    /// Return the prospective state and the current revision for a later commit.
    pub fn preview(&self, id: i64, event: &Event) -> Result<(Book, i64), Error> {
        let (book, revision) = self.read(id)?;
        Ok((book.next(event).map_err(Error::Rejected)?, revision))
    }

    pub fn commit(
        &mut self,
        id: i64,
        expected_revision: i64,
        event: Event,
    ) -> Result<Transition<Book, Event>, Error> {
        let (mut book, revision) = self.read(id)?;
        if revision != expected_revision {
            return Err(Error::StaleRevision);
        }
        let change = apply(&mut book, event).map_err(Error::Rejected)?;
        let (action, reader) = match change.event {
            Event::Reserve(reader) => ("reserve", reader),
            Event::Collect(reader) => ("collect", reader),
        };

        // A competing desk can commit between read and write. Check again in SQL.
        let tx = self.0.transaction()?;
        let updated = tx.execute(
            "UPDATE books SET status = ?, reader = ?, revision = revision + 1
             WHERE id = ? AND revision = ?",
            params![change.to.status(), reader, id, revision],
        )?;
        if updated != 1 {
            return Err(Error::StaleRevision);
        }
        // insert() requires exactly one row, even when a trigger silently skips it.
        tx.prepare(
            "INSERT INTO history(book, revision, previous, event, reader, destination)
             VALUES (?, ?, ?, ?, ?, ?)",
        )?
        .insert(params![
            id,
            revision + 1,
            change.from.status(),
            action,
            reader,
            change.to.status()
        ])?;
        tx.commit()?;
        Ok(change)
    }
}
