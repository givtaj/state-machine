use machine_rules::Engine;
use napi::{Error, Result};
use napi_derive::napi;

#[napi]
pub struct Machine(Engine);

#[napi]
impl Machine {
    #[napi(constructor)]
    pub fn new(definition: String) -> Result<Self> {
        Engine::new(&definition)
            .map(Self)
            .map_err(Error::from_reason)
    }

    #[napi(getter)]
    pub fn state(&self) -> String {
        self.0.state().to_owned()
    }

    #[napi]
    pub fn preview(&self, event: String) -> Result<String> {
        self.0.preview(&event).map_err(Error::from_reason)
    }

    #[napi]
    pub fn apply(&mut self, event: String) -> Result<String> {
        self.0.apply(&event).map_err(Error::from_reason)
    }
}
