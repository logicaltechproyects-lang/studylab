// The desktop "shell" of StudyLab. All the app itself is in ../src (HTML, CSS, JS).
//
// Data files (lesson inbox, brain.md, backups) live in the app's data folder:
//   %APPDATA%\com.logicaltech.studylab\
// The commands below read and write ONLY inside that folder. They exist because the fs plugin's
// scope refuses sub-folders on Windows; these commands give the same safety with a simple rule:
// a path is relative, has no "..", and stays inside the data folder.

use std::fs;
use std::path::{Component, Path, PathBuf};
use tauri::Manager;

fn data_path(app: &tauri::AppHandle, rel: &str) -> Result<PathBuf, String> {
    let base = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let rel_path = Path::new(rel);
    for c in rel_path.components() {
        match c {
            Component::Normal(_) => {}
            _ => return Err(format!("path not allowed: {rel}")), // no "..", no C:\, no leading "/"
        }
    }
    Ok(base.join(rel_path))
}

#[tauri::command]
fn data_list(app: tauri::AppHandle, dir: String) -> Result<Vec<String>, String> {
    let p = data_path(&app, &dir)?;
    if !p.exists() {
        return Ok(vec![]);
    }
    let mut names: Vec<String> = fs::read_dir(p)
        .map_err(|e| e.to_string())?
        .filter_map(|e| e.ok())
        .filter(|e| e.path().is_file())
        .filter_map(|e| e.file_name().into_string().ok())
        .collect();
    names.sort();
    Ok(names)
}

#[tauri::command]
fn data_read(app: tauri::AppHandle, path: String) -> Result<String, String> {
    fs::read_to_string(data_path(&app, &path)?).map_err(|e| e.to_string())
}

#[tauri::command]
fn data_write(app: tauri::AppHandle, path: String, text: String) -> Result<(), String> {
    let p = data_path(&app, &path)?;
    if let Some(parent) = p.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(p, text).map_err(|e| e.to_string())
}

#[tauri::command]
fn data_remove(app: tauri::AppHandle, path: String) -> Result<(), String> {
    let p = data_path(&app, &path)?;
    if p.is_file() {
        fs::remove_file(p).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn data_exists(app: tauri::AppHandle, path: String) -> Result<bool, String> {
    Ok(data_path(&app, &path)?.exists())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![data_list, data_read, data_write, data_remove, data_exists])
        .run(tauri::generate_context!())
        .expect("error while running StudyLab");
}
