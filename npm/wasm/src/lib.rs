use machine_rules::Engine;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct Machine(Engine);

#[wasm_bindgen]
impl Machine {
    #[wasm_bindgen(constructor)]
    pub fn new(definition: &str) -> Result<Self, JsError> {
        Ok(Self(Engine::new(definition).map_err(|e| JsError::new(&e))?))
    }

    #[wasm_bindgen(getter)]
    pub fn state(&self) -> String {
        self.0.state().to_owned()
    }

    pub fn preview(&self, event: &str) -> Result<String, JsError> {
        self.0.preview(event).map_err(|e| JsError::new(&e))
    }

    pub fn apply(&mut self, event: &str) -> Result<String, JsError> {
        self.0.apply(event).map_err(|e| JsError::new(&e))
    }
}
