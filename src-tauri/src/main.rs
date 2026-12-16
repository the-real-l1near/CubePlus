#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use btleplug::api::{Central, Manager as _, Peripheral as _, ScanFilter};
use btleplug::platform::Manager;
use serde::Serialize;
use std::time::Duration;

#[derive(Serialize)]
struct BleDevice { id: String, name: Option<String> }

#[derive(Serialize)]
struct BleCharacteristic { uuid: String, properties: String }

#[derive(Serialize)]
struct BleService { uuid: String, characteristics: Vec<BleCharacteristic> }

#[tauri::command]
async fn scan_ble_devices() -> Result<Vec<BleDevice>, String> {
    let manager = Manager::new().await.map_err(|e| e.to_string())?;
    let adapter = manager.adapters().await.map_err(|e| e.to_string())?.into_iter().next().ok_or("No Bluetooth adapter found")?;
    adapter.start_scan(ScanFilter::default()).await.map_err(|e| e.to_string())?;
    tokio::time::sleep(Duration::from_secs(4)).await;
    let peripherals = adapter.peripherals().await.map_err(|e| e.to_string())?;
    let mut devices = Vec::new();
    for peripheral in peripherals {
        let name = peripheral.properties().await.map_err(|e| e.to_string())?.and_then(|p| p.local_name);
        devices.push(BleDevice { id: peripheral.id().to_string(), name });
    }
    adapter.stop_scan().await.map_err(|e| e.to_string())?;
    Ok(devices)
}

#[tauri::command]
async fn inspect_ble_device(id: String) -> Result<Vec<BleService>, String> {
    let manager = Manager::new().await.map_err(|e| e.to_string())?;
    let adapter = manager.adapters().await.map_err(|e| e.to_string())?.into_iter().next().ok_or("No Bluetooth adapter found")?;
    let peripheral = adapter.peripherals().await.map_err(|e| e.to_string())?.into_iter().find(|p| p.id().to_string() == id).ok_or("BLE device no longer available")?;
    peripheral.connect().await.map_err(|e| e.to_string())?;
    peripheral.discover_services().await.map_err(|e| e.to_string())?;
    let services = peripheral.services().iter().map(|service| BleService { uuid: service.uuid.to_string(), characteristics: service.characteristics.iter().map(|c| BleCharacteristic { uuid: c.uuid.to_string(), properties: format!("{:?}", c.properties) }).collect() }).collect();
    let _ = peripheral.disconnect().await;
    Ok(services)
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![scan_ble_devices, inspect_ble_device])
        .run(tauri::generate_context!())
        .expect("error while running Tauri application");
}
