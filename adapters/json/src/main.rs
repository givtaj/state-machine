mod document;
mod job;
#[cfg(test)]
mod tests;
mod trace;

use std::{
    env,
    error::Error,
    fs,
    path::{Path, PathBuf},
    process::ExitCode,
};
use trace::{Report, Trace};

fn verify(path: &Path) -> Result<Report, Box<dyn Error>> {
    Trace::decode(&fs::read(path)?)?.replay()
}

fn main() -> ExitCode {
    let paths = env::args_os().skip(1).map(PathBuf::from);
    if paths.len() == 0 {
        eprintln!("usage: state-machine-json TRACE.json [TRACE.json ...]");
        return ExitCode::FAILURE;
    }
    for path in paths {
        match verify(&path) {
            Ok(report) => println!(
                "{}: verified {} attempts, {} transitions, {} rejections, final state {}",
                path.display(),
                report.attempts,
                report.transitions,
                report.attempts - report.transitions,
                report.final_state
            ),
            Err(error) => {
                eprintln!("{}: {error}", path.display());
                return ExitCode::FAILURE;
            }
        }
    }
    ExitCode::SUCCESS
}
