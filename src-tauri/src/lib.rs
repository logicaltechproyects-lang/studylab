// The desktop "shell" of StudyLab. All the app itself is in ../src (HTML, CSS, JS).
//
// Data files (your progress, lesson inbox, brain.md, backups) live in a normal Documents folder:
//   Documents\2-Apps\StudyLab-datos\   (or Documents\StudyLab-datos if there is no 2-Apps folder)
// Why Documents and not AppData: programs started from some apps (for example Claude) see a
// separate, hidden copy of AppData, so two copies of StudyLab could end up with different data.
// Documents is the same folder for everyone, and updating or reinstalling the app never touches it.
//
// The commands below read and write ONLY inside that folder: a path is relative, has no "..",
// and stays inside the data folder.

use std::fs;
use std::path::{Component, Path, PathBuf};
use tauri::Manager;

fn base_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let docs = app.path().document_dir().map_err(|e| e.to_string())?;
    let apps = docs.join("2-Apps");
    Ok(if apps.is_dir() { apps.join("StudyLab-datos") } else { docs.join("StudyLab-datos") })
}

fn data_path(app: &tauri::AppHandle, rel: &str) -> Result<PathBuf, String> {
    let base = base_dir(app)?;
    let rel_path = Path::new(rel);
    for c in rel_path.components() {
        match c {
            Component::Normal(_) => {}
            _ => return Err(format!("path not allowed: {rel}")), // no "..", no C:\, no leading "/"
        }
    }
    Ok(base.join(rel_path))
}

// Copies files from the old AppData folder into the new data folder (never overwrites).
fn copy_missing(from: &Path, to: &Path) {
    let Ok(entries) = fs::read_dir(from) else { return };
    for e in entries.flatten() {
        let src = e.path();
        let dst = to.join(e.file_name());
        if src.is_dir() {
            copy_missing(&src, &dst);
        } else if !dst.exists() {
            let _ = fs::create_dir_all(to);
            let _ = fs::copy(&src, &dst);
        }
    }
}

fn migrate_old_data(app: &tauri::AppHandle) {
    if let (Ok(old), Ok(new)) = (app.path().app_data_dir(), base_dir(app)) {
        for sub in ["content", "backups"] {
            copy_missing(&old.join(sub), &new.join(sub));
        }
    }
}

#[tauri::command]
fn data_dir(app: tauri::AppHandle) -> Result<String, String> {
    Ok(base_dir(&app)?.to_string_lossy().into_owned())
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
    // Write to a temporary file first, then swap it in: a crash never leaves a half-written file.
    let tmp = p.with_extension("tmp");
    fs::write(&tmp, text).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &p).map_err(|e| e.to_string())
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
        .setup(|app| {
            migrate_old_data(app.handle());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![data_dir, data_list, data_read, data_write, data_remove, data_exists])
        .run(tauri::generate_context!())
        .expect("error while running StudyLab");
}
