// ASHIM AI для компьютера: окно с приложением (Tauri, использует встроенный в Windows WebView2)
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .run(tauri::generate_context!())
        .expect("ASHIM AI: не удалось запустить приложение");
}
