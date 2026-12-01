#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::process::Command;

#[tauri::command]
fn run_python_worker(module_script: String, arg_json: String) -> Result<String, String> {
    let output = Command::new("python3")
        .arg(module_script)
        .arg(arg_json)
        .output()
        .map_err(|e| format!("Failed to invoke Python sidecar: {}", e))?;

    if output.status.success() {
        Ok(String::from_utf8_lossy(&output.stdout).to_string())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

#[tauri::command]
fn desktop_health() -> serde_json::Value {
    serde_json::json!({
        "app": "TERRA-MIND AI (AGRO-OS GLOBAL) Desktop",
        "version": "0.5.0",
        "offline_capable": true,
        "sidecar_url": "http://127.0.0.1:8765",
        "ollama_url": "http://127.0.0.1:11434"
    })
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![desktop_health, run_python_worker])
        .run(tauri::generate_context!())
        .expect("error while running TERRA-MIND AI Desktop");
}
