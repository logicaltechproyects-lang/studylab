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
use std::io::Write;
use std::path::{Component, Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::time::Duration;
use tauri::{Emitter, Manager};

static CLOSING: AtomicBool = AtomicBool::new(false);
static TMP_SEQ: AtomicU64 = AtomicU64::new(0);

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
fn copy_missing(from: &Path, to: &Path, skip_inbox: bool) {
    let Ok(entries) = fs::read_dir(from) else { return };
    for e in entries.flatten() {
        let src = e.path();
        let dst = to.join(e.file_name());
        if src.is_dir() {
            if skip_inbox && e.file_name() == "inbox" {
                continue;
            }
            copy_missing(&src, &dst, skip_inbox);
        } else if !dst.exists() {
            let _ = fs::create_dir_all(to);
            let _ = fs::copy(&src, &dst);
        }
    }
}

// Runs only once (a marker file remembers it), so lessons you approved or rejected later never
// come back into the inbox. If a previous version already made the data folder, the old inbox is skipped.
fn migrate_old_data(app: &tauri::AppHandle) {
    if let (Ok(old), Ok(new)) = (app.path().app_data_dir(), base_dir(app)) {
        let marker = new.join(".migrated");
        if marker.exists() {
            return;
        }
        let had_content = new.join("content").is_dir();
        for sub in ["content", "backups"] {
            copy_missing(&old.join(sub), &new.join(sub), had_content);
        }
        let _ = fs::create_dir_all(&new);
        let _ = fs::write(marker, "Old AppData files were copied here once. Delete this file to copy them again.
");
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
    // Write to a temporary file first (with a unique name), make sure it is really on the disk,
    // then swap it in: a crash or a power cut never leaves a half-written or empty file.
    let name = p.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let tmp = p.with_file_name(format!("{name}.{}-{}.tmp", std::process::id(), TMP_SEQ.fetch_add(1, Ordering::SeqCst)));
    let result = (|| -> std::io::Result<()> {
        let mut f = fs::File::create(&tmp)?;
        f.write_all(text.as_bytes())?;
        f.sync_all()?;
        drop(f);
        fs::rename(&tmp, &p)
    })();
    if result.is_err() {
        let _ = fs::remove_file(&tmp);
    }
    result.map_err(|e| e.to_string())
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

// Called by the page once its last save is done (see "closing" below).
#[tauri::command]
fn quit_app(app: tauri::AppHandle) {
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Only one StudyLab at a time: opening it again just brings the open window to the front.
        // (Two open copies could each save their own version of your progress.)
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.show();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            migrate_old_data(app.handle());
            Ok(())
        })
        // Closing: first let the page save your progress (it calls quit_app when done).
        // If the page does not answer within 3 seconds, the app closes anyway.
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "main" && !CLOSING.swap(true, Ordering::SeqCst) {
                    api.prevent_close();
                    let _ = window.emit("studylab://closing", ());
                    let app = window.app_handle().clone();
                    std::thread::spawn(move || {
                        std::thread::sleep(Duration::from_secs(3));
                        app.exit(0);
                    });
                }
            }
        })
        .invoke_handler(tauri::generate_handler![data_dir, data_list, data_read, data_write, data_remove, data_exists, quit_app])
        .run(tauri::generate_context!())
        .expect("error while running StudyLab");
}
